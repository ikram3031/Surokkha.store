import { extractClientIp } from "../services/facebookCapi.service.js";

const str = (v, max = 300) => String(v ?? "").trim().slice(0, max);

const OS_RULES = [
  [/windows nt 10/i, "Windows 10/11"],
  [/windows/i, "Windows"],
  [/iphone|ipad|ipod/i, "iOS"],
  [/android/i, "Android"],
  [/mac os x|macintosh/i, "macOS"],
  [/cros/i, "ChromeOS"],
  [/linux/i, "Linux"],
];

const BROWSER_RULES = [
  [/FBAN|FBAV|FB_IAB/i, "Facebook app"],
  [/Instagram/i, "Instagram app"],
  [/Messenger|MessengerForiOS/i, "Messenger"],
  [/WhatsApp/i, "WhatsApp"],
  [/TikTok|musical_ly|BytedanceWebview/i, "TikTok app"],
  [/SamsungBrowser/i, "Samsung Internet"],
  [/OPR\/|Opera/i, "Opera"],
  [/UCBrowser/i, "UC Browser"],
  [/Edg\//i, "Edge"],
  [/Firefox|FxiOS/i, "Firefox"],
  [/CriOS|Chrome\//i, "Chrome"],
  [/Safari\//i, "Safari"],
];

// Mobile / tablet / desktop from a User-Agent string
export const deviceOf = (ua = "") => {
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
};

// Device type, OS (with version when known), browser and phone model from a User-Agent string
export const parseUserAgent = (ua = "") => {
  const os = OS_RULES.find(([rx]) => rx.test(ua))?.[1] || "";
  const androidVer = ua.match(/Android (\d+(?:\.\d+)?)/i)?.[1];
  const iosVer = ua.match(/OS (\d+(?:_\d+)?) like Mac OS X/i)?.[1]?.replace("_", ".");
  const osVersion = os === "Android" ? androidVer : os === "iOS" ? iosVer : "";
  const browser = BROWSER_RULES.find(([rx]) => rx.test(ua))?.[1] || "";
  const model = ua.match(/Android [^;)]*;\s*(?:[a-z]{2}[-_][a-z]{2};\s*)?([^;)]+?)(?:\sBuild\/[^;)]*)?[;)]/i)?.[1]?.trim() || "";
  return {
    device: deviceOf(ua),
    os: osVersion ? `${os} ${osVersion}` : os,
    browser,
    deviceModel: model && !/^(K|wv|Linux|U)$/i.test(model) ? model.slice(0, 80) : "",
  };
};

const API_CLIENT_RULES = [
  [/PostmanRuntime\/([^\s;]+)/i, "Postman"],
  [/Insomnia\/([^\s;]+)/i, "Insomnia"],
  [/Thunder Client/i, "Thunder Client"],
  [/curl\/([^\s;]+)/i, "curl"],
  [/HTTPie\/([^\s;]+)/i, "HTTPie"],
  [/axios\/([^\s;]+)/i, "Axios"],
  [/node-fetch\/([^\s;]+)/i, "node-fetch"],
  [/undici/i, "Node.js (Undici)"],
  [/node/i, "Node.js"],
  [/python-requests\/([^\s;]+)/i, "Python Requests"],
  [/python-httpx\/([^\s;]+)/i, "Python HTTPX"],
  [/aiohttp\/([^\s;]+)/i, "Python aiohttp"],
  [/Go-http-client\/([^\s;]+)/i, "Go HTTP"],
  [/okhttp\/([^\s;]+)/i, "OkHttp"],
  [/Dalvik\/([^\s;]+)/i, "Android App"],
  [/Next\.js/i, "Next.js SSR"],
  [/CFNetwork/i, "Apple CFNetwork"],
];

const BOT_CLIENT_RULES = [
  [/facebookexternalhit|Facebot|meta-externalagent/i, "Meta Crawler"],
  [/Googlebot/i, "Googlebot"],
  [/bingbot/i, "Bingbot"],
  [/Applebot/i, "Applebot"],
  [/TelegramBot/i, "Telegram Bot"],
  [/WhatsApp/i, "WhatsApp Preview"],
];

// Parses clean value from Client Hints header such as Sec-CH-UA-Model
const cleanHint = (val) => String(val ?? "").replace(/^"+|"+$/g, "").trim().slice(0, 80);

// Extracts web browser, device hardware model, OS, or API caller from User-Agent and headers
export const parseClientDetails = (ua = "", headers = {}) => {
  const rawUa = str(ua, 500);
  const customClient = cleanHint(headers["x-client-name"] || headers["x-app-name"]);
  const hintModel = cleanHint(headers["sec-ch-ua-model"] || headers["x-device-model"]);
  const hintPlatform = cleanHint(headers["sec-ch-ua-platform"]);

  const apiMatch = API_CLIENT_RULES.find(([rx]) => rx.test(rawUa));
  if (apiMatch || (!rawUa && customClient)) {
    const ver = apiMatch && rawUa.match(apiMatch[0])?.[1];
    const apiClient = customClient || (ver ? `${apiMatch[1]} ${ver}` : apiMatch[1]);
    return {
      clientType: "api",
      browser: apiClient,
      os: hintPlatform || "",
      device: "api",
      deviceModel: hintModel || "API Request",
      apiClient,
    };
  }

  const botMatch = BOT_CLIENT_RULES.find(([rx]) => rx.test(rawUa));
  if (botMatch) {
    return {
      clientType: "bot",
      browser: botMatch[1],
      os: "",
      device: "bot",
      deviceModel: "Crawler / Webhook",
      apiClient: botMatch[1],
    };
  }

  const parsed = parseUserAgent(rawUa);
  const verMatch =
    rawUa.match(/Edg\/(\d+)/i) ||
    rawUa.match(/Firefox\/(\d+)/i) ||
    rawUa.match(/FxiOS\/(\d+)/i) ||
    rawUa.match(/OPR\/(\d+)/i) ||
    rawUa.match(/SamsungBrowser\/(\d+)/i) ||
    rawUa.match(/CriOS\/(\d+)/i) ||
    rawUa.match(/Chrome\/(\d+)/i) ||
    rawUa.match(/Version\/(\d+)/i);
  const browserWithVer = parsed.browser && verMatch?.[1] && !parsed.browser.includes("app")
    ? `${parsed.browser} ${verMatch[1]}`
    : parsed.browser;

  let resolvedModel = hintModel || parsed.deviceModel || "";
  if (!resolvedModel) {
    if (/iPhone/i.test(rawUa)) resolvedModel = "iPhone";
    else if (/iPad/i.test(rawUa)) resolvedModel = "iPad";
    else if (/Macintosh|Mac OS X/i.test(rawUa)) resolvedModel = "Mac";
    else if (/Windows/i.test(rawUa)) resolvedModel = "Windows PC";
    else if (/Android/i.test(rawUa)) resolvedModel = "Android Device";
    else if (/Linux/i.test(rawUa)) resolvedModel = "Linux PC";
  }

  return {
    clientType: parsed.browser ? "browser" : "api",
    browser: customClient || browserWithVer || (rawUa ? rawUa.slice(0, 40) : "Unknown Client"),
    os: parsed.os || hintPlatform || "",
    device: parsed.device,
    deviceModel: resolvedModel || (parsed.device === "desktop" ? "Desktop" : "Unknown Device"),
    apiClient: customClient || "",
  };
};

// Who placed a storefront order: browser visitor id, IP, device details and Meta click ids
export const buildOrderTracking = (req, payload = {}) => {
  const userAgent = str(req?.headers?.["user-agent"], 500);
  return {
    visitorId: str(payload.externalId || payload.visitorId, 100) || null,
    ipAddress: extractClientIp(req) || null,
    userAgent,
    ...parseUserAgent(userAgent),
    language: str(req?.headers?.["accept-language"]?.split(",")?.[0], 20),
    fbp: str(payload.fbp, 200),
    // Cut-short click ids are what Meta flags as modified, so leave plenty of room
    fbc: str(payload.fbc, 512),
    pageUrl: str(payload.eventSourceUrl || payload.pageUrl || req?.headers?.referer, 400),
    checkoutSessionId: str(payload.checkoutSessionId || payload.tracking?.checkoutSessionId, 120),
  };
};
