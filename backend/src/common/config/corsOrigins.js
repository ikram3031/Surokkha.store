import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Normalizes URL string to pure hostname and variations
const buildUrlVariations = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") return [];
  const cleaned = rawUrl.trim().replace(/\/+$/, "");
  const variations = new Set();

  try {
    const urlObj = cleaned.startsWith("http://") || cleaned.startsWith("https://")
      ? new URL(cleaned)
      : new URL(`https://${cleaned}`);

    const host = urlObj.hostname.toLowerCase();
    const port = urlObj.port ? `:${urlObj.port}` : "";

    variations.add(`https://${host}${port}`);
    variations.add(`http://${host}${port}`);

    if (host.startsWith("www.")) {
      const nonWww = host.slice(4);
      variations.add(`https://${nonWww}${port}`);
      variations.add(`http://${nonWww}${port}`);
    } else if (!host.includes("localhost") && !host.startsWith("127.")) {
      variations.add(`https://www.${host}${port}`);
      variations.add(`http://www.${host}${port}`);
    }
  } catch {
    variations.add(cleaned);
  }

  return Array.from(variations);
};

// Extracts root domain identifier keyword from hostname or client key
const extractDomainKeyword = (domainOrUrl) => {
  if (!domainOrUrl || typeof domainOrUrl !== "string") return null;
  try {
    const cleaned = domainOrUrl.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    const host = cleaned.split(":")[0];
    const parts = host.split(".");
    if (parts.length >= 2) {
      return parts[parts.length - 2].toLowerCase();
    }
    return host.toLowerCase();
  } catch {
    return null;
  }
};

// Gathers all client configs from filesystem, bundled json, and active config
const loadAllClientConfigs = () => {
  const configs = [];
  const addedKeys = new Set();

  const activePath = path.resolve(__dirname, "activeClient.json");
  const fallbackPath = path.resolve(__dirname, "config.client.json");
  const bundledPath = path.resolve(__dirname, "allClients.json");

  [activePath, fallbackPath].forEach((filePath) => {
    if (fs.existsSync(filePath)) {
      try {
        const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (data?.clientKey && !addedKeys.has(data.clientKey)) {
          configs.push(data);
          addedKeys.add(data.clientKey);
        }
      } catch {}
    }
  });

  if (fs.existsSync(bundledPath)) {
    try {
      const bundled = JSON.parse(fs.readFileSync(bundledPath, "utf8"));
      Object.values(bundled).forEach((data) => {
        if (data?.clientKey && !addedKeys.has(data.clientKey)) {
          configs.push(data);
          addedKeys.add(data.clientKey);
        }
      });
    } catch {}
  }

  const possibleConfigsDirs = [
    path.resolve(__dirname, "../../../configs"),
    path.resolve(process.cwd(), "configs"),
    path.resolve(process.cwd(), "../configs"),
  ];

  for (const dir of possibleConfigsDirs) {
    if (fs.existsSync(dir)) {
      try {
        const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
        for (const file of files) {
          try {
            const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
            if (data?.clientKey && !addedKeys.has(data.clientKey)) {
              configs.push(data);
              addedKeys.add(data.clientKey);
            }
          } catch {}
        }
        break;
      } catch {}
    }
  }

  return configs;
};

// Builds dynamic CORS origins and domain keywords from all registered tenant configs
export const getDynamicCorsConfig = (envAllowedOrigins = "") => {
  const clientConfigs = loadAllClientConfigs();
  const origins = new Set();
  const keywords = new Set(["localhost", "127.0.0.1"]);
  const rootDomains = new Set();

  const localOrigins = [
    "http://localhost",
    "https://localhost",
    "http://127.0.0.1",
    "https://127.0.0.1",
    "http://localhost:3000",
    "https://localhost:3000",
    "http://localhost:5173",
    "https://localhost:5173",
    "http://localhost:5174",
    "http://localhost:8001",
    "http://localhost:8005",
    // Local Surokkha Store (8040) and Shop (8050, 3100) against the live API
    "http://localhost:8040",
    "http://localhost:8050",
    "http://localhost:3100",
    "http://127.0.0.1:3100",
    "http://127.0.0.1:8040",
    "http://127.0.0.1:8050",
    "http://127.0.0.1:3000",
    "https://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "https://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:8001",
    "http://127.0.0.1:8005",
    "https://surokkha.shop",
    "https://www.surokkha.shop",
    "https://admin.surokkha.shop",
    "https://kawaiikutir.shop",
    "https://www.kawaiikutir.shop",
    "https://admin.plexivia.online",
  ];
  localOrigins.forEach((o) => origins.add(o));

  clientConfigs.forEach((cfg) => {
    if (cfg.clientKey) {
      keywords.add(cfg.clientKey.toLowerCase());
    }

    const domain = cfg.domain;
    if (domain) {
      rootDomains.add(domain.toLowerCase());
      buildUrlVariations(domain).forEach((v) => origins.add(v));
      const kw = extractDomainKeyword(domain);
      if (kw) keywords.add(kw);

      const standardSubdomains = ["admin", "dashboard", "server", "api", "service", "store", "v2"];
      standardSubdomains.forEach((sub) => {
        origins.add(`https://${sub}.${domain}`);
        origins.add(`http://${sub}.${domain}`);
      });
    }

    [
      cfg.storefrontUrl,
      cfg.dashboardUrl,
      cfg.apiBaseUrl,
      cfg.serviceApiBaseUrl,
      ...(Array.isArray(cfg.dashboardUrls) ? cfg.dashboardUrls : []),
    ].forEach((url) => {
      if (url) {
        buildUrlVariations(url).forEach((v) => origins.add(v));
        const kw = extractDomainKeyword(url);
        if (kw) keywords.add(kw);
      }
    });

    if (cfg.sites && typeof cfg.sites === "object") {
      Object.values(cfg.sites).forEach((site) => {
        if (site?.domain) {
          rootDomains.add(site.domain.toLowerCase());
          buildUrlVariations(site.domain).forEach((v) => origins.add(v));
          const kw = extractDomainKeyword(site.domain);
          if (kw) keywords.add(kw);
        }
        [site?.url, site?.storefrontUrl, site?.apiBaseUrl].forEach((siteUrl) => {
          if (siteUrl) {
            buildUrlVariations(siteUrl).forEach((v) => origins.add(v));
            const kw = extractDomainKeyword(siteUrl);
            if (kw) keywords.add(kw);
          }
        });
      });
    }
  });

  if (envAllowedOrigins) {
    envAllowedOrigins
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean)
      .forEach((o) => {
        origins.add(o);
        const kw = extractDomainKeyword(o);
        if (kw) keywords.add(kw);
      });
  }

  return {
    allowedOrigins: Array.from(origins),
    clientKeywords: Array.from(keywords),
    rootDomains: Array.from(rootDomains),
  };
};

// Allows configured origins, subdomains of registered client domains, and localhost outside production
export const createOriginChecker = (envAllowedOrigins = "") => {
  const { allowedOrigins, rootDomains } = getDynamicCorsConfig(envAllowedOrigins);

  return (origin) => {
    if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) return true;
    try {
      const host = new URL(origin).hostname.toLowerCase();
      if (process.env.NODE_ENV !== "production" && (host === "localhost" || host === "127.0.0.1")) return true;
      return rootDomains.some((domain) => host === domain || host.endsWith(`.${domain}`));
    } catch {
      return false;
    }
  };
};
