import https from "https";
import { MetaCapiEventModel } from "../models/metaCapiEvent.model.js";
import { notifyOwners, buildNotificationHtml, rowsToText, formatWhen } from "./notification.service.js";
import { isIpExcluded } from "./capiSettings.service.js";
import { logger } from "../config/logger.js";
import { config } from "../config/index.js";

const GRAPH_VERSION = "v19.0";
const RETRY_DELAYS_MIN = [1, 5, 15, 60, 180, 360];
const ALERT_THROTTLE_MS = 30 * 60 * 1000;

// Meta error codes that mean the setup itself is broken, with the fix in one line
const describeMetaError = (code, message = "") => {
  if (code === 190) return "The Meta access token is invalid or expired. Generate a new token in Events Manager and save it in Settings → Meta Pixel.";
  if (code === 10 || code === 200) return "The access token has no permission for this pixel. Use a system user token with access to this dataset.";
  if (code === 100 && /pixel|dataset|object/i.test(message)) return "The pixel ID is wrong or the token cannot see it. Check the pixel ID in Settings → Meta Pixel.";
  if (code === 4 || code === 17 || code === 32 || code === 613) return "Meta rate-limited the request. It will retry automatically.";
  return "";
};

// Reads Meta's JSON error into { message, code, hint }
const parseMetaError = (bodyText = "") => {
  try {
    const err = JSON.parse(bodyText)?.error || {};
    const message = [err.message, err.error_user_msg].filter(Boolean).join(" — ") || bodyText.slice(0, 500);
    return { message, code: err.code ?? null, hint: describeMetaError(err.code, message) };
  } catch {
    return { message: String(bodyText).slice(0, 500), code: null, hint: "" };
  }
};

// Bell notification, activity log, Owner email and Webmail inbox copy for a CAPI problem, at most once per 30 minutes per error
const alertCapiProblem = async (record, { title, reason, hint = "" }) => {
  logger.error(
    { eventName: record.eventName, orderNumber: record.orderNumber, site: record.site, pixelId: record.pixelId, reason },
    `[Meta CAPI] ${title}`,
  );
  const since = new Date(Date.now() - ALERT_THROTTLE_MS);
  const recent = await MetaCapiEventModel.exists({
    _id: { $ne: record._id },
    alertedAt: { $gte: since },
    eventName: record.eventName,
    $or: [{ lastError: reason }, { skipReason: reason }],
  }).catch(() => null);
  if (recent) return;
  await MetaCapiEventModel.updateOne({ _id: record._id }, { $set: { alertedAt: new Date() } }).catch(() => null);

  const brand = config.brandName || "Surokkha";
  const rows = [
    ["Event", record.eventName],
    ["Order", record.orderNumber || "—"],
    ["Site", record.site],
    ["Pixel", record.pixelId || "—"],
    ["Attempts", String(record.attempts || 0)],
    ["When", formatWhen(new Date())],
    ...(hint ? [["Fix", hint]] : []),
  ];
  await notifyOwners({
    log: {
      type: "error",
      typeDid: "119",
      description: `Meta CAPI ${record.eventName} failed for order ${record.orderNumber || "—"} (${record.site}): ${hint || reason}`.slice(0, 500),
      createdBy: "meta-capi",
    },
    mail: {
      subject: `⚠️ ${brand}: Meta ${record.eventName} not delivered (${record.orderNumber || record.site})`,
      html: buildNotificationHtml({ heading: title, subheading: `${brand} · Meta Conversions API`, rows, accent: "#dc2626", errorMessage: reason }),
      text: rowsToText(rows, reason),
      fromName: `${brand} Meta CAPI`,
    },
  }).catch((err) => logger.warn({ err: err.message }, "[Meta CAPI] Alert could not be delivered"));
};

// Records an order event that was never sent (config missing or CAPI turned off) and alerts when it is a setup problem
export const recordCapiSkip = async ({ eventName, eventId, orderNumber, site, pixelId = "", reason, alert = false }) => {
  const record = await MetaCapiEventModel.create({ eventName, eventId, orderNumber, site, pixelId, status: "skipped", skipReason: reason }).catch(
    (err) => {
      logger.warn({ err: err.message }, "[Meta CAPI] Could not save the skipped event");
      return null;
    },
  );
  logger.warn({ eventName, orderNumber, site, reason }, "[Meta CAPI] Event skipped");
  if (record && alert) await alertCapiProblem(record, { title: `Meta ${eventName} was not sent`, reason, hint: reason });
};

// Posts JSON to Meta Graph API over IPv4 with a 10s timeout to avoid Docker IPv6/undici socket drops
const postMetaJson = (url, body) =>
  new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: "POST",
        family: 4,
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          resolve({
            status: res.statusCode || 0,
            ok: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 300,
            bodyText: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("Request timeout after 10000ms")));
    req.on("error", reject);
    req.write(body);
    req.end();
  });

// Posts one saved event to Meta and stores the outcome; failures are queued for retry or alerted when final
export const attemptCapiSend = async (record, { pixelId, accessToken }) => {
  const attempts = (record.attempts || 0) + 1;
  let ok = false;
  let httpStatus = null;
  let failure = null;
  let metaResponse = null;
  const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${accessToken}`;
  const payload = JSON.stringify(record.requestBody);

  for (let pass = 0; pass < 2; pass += 1) {
    try {
      const res = await postMetaJson(endpoint, payload);
      httpStatus = res.status;
      const bodyText = res.bodyText;
      if (res.ok) {
        ok = true;
        metaResponse = (() => {
          try {
            return JSON.parse(bodyText);
          } catch {
            return bodyText.slice(0, 500);
          }
        })();
      } else {
        failure = { ...parseMetaError(bodyText), retryable: res.status >= 500 || res.status === 429 };
        if ([4, 17, 32, 613].includes(failure.code)) failure.retryable = true;
      }
      break;
    } catch (err) {
      const code = err?.code || err?.cause?.code || "";
      const detail = code ? `${err.message} (${code})` : err.message;
      failure = { message: `Network error: ${detail}`, code: null, hint: "", retryable: true };
      if (pass === 0) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
  }

  if (ok) {
    await MetaCapiEventModel.updateOne(
      { _id: record._id },
      { $set: { status: "sent", attempts, httpStatus, pixelId, sentAt: new Date(), lastError: "", nextRetryAt: null, retryable: false, metaResponse } },
    ).catch(() => null);
    logger.info({ eventName: record.eventName, orderNumber: record.orderNumber, pixelId, attempts }, `[Meta CAPI] ${record.eventName} sent`);
    return true;
  }

  const delayMin = RETRY_DELAYS_MIN[attempts - 1];
  const willRetry = failure.retryable && delayMin !== undefined;
  const update = {
    status: "failed",
    attempts,
    httpStatus,
    pixelId,
    lastError: failure.message,
    retryable: willRetry,
    nextRetryAt: willRetry ? new Date(Date.now() + delayMin * 60 * 1000) : null,
  };
  await MetaCapiEventModel.updateOne({ _id: record._id }, { $set: update }).catch(() => null);
  logger.warn(
    { eventName: record.eventName, orderNumber: record.orderNumber, pixelId, attempts, httpStatus, error: failure.message, willRetry },
    `[Meta CAPI] ${record.eventName} failed`,
  );
  if (!willRetry) {
    await alertCapiProblem(
      { ...record, ...update, _id: record._id },
      {
        title: failure.retryable ? `Meta ${record.eventName} failed after ${attempts} attempts` : `Meta ${record.eventName} was rejected`,
        reason: failure.message,
        hint: failure.hint,
      },
    );
  }
  return false;
};

// Saves an order event as pending, then sends it straight away unless the client IP is excluded
export const dispatchCapiEvent = async ({ eventName, eventId, orderNumber, site, pixelId, accessToken, requestBody }) => {
  const clientIp = requestBody?.data?.[0]?.user_data?.client_ip_address || "";
  if (clientIp && await isIpExcluded(clientIp)) {
    return false;
  }
  const record = await MetaCapiEventModel.create({ eventName, eventId, orderNumber, site, pixelId, requestBody, status: "pending" }).catch((err) => {
    logger.warn({ err: err.message }, "[Meta CAPI] Could not save the event before sending");
    return null;
  });
  return attemptCapiSend(record || { eventName, eventId, orderNumber, site, requestBody, attempts: 0 }, { pixelId, accessToken });
};

// Failed events whose retry time has come, oldest first
export const findDueCapiRetries = (limit = 50) =>
  MetaCapiEventModel.find({ status: "failed", retryable: true, nextRetryAt: { $lte: new Date() } })
    .sort({ nextRetryAt: 1 })
    .limit(limit)
    .lean();

// Counts for the last 24 hours plus the latest failures, for the dashboard status card
export const getCapiEventSummary = async () => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [counts, recentFailures] = await Promise.all([
    MetaCapiEventModel.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { status: "$status", eventName: "$eventName" }, count: { $sum: 1 } } }]),
    MetaCapiEventModel.find({ status: { $in: ["failed", "skipped"] } })
      .sort({ updatedAt: -1 })
      .limit(20)
      .select("eventName eventId orderNumber site pixelId status attempts httpStatus lastError skipReason nextRetryAt updatedAt")
      .lean(),
  ]);
  return {
    last24h: counts.map((c) => ({ status: c._id.status, eventName: c._id.eventName, count: c.count })),
    recentFailures,
  };
};

// ---------------------------------------------------------------------------
// Reporting: what the dashboard's Meta Events page reads
// ---------------------------------------------------------------------------

// Treats whatever was typed in the order-number box as plain text, not as a pattern
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Turns the page's filter inputs into a Mongo query. Everything is optional.
const buildCapiQuery = ({ from, to, eventName, status, site, orderNumber } = {}) => {
  const query = {};
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(to);
  }
  if (eventName) query.eventName = eventName;
  if (status) query.status = status;
  if (site) query.site = site;
  if (orderNumber) query.orderNumber = new RegExp(escapeRegex(String(orderNumber).trim()), "i");
  return query;
};

// One page of events, newest first, with the totals for the same filter
export const listCapiEvents = async ({ page = 1, limit = 50, ...filters } = {}) => {
  const query = buildCapiQuery(filters);
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const safePage = Math.max(Number(page) || 1, 1);
  const [rows, total, statusCounts] = await Promise.all([
    MetaCapiEventModel.find(query)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .select("eventName eventId orderNumber site pixelId status attempts httpStatus lastError skipReason sentAt nextRetryAt createdAt updatedAt requestBody.data.event_source_url")
      .lean(),
    MetaCapiEventModel.countDocuments(query),
    MetaCapiEventModel.aggregate([{ $match: query }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  const formattedRows = rows.map(({ requestBody, ...rest }) => ({
    ...rest,
    eventSourceUrl: requestBody?.data?.[0]?.event_source_url || "",
  }));
  return {
    rows: formattedRows,
    total,
    page: safePage,
    limit: safeLimit,
    totals: statusCounts.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), { sent: 0, failed: 0, skipped: 0, pending: 0 }),
  };
};

// One event in full, including what was sent to Meta and what Meta answered
export const getCapiEventById = (id) => MetaCapiEventModel.findById(id).lean();

// Day-by-day counts for the filtered range, plus when each event last reached Meta.
// Days are grouped in the shop's own timezone so "today" means today here, not in UTC.
export const getCapiEventReport = async ({ timezone = "Asia/Dhaka", ...filters } = {}) => {
  const query = buildCapiQuery(filters);
  const [daily, byEvent, lastSent] = await Promise.all([
    MetaCapiEventModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone } },
            eventName: "$eventName",
            status: "$status",
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.day": -1 } },
    ]),
    MetaCapiEventModel.aggregate([
      { $match: query },
      { $group: { _id: { eventName: "$eventName", status: "$status" }, count: { $sum: 1 } } },
    ]),
    // Not limited by the date filter: "last sent" means the last one ever, whatever range is on screen
    MetaCapiEventModel.aggregate([
      { $match: { status: "sent" } },
      { $group: { _id: { eventName: "$eventName", site: "$site" }, sentAt: { $max: "$sentAt" }, total: { $sum: 1 } } },
      { $sort: { sentAt: -1 } },
    ]),
  ]);
  return {
    daily: daily.map((d) => ({ day: d._id.day, eventName: d._id.eventName, status: d._id.status, count: d.count })),
    byEvent: byEvent.map((e) => ({ eventName: e._id.eventName, status: e._id.status, count: e.count })),
    lastSent: lastSent.map((e) => ({ eventName: e._id.eventName, site: e._id.site, sentAt: e.sentAt, total: e.total })),
  };
};

// The newest events, for the overview card
export const getRecentCapiEvents = (limit = 6) =>
  MetaCapiEventModel.find({})
    .sort({ createdAt: -1 })
    .limit(Math.min(Math.max(Number(limit) || 6, 1), 20))
    .select("eventName orderNumber site status httpStatus sentAt createdAt")
    .lean();
