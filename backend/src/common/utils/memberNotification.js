import { LOG_TYPES, LOG_TYPE_DIDS } from "../models/log.model.js";
import { config } from "../config/index.js";
import { recordNotification, sendSystemMail, buildNotificationHtml, rowsToText, formatWhen } from "../services/notification.service.js";
import { resolveStorefrontForEmail } from "../templates/surokkhaBrand.js";

// Records a dashboard notification and emails the Webmail mailbox on new member registration
export const notifyMemberRegistered = (member) => {
  if (!member?.email) return;

  setImmediate(async () => {
    const name = String(member.name || "").trim() || member.email;
    const email = String(member.email || "").trim().toLowerCase();
    const phone = String(member.phone || "").trim();
    const site = (member.siteKey || member.clientDomain)
      ? await resolveStorefrontForEmail({ siteKey: member.siteKey, clientDomain: member.clientDomain })
      : null;
    const brand = site?.name || config.brandName || "Surokkha";

    await recordNotification({
      type: LOG_TYPES.NEW_MEMBER,
      typeDid: LOG_TYPE_DIDS.newMember,
      description: `New member registered on ${brand}: ${name} (${email})`,
      createdBy: "customer",
    });

    const rows = [
      ["Storefront", brand],
      ["Name", name],
      ["Email", email],
      ...(phone ? [["Phone", phone]] : []),
      ["Registered At", formatWhen(new Date())],
    ];
    await sendSystemMail({
      to: [],
      smtpFallbackToWebmail: true,
      replyTo: email,
      site,
      subject: `${brand}: New Member Registered - ${name} (${email})`,
      html: buildNotificationHtml({ heading: "New Member Registered", subheading: brand, rows }),
      text: `A new member has registered on ${brand}.\n\n${rowsToText(rows)}`,
    });
  });
};
