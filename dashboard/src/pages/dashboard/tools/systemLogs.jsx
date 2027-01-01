import { useEffect, useState, useRef } from "react";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Terminal,
  Trash2,
  Search,
  Pause,
  Play,
  Database,
  Activity,
  ArrowDown,
  ShieldCheck,
  Globe,
  Cpu,
  Smartphone,
  Monitor,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

const API_UA_RULES = [
  [/PostmanRuntime\/([^\s;]+)/i, "Postman"],
  [/Insomnia\/([^\s;]+)/i, "Insomnia"],
  [/Thunder Client/i, "Thunder Client"],
  [/curl\/([^\s;]+)/i, "curl"],
  [/HTTPie\/([^\s;]+)/i, "HTTPie"],
  [/axios\/([^\s;]+)/i, "Axios"],
  [/node-fetch\/([^\s;]+)/i, "node-fetch"],
  [/undici/i, "Node.js (Undici)"],
  [/python-requests\/([^\s;]+)/i, "Python Requests"],
  [/python-httpx\/([^\s;]+)/i, "Python HTTPX"],
  [/aiohttp\/([^\s;]+)/i, "Python aiohttp"],
  [/Go-http-client\/([^\s;]+)/i, "Go HTTP"],
  [/okhttp\/([^\s;]+)/i, "OkHttp"],
  [/Next\.js/i, "Next.js SSR"],
  [/facebookexternalhit|Facebot|meta-externalagent/i, "Meta Crawler"],
  [/Googlebot/i, "Googlebot"],
];

const BROWSER_UA_RULES = [
  [/FBAN|FBAV|FB_IAB/i, "Facebook App"],
  [/Instagram/i, "Instagram App"],
  [/WhatsApp/i, "WhatsApp"],
  [/TikTok|musical_ly|BytedanceWebview/i, "TikTok App"],
  [/Edg\/(\d+)/i, "Edge"],
  [/OPR\/(\d+)/i, "Opera"],
  [/SamsungBrowser\/(\d+)/i, "Samsung Internet"],
  [/Firefox\/(\d+)|FxiOS\/(\d+)/i, "Firefox"],
  [/CriOS\/(\d+)|Chrome\/(\d+)/i, "Chrome"],
  [/Version\/(\d+).*Safari/i, "Safari"],
  [/Safari\//i, "Safari"],
];

// Parses browser, API client, and device model metadata from stored fields or raw User-Agent fallback
const resolveClientInfo = (log = {}) => {
  if (log.browser || log.deviceModel || log.apiClient) {
    return {
      clientType: log.clientType || (log.apiClient ? "api" : "browser"),
      clientLabel: log.apiClient || log.browser || "Unknown",
      deviceLabel: log.deviceModel || log.os || log.device || "—",
      osLabel: log.os || "",
      deviceKind: log.device || "desktop",
    };
  }

  const ua = String(log.userAgent || "");
  if (!ua) {
    return {
      clientType: "api",
      clientLabel: "Internal / Unknown",
      deviceLabel: "—",
      osLabel: "",
      deviceKind: "api",
    };
  }

  for (const [rx, label] of API_UA_RULES) {
    const match = ua.match(rx);
    if (match) {
      const name = match[1] ? `${label} ${match[1]}` : label;
      return {
        clientType: "api",
        clientLabel: name,
        deviceLabel: "API Request",
        osLabel: "",
        deviceKind: "api",
      };
    }
  }

  let clientLabel = "";
  for (const [rx, label] of BROWSER_UA_RULES) {
    const match = ua.match(rx);
    if (match) {
      const ver = match[1] || match[2];
      clientLabel = ver ? `${label} ${ver}` : label;
      break;
    }
  }

  const modelMatch = ua.match(/Android [^;)]*;\s*(?:[a-z]{2}[-_][a-z]{2};\s*)?([^;)]+?)(?:\sBuild\/[^;)]*)?[;)]/i)?.[1]?.trim();
  const cleanModel = modelMatch && !/^(K|wv|Linux|U)$/i.test(modelMatch) ? modelMatch : "";
  const androidVer = ua.match(/Android (\d+(?:\.\d+)?)/i)?.[1];
  const iosVer = ua.match(/OS (\d+(?:_\d+)?) like Mac OS X/i)?.[1]?.replace("_", ".");

  let osLabel = "";
  let deviceLabel = cleanModel;
  let deviceKind = "desktop";

  if (/iPhone/i.test(ua)) {
    deviceKind = "mobile";
    deviceLabel = deviceLabel || "iPhone";
    osLabel = iosVer ? `iOS ${iosVer}` : "iOS";
  } else if (/iPad/i.test(ua)) {
    deviceKind = "tablet";
    deviceLabel = deviceLabel || "iPad";
    osLabel = iosVer ? `iPadOS ${iosVer}` : "iPadOS";
  } else if (/Android/i.test(ua)) {
    deviceKind = "mobile";
    deviceLabel = deviceLabel || "Android Device";
    osLabel = androidVer ? `Android ${androidVer}` : "Android";
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    deviceLabel = deviceLabel || "Mac";
    osLabel = "macOS";
  } else if (/Windows NT 10/i.test(ua)) {
    deviceLabel = deviceLabel || "Windows PC";
    osLabel = "Windows 10/11";
  } else if (/Windows/i.test(ua)) {
    deviceLabel = deviceLabel || "Windows PC";
    osLabel = "Windows";
  } else if (/Linux/i.test(ua)) {
    deviceLabel = deviceLabel || "Linux PC";
    osLabel = "Linux";
  }

  return {
    clientType: clientLabel ? "browser" : "api",
    clientLabel: clientLabel || ua.slice(0, 32),
    deviceLabel: deviceLabel || "Unknown Device",
    osLabel,
    deviceKind,
  };
};

// Displays full-width real-time API request logs including IP, browser/API client, and device model
const SystemLogs = () => {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [isPaused, setIsPaused] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [myIp, setMyIp] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    apiClient
      .get("/api/v1/developer/my-ip")
      .then((res) => setMyIp(res.data?.data?.ip || ""))
      .catch(() => {});
  }, []);

  // Fetches buffered recent request logs from the backend API
  const fetchLogs = async () => {
    try {
      const response = await apiClient.get("/api/v1/developer/logs");
      if (response.data?.status === "success" && Array.isArray(response.data.data)) {
        setLogs(response.data.data);
      }
    } catch (err) {
      console.error("Failed to load initial logs:", err);
    }
  };

  useEffect(() => {
    fetchLogs();

    let eventSource = null;
    let lastSseMessageAt = 0;
    try {
      const baseUrl = apiClient.defaults.baseURL || window.location.origin;
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("auth_token") ||
        localStorage.getItem("token");
      const sseUrl = `${baseUrl}/api/v1/developer/logs/stream${token ? `?token=${encodeURIComponent(token)}` : ""}`;

      eventSource = new EventSource(sseUrl, { withCredentials: true });

      eventSource.onmessage = (event) => {
        lastSseMessageAt = Date.now();
        if (isPaused) return;
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === "INIT" && Array.isArray(parsed.logs)) {
            setLogs(parsed.logs);
          } else if (parsed.timestamp || parsed.message || parsed.path) {
            setLogs((prev) => [...prev.slice(-400), parsed]);
          }
        } catch {
          if (event.data) {
            setLogs((prev) => [
              ...prev.slice(-400),
              { message: event.data, timestamp: new Date().toISOString() },
            ]);
          }
        }
      };

      eventSource.onerror = () => {
        eventSource?.close();
      };
    } catch {
      eventSource = null;
    }

    const interval = setInterval(() => {
      const sseHealthy =
        eventSource &&
        eventSource.readyState === EventSource.OPEN &&
        Date.now() - lastSseMessageAt < 10000;
      if (!isPaused && !sseHealthy) {
        fetchLogs();
      }
    }, 3000);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [isPaused]);

  useEffect(() => {
    if (!autoScroll || !scrollContainerRef.current) return;
    scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
  }, [logs, autoScroll]);

  // Downloads a gzipped MongoDB snapshot from the developer backup endpoint
  const handleDownloadBackup = async () => {
    try {
      setIsDownloading(true);
      const response = await apiClient.get("/api/v1/developer/db-backup", {
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "application/gzip" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;

      const contentDisposition = response.headers["content-disposition"];
      let filename = `mongodb_backup_${new Date().toISOString().replace(/[:.]/g, "-")}.json.gz`;
      if (contentDisposition) {
        const matches = /filename="?([^";]+)"?/g.exec(contentDisposition);
        if (matches && matches[1]) {
          filename = matches[1];
        }
      }

      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Database backup downloaded successfully!");
    } catch (err) {
      console.error("Backup download failed:", err);
      toast.error("Failed to download database backup.");
    } finally {
      setIsDownloading(false);
    }
  };

  // Renders colored HTTP method badge
  const getMethodBadge = (method) => {
    const m = (method || "").toUpperCase();
    switch (m) {
      case "GET":
        return <Badge className="bg-blue-500/15 text-blue-500 dark:text-blue-400 border-blue-500/30 text-[10px] font-mono">GET</Badge>;
      case "POST":
        return <Badge className="bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-mono">POST</Badge>;
      case "PUT":
      case "PATCH":
        return <Badge className="bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/30 text-[10px] font-mono">{m}</Badge>;
      case "DELETE":
        return <Badge className="bg-red-500/15 text-red-500 dark:text-red-400 border-red-500/30 text-[10px] font-mono">DEL</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px] font-mono">{m || "LOG"}</Badge>;
    }
  };

  // Renders colored HTTP status code
  const getStatusBadge = (status) => {
    if (!status) return null;
    const s = parseInt(status, 10);
    if (s >= 200 && s < 300) {
      return <span className="font-mono font-semibold text-emerald-500">{s}</span>;
    }
    if (s >= 300 && s < 400) {
      return <span className="font-mono font-semibold text-blue-400">{s}</span>;
    }
    if (s >= 400 && s < 500) {
      return <span className="font-mono font-semibold text-amber-500">{s}</span>;
    }
    return <span className="font-mono font-semibold text-destructive">{s}</span>;
  };

  // Formats log timestamp into 24h localized time with milliseconds
  const formatLogTime = (ts) => {
    if (!ts) return "—";
    const d = new Date(ts);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString("en-GB", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        fractionalSecondDigits: 3,
      });
    }
    if (typeof ts === "string" && /^\d{2}:\d{2}:\d{2}/.test(ts)) {
      return ts;
    }
    return String(ts);
  };

  const filteredLogs = logs.filter((log) => {
    const text = typeof log === "string" ? log : JSON.stringify(log);
    const matchesQuery = !filter || text.toLowerCase().includes(filter.toLowerCase());
    const matchesMethod =
      methodFilter === "ALL" ||
      (typeof log === "object" && log.method && log.method.toUpperCase() === methodFilter);
    return matchesQuery && matchesMethod;
  });

  const selectedMeta = selectedLog && typeof selectedLog === "object" ? resolveClientInfo(selectedLog) : null;

  return (
    <div className="w-full flex-1 space-y-4 p-0 md:p-2">
      <PageHeader
        back={false}
        title="System Logs"
        badge={
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Stream
          </Badge>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPaused(!isPaused)}
              className="shadow-2xs text-xs"
            >
              {isPaused ? <Play className="h-3.5 w-3.5 mr-1.5 text-primary" /> : <Pause className="h-3.5 w-3.5 mr-1.5 text-primary" />}
              {isPaused ? "Resume Live" : "Pause Stream"}
            </Button>
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-1 items-center space-x-2 w-full sm:max-w-lg relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter by endpoint, IP, browser, device model, API client, or status..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-8 h-9 text-xs w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex flex-wrap items-center rounded-lg border bg-card p-1 gap-0.5 text-xs">
            {["ALL", "GET", "POST", "PUT", "DELETE"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`min-h-8 px-3 py-1 rounded-md font-mono text-xs transition-all cursor-pointer ${
                  methodFilter === m
                    ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <Button
            variant={autoScroll ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoScroll(!autoScroll)}
            className="h-9 text-xs shrink-0"
            title="Auto-scroll to latest log"
          >
            <ArrowDown className="h-3.5 w-3.5 mr-1" />
            {autoScroll ? "Auto-scroll On" : "Auto-scroll Off"}
          </Button>
        </div>
      </div>

      <div className="w-full rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-200 shadow-xl overflow-hidden font-mono text-xs">
        <div className="flex items-center justify-between px-3 py-2 bg-zinc-900/90 border-b border-zinc-800 text-[11px] text-zinc-400">
          <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-primary" /> API Request &amp; Visitor Telemetry Stream
          </span>

          <div className="flex items-center gap-3">
            <span>Buffer: {filteredLogs.length}</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              Connected
            </span>
          </div>
        </div>

        <div ref={scrollContainerRef} className="h-[540px] w-full overflow-auto select-text">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
              <Activity className="h-8 w-8 text-zinc-600 animate-pulse" />
              <span>Waiting for API requests and server events...</span>
            </div>
          ) : (
            <table className="w-full min-w-[1040px] border-collapse text-left text-[11px]">
              <thead className="sticky top-0 z-10 bg-zinc-900/95 border-b border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-3 py-2 font-semibold whitespace-nowrap">Time</th>
                  <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Layer</th>
                  <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Method</th>
                  <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Status</th>
                  <th className="px-2.5 py-2 font-semibold whitespace-nowrap text-right">Latency / Size</th>
                  <th className="px-3 py-2 font-semibold whitespace-nowrap">Visitor IP</th>
                  <th className="px-3 py-2 font-semibold whitespace-nowrap">Browser / API Client</th>
                  <th className="px-3 py-2 font-semibold whitespace-nowrap">Device / Model</th>
                  <th className="px-3 py-2 font-semibold">Endpoint / Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {filteredLogs.map((log, index) => {
                  if (typeof log === "string") {
                    return (
                      <tr key={index} className="hover:bg-zinc-900/60">
                        <td className="px-3 py-1.5 text-zinc-500 whitespace-nowrap">#{index + 1}</td>
                        <td className="px-2.5 py-1.5 whitespace-nowrap">SYS</td>
                        <td className="px-2.5 py-1.5 whitespace-nowrap">{getMethodBadge("LOG")}</td>
                        <td colSpan={6} className="px-3 py-1.5 text-zinc-300 break-all" title={log}>
                          {log}
                        </td>
                      </tr>
                    );
                  }

                  const time = formatLogTime(log.timestamp);
                  const pathText = log.path || log.url || log.message || JSON.stringify(log);
                  const ipVal = log.ip || log.clientIp || "";
                  const durationVal = log.responseTime ?? log.duration;
                  const meta = resolveClientInfo(log);
                  const isSelected = selectedLog === log;

                  return (
                    <tr
                      key={index}
                      onClick={() => setSelectedLog(isSelected ? null : log)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "bg-zinc-800/80" : "hover:bg-zinc-900/60"
                      }`}
                    >
                      <td className="px-3 py-1.5 text-zinc-400 whitespace-nowrap" title={time}>
                        {time}
                      </td>
                      <td className="px-2.5 py-1.5 whitespace-nowrap">
                        <Badge variant="outline" className="text-[10px] font-mono border-zinc-700 text-zinc-300">
                          {log.layer || log.source || "API"}
                        </Badge>
                      </td>
                      <td className="px-2.5 py-1.5 whitespace-nowrap">
                        {getMethodBadge(log.method || log.layer)}
                      </td>
                      <td className="px-2.5 py-1.5 whitespace-nowrap">
                        {log.status ? getStatusBadge(log.status) : <span className="text-zinc-600">—</span>}
                      </td>
                      <td className="px-2.5 py-1.5 text-right whitespace-nowrap text-zinc-400">
                        <span>{durationVal !== undefined ? `${durationVal}ms` : "—"}</span>
                        {log.size && <span className="ml-1.5 text-zinc-500">· {log.size}</span>}
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap" title={ipVal}>
                        {ipVal ? (
                          <span className="text-amber-400/95">
                            {ipVal}
                            {myIp && ipVal === myIp && (
                              <span className="ml-1 font-semibold text-emerald-400">[me]</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap" title={log.userAgent || meta.clientLabel}>
                        <span className="inline-flex items-center gap-1.5">
                          {meta.clientType === "api" ? (
                            <Cpu className="size-3 text-violet-400 shrink-0" />
                          ) : (
                            <Globe className="size-3 text-sky-400 shrink-0" />
                          )}
                          <span className={meta.clientType === "api" ? "text-violet-300" : "text-sky-300"}>
                            {meta.clientLabel}
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap" title={`${meta.deviceLabel} ${meta.osLabel}`}>
                        <span className="inline-flex items-center gap-1.5 text-zinc-300">
                          {meta.deviceKind === "mobile" || meta.deviceKind === "tablet" ? (
                            <Smartphone className="size-3 text-emerald-400 shrink-0" />
                          ) : meta.clientType === "api" ? (
                            <Terminal className="size-3 text-zinc-500 shrink-0" />
                          ) : (
                            <Monitor className="size-3 text-zinc-400 shrink-0" />
                          )}
                          <span>{meta.deviceLabel}</span>
                          {meta.osLabel && (
                            <span className="text-zinc-500">({meta.osLabel})</span>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-zinc-200 max-w-[380px] truncate" title={pathText}>
                        {pathText}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {selectedMeta && (
          <div className="border-t border-zinc-800 bg-zinc-900/95 px-3 py-2.5 text-[11px] flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3 text-zinc-300">
                <span><strong className="text-zinc-500">IP:</strong> {selectedLog.ip || "—"}</span>
                <span><strong className="text-zinc-500">Client:</strong> {selectedMeta.clientLabel}</span>
                <span><strong className="text-zinc-500">Device:</strong> {selectedMeta.deviceLabel} {selectedMeta.osLabel ? `(${selectedMeta.osLabel})` : ""}</span>
                <span><strong className="text-zinc-500">Source:</strong> {selectedLog.source || selectedLog.layer || "—"}</span>
              </div>
              <p className="text-zinc-400 break-all">
                <strong className="text-zinc-500">Path:</strong> {selectedLog.path || selectedLog.url || "—"}
              </p>
              {selectedLog.userAgent && (
                <p className="text-zinc-500 break-all">
                  <strong className="text-zinc-400">User-Agent:</strong> {selectedLog.userAgent}
                </p>
              )}
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setSelectedLog(null)}
              className="h-7 w-7 text-destructive hover:bg-destructive/15 shrink-0"
              aria-label="Close request inspector"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}
      </div>

      <Card className="border-border/70">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Administrative Actions
          </CardTitle>
          <CardDescription className="text-xs">
            Manage the local log buffer or download a compressed MongoDB snapshot.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="cancel"
            size="sm"
            onClick={() => {
              setLogs([]);
              setSelectedLog(null);
            }}
            className="h-9 text-xs"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" />
            Clear Buffer
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownloadBackup}
            disabled={isDownloading}
            className="h-9 text-xs font-medium"
          >
            <Database className={`h-3.5 w-3.5 mr-1.5 text-primary ${isDownloading ? "animate-spin" : ""}`} />
            {isDownloading ? "Downloading..." : "Database Backup"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default SystemLogs;
