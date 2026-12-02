import { createOriginChecker } from "../config/corsOrigins.js";
import { env } from "../config/env.js";

const isAllowedOrigin = createOriginChecker(env.ALLOWED_ORIGINS);

// Extracts origin from the Origin header or falls back to Referer origin for same-origin GETs
const requestOrigin = (req) => {
  const origin = req.get("origin");
  if (origin) return origin;
  const referer = req.get("referer");
  if (!referer) return "";
  try {
    return new URL(referer).origin;
  } catch {
    return "";
  }
};

// Answers only browser calls from our own sites; CORS alone still lets curl or scripts read the response
export const requireAllowedOrigin = (req, res, next) => {
  const origin = requestOrigin(req);
  if (!origin && process.env.NODE_ENV !== "production") return next();
  if (req.get("sec-fetch-site") === "same-origin") return next();
  if (origin && isAllowedOrigin(origin)) return next();
  return res.status(403).json({ status: "error", message: "Origin not allowed." });
};
