import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  Pause,
  Square,
  ShieldCheck,
  ImagePlus,
  X,
  Search,
  MessageCircle,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/api-client';
import { useProductCollections } from '@/config/productCollections';
import { toast } from 'sonner';

const PAGE_LIMIT = 50;

// Builds a personalized offer message by replacing {name} with the customer's name
const formatOfferText = (template, name) => {
  const safeName = String(name || 'Customer').trim() || 'Customer';
  return String(template || '').replace(/\{name\}/gi, safeName).trim();
};

// Picks a random integer delay in seconds between minSec and maxSec inclusive
const pickRandomDelaySec = (minSec, maxSec) => {
  const lo = Math.max(5, Math.min(Number(minSec) || 120, Number(maxSec) || 180));
  const hi = Math.max(lo, Number(maxSec) || 180);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
};

// Normalizes a Bangladeshi phone number to 8801XXXXXXXXX without a leading plus sign
const formatBdWhatsAppNumber = (raw) => {
  const digits = String(raw || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('01')) return `88${digits}`;
  if (digits.startsWith('1') && digits.length === 10) return `880${digits}`;
  return digits;
};

// Formats an ISO date string into a concise readable last-order timestamp
const formatOrderDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Renders the temporary WhatsApp Marketing Messages campaign page
const MarketingMessages = () => {
  const { collections: siteCollections } = useProductCollections();
  const siteOptions = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const col of siteCollections || []) {
      const key = String(col.siteKey || '').trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ siteKey: key, label: col.siteName || col.label || key });
    }
    return out;
  }, [siteCollections]);

  const [waStatus, setWaStatus] = useState({ status: 'disconnected', phone: null });
  const [source, setSource] = useState('delivered');
  const [siteKey, setSiteKey] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [search, setSearch] = useState('');
  const [skip, setSkip] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [checkingWa, setCheckingWa] = useState(false);

  const [rows, setRows] = useState([]);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [waCheckMap, setWaCheckMap] = useState({});
  const [sendStateMap, setSendStateMap] = useState({});

  const [messageTemplate, setMessageTemplate] = useState(
    'আসসালামু আলাইকুম {name}, আমাদের ডিসেম্বর ফ্ল্যাশ সেলে রিটার্নিং কাস্টমার হিসেবে আপনি পাচ্ছেন সম্পূর্ণ ফ্রি হোম ডেলিভারি! এই বিশেষ অফারটি নিতে আজই ভিজিট করুন।'
  );
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [minDelaySec, setMinDelaySec] = useState(120);
  const [maxDelaySec, setMaxDelaySec] = useState(180);
  const [queueRunning, setQueueRunning] = useState(false);
  const [queuePaused, setQueuePaused] = useState(false);
  const [countdownSec, setCountdownSec] = useState(0);

  const queueRef = useRef({ running: false, paused: false, timerId: null, tickId: null });
  const fileInputRef = useRef(null);

  // Fetches current WhatsApp session status
  const fetchWaStatus = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/v2/whatsapp/status');
      const data = res?.data?.data || res?.data || {};
      setWaStatus({ status: data.status || 'disconnected', phone: data.phone || null });
    } catch {
      setWaStatus({ status: 'disconnected', phone: null });
    }
  }, []);

  // Fetches paginated recipient rows from delivered orders or customers
  const fetchRecipients = useCallback(async (nextSkip = 0) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        source,
        sort: sortOrder,
        skip: String(nextSkip),
        limit: String(PAGE_LIMIT),
      });
      if (siteKey) params.set('siteKey', siteKey);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiClient.get(`/api/v2/whatsapp/marketing-recipients?${params.toString()}`);
      const payload = res?.data || {};
      const list = Array.isArray(payload.data) ? payload.data : [];
      setRows(list);
      setTotal(Number(payload.pagination?.total || list.length));
      setSkip(nextSkip);
      setSelectedKeys(new Set(list.filter((r) => r.hasWhatsApp !== false && !r.marketingSentAt).map((r) => r.key)));
      setSendStateMap((prev) => {
        const next = { ...prev };
        for (const r of list) {
          if (r.marketingSentAt && next[r.key]?.status !== 'sending') {
            next[r.key] = { status: 'sent', sentAt: formatOrderDate(r.marketingSentAt) };
          }
        }
        return next;
      });
      setWaCheckMap((prev) => {
        const next = { ...prev };
        for (const r of list) {
          if (typeof r.hasWhatsApp === 'boolean') {
            next[r.phone] = { exists: r.hasWhatsApp, jid: r.jid };
          }
        }
        return next;
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load recipient list');
    } finally {
      setLoading(false);
    }
  }, [source, siteKey, sortOrder, search]);

  useEffect(() => {
    fetchWaStatus();
    fetchRecipients(0);
  }, [fetchWaStatus, fetchRecipients]);

  useEffect(() => {
    return () => {
      if (queueRef.current.timerId) clearTimeout(queueRef.current.timerId);
      if (queueRef.current.tickId) clearInterval(queueRef.current.tickId);
    };
  }, []);

  // Checks WhatsApp registration status for all currently loaded rows
  const handleCheckWhatsApp = async () => {
    if (rows.length === 0) return;
    setCheckingWa(true);
    try {
      const phones = rows.map((r) => r.phone).slice(0, 50);
      const res = await apiClient.post('/api/v2/whatsapp/check-numbers', { phones });
      const results = res?.data?.data || {};
      setWaCheckMap((prev) => ({ ...prev, ...results }));

      const validKeys = new Set();
      let validCount = 0;
      let removedCount = 0;
      for (const r of rows) {
        const info = results[r.phone];
        if (info?.exists) {
          validKeys.add(r.key);
          validCount += 1;
        } else if (info && info.exists === false) {
          removedCount += 1;
        }
      }
      setRows((prev) => prev.filter((r) => results[r.phone]?.exists !== false));
      setSelectedKeys(validKeys);
      toast.success(
        `Verified ${rows.length} numbers: ${validCount} active on WhatsApp${removedCount > 0 ? ` (${removedCount} without WhatsApp hidden)` : ''}`
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Connect WhatsApp first to verify numbers');
    } finally {
      setCheckingWa(false);
    }
  };

  // Sends an offer message (text or image+caption) to a single recipient row
  const sendToRow = useCallback(async (row) => {
    const bodyText = formatOfferText(messageTemplate, row.name);
    if (!bodyText && !imageFile) {
      toast.error('Please enter an offer message or attach an image');
      return false;
    }

    const targetNumber = formatBdWhatsAppNumber(row.phone) || row.jid;
    setSendStateMap((prev) => ({ ...prev, [row.key]: { status: 'sending', error: '' } }));
    try {
      if (imageFile) {
        const formData = new FormData();
        formData.append('jidOrPhone', targetNumber);
        formData.append('caption', bodyText);
        formData.append('image', imageFile);
        formData.append('isMarketing', 'true');
        await apiClient.post('/api/v2/whatsapp/send-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await apiClient.post('/api/v2/whatsapp/send', {
          jidOrPhone: targetNumber,
          text: bodyText,
          isMarketing: true,
        });
      }
      setSendStateMap((prev) => ({
        ...prev,
        [row.key]: { status: 'sent', sentAt: new Date().toLocaleTimeString() },
      }));
      return true;
    } catch (err) {
      const msg = err?.response?.data?.message || 'Send failed';
      setSendStateMap((prev) => ({ ...prev, [row.key]: { status: 'failed', error: msg } }));
      return false;
    }
  }, [messageTemplate, imageFile]);

  // Stops the timed auto-send queue and clears active timers
  const stopQueue = useCallback(() => {
    queueRef.current.running = false;
    queueRef.current.paused = false;
    if (queueRef.current.timerId) clearTimeout(queueRef.current.timerId);
    if (queueRef.current.tickId) clearInterval(queueRef.current.tickId);
    queueRef.current.timerId = null;
    queueRef.current.tickId = null;
    setQueueRunning(false);
    setQueuePaused(false);
    setCountdownSec(0);
  }, []);

  // Processes the next eligible recipient in the queue and schedules the random delay
  const processNextInQueue = useCallback(async (pendingList, idx) => {
    if (!queueRef.current.running) return;
    if (queueRef.current.paused) return;
    if (idx >= pendingList.length) {
      stopQueue();
      toast.success('Marketing queue finished!');
      return;
    }

    const target = pendingList[idx];
    const checkInfo = waCheckMap[target.phone];
    if (checkInfo && !checkInfo.exists) {
      setSendStateMap((prev) => ({ ...prev, [target.key]: { status: 'skipped', error: 'No WhatsApp' } }));
      processNextInQueue(pendingList, idx + 1);
      return;
    }

    await sendToRow(target);

    if (!queueRef.current.running || idx + 1 >= pendingList.length) {
      if (idx + 1 >= pendingList.length) {
        stopQueue();
        toast.success('Marketing queue finished!');
      }
      return;
    }

    const delaySec = pickRandomDelaySec(minDelaySec, maxDelaySec);
    setCountdownSec(delaySec);

    if (queueRef.current.tickId) clearInterval(queueRef.current.tickId);
    queueRef.current.tickId = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    queueRef.current.timerId = setTimeout(() => {
      if (queueRef.current.tickId) clearInterval(queueRef.current.tickId);
      queueRef.current.tickId = null;
      processNextInQueue(pendingList, idx + 1);
    }, delaySec * 1000);
  }, [waCheckMap, sendToRow, minDelaySec, maxDelaySec, stopQueue]);

  // Starts the random-paced auto-send queue for selected unsent rows
  const handleStartAutoSend = () => {
    if (waStatus.status !== 'connected') {
      toast.error('Connect your WhatsApp session in WhatsApp Inbox first');
      return;
    }
    const eligible = rows.filter((r) => {
      if (!selectedKeys.has(r.key)) return false;
      const st = sendStateMap[r.key]?.status;
      return st !== 'sent';
    });
    if (eligible.length === 0) {
      toast.error('No unsent selected recipients to send to');
      return;
    }
    queueRef.current.running = true;
    queueRef.current.paused = false;
    setQueueRunning(true);
    setQueuePaused(false);
    processNextInQueue(eligible, 0);
  };

  // Toggles pause/resume state on the active auto-send queue
  const handleTogglePause = () => {
    if (!queueRunning) return;
    if (queuePaused) {
      queueRef.current.paused = false;
      setQueuePaused(false);
      const remaining = rows.filter((r) => selectedKeys.has(r.key) && sendStateMap[r.key]?.status !== 'sent');
      processNextInQueue(remaining, 0);
    } else {
      queueRef.current.paused = true;
      setQueuePaused(true);
      if (queueRef.current.timerId) clearTimeout(queueRef.current.timerId);
      if (queueRef.current.tickId) clearInterval(queueRef.current.tickId);
      setCountdownSec(0);
    }
  };

  // Handles selecting an offer image attachment
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Clears the attached offer image
  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Toggles selection for a single recipient row
  const toggleRowSelection = (key) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Toggles select-all across currently visible rows
  const toggleSelectAll = () => {
    if (selectedKeys.size === rows.length && rows.length > 0) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(rows.map((r) => r.key)));
    }
  };

  const sentCount = useMemo(
    () => rows.filter((r) => sendStateMap[r.key]?.status === 'sent').length,
    [rows, sendStateMap]
  );

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Marketing Messages</h1>
            <Badge variant="outline" className="text-xs border-amber-500/40 text-amber-400 bg-amber-500/10">
              Temporary Tool
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Send personalized WhatsApp offer messages one-by-one or with a random interval directly to customer inboxes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {waStatus.status === 'connected' ? (
            <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 gap-1.5 py-1 px-2.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Connected {waStatus.phone ? `(+${waStatus.phone})` : ''}
            </Badge>
          ) : (
            <Link to="/dashboard/tools/whatsapp">
              <Badge className="bg-red-500/15 text-red-400 border border-red-500/30 gap-1.5 py-1 px-2.5 cursor-pointer">
                <AlertCircle className="h-3.5 w-3.5" />
                WhatsApp Disconnected — Open Inbox
              </Badge>
            </Link>
          )}
          <Button variant="outline" size="sm" onClick={fetchWaStatus}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Refresh Status
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold">Offer Message Template</label>
            <span className="text-[11px] text-muted-foreground">
              Use <code className="px-1 py-0.5 rounded bg-muted">{'{name}'}</code> for customer name
            </span>
          </div>
          <textarea
            value={messageTemplate}
            onChange={(e) => setMessageTemplate(e.target.value)}
            rows={4}
            placeholder="Write your offer message..."
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageSelect}
                className="hidden"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <ImagePlus className="h-4 w-4 mr-1.5" />
                {imageFile ? 'Change Image' : 'Attach Offer Image'}
              </Button>
              {imagePreview && (
                <div className="relative inline-flex items-center gap-2 rounded-md border px-2 py-1 bg-muted/40">
                  <img src={imagePreview} alt="Offer preview" className="h-8 w-8 rounded object-cover" />
                  <span className="text-xs max-w-[140px] truncate">{imageFile?.name}</span>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="rounded-full p-0.5 text-red-500 hover:bg-red-500/15 cursor-pointer"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              Preview: <span className="text-foreground font-medium">{formatOfferText(messageTemplate, rows[0]?.name || 'Rahim').slice(0, 70)}...</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border bg-card p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                Set Random Frequency (Seconds)
              </span>
              <span className="text-xs text-muted-foreground">
                Sent: {sentCount} / {rows.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Min Delay (sec)</label>
                <Input
                  type="number"
                  min={5}
                  value={minDelaySec}
                  onChange={(e) => setMinDelaySec(Math.max(5, Number(e.target.value) || 5))}
                  disabled={queueRunning}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Max Delay (sec)</label>
                <Input
                  type="number"
                  min={5}
                  value={maxDelaySec}
                  onChange={(e) => setMaxDelaySec(Math.max(5, Number(e.target.value) || 5))}
                  disabled={queueRunning}
                />
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground">
              Recommended: 120–180 sec (2–3 min) between messages to keep your WhatsApp account safe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {!queueRunning ? (
              <Button onClick={handleStartAutoSend} className="flex-1" disabled={rows.length === 0}>
                <Play className="h-4 w-4 mr-1.5" />
                Start Auto Send ({selectedKeys.size})
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={handleTogglePause} className="flex-1">
                  {queuePaused ? <Play className="h-4 w-4 mr-1.5" /> : <Pause className="h-4 w-4 mr-1.5" />}
                  {queuePaused ? 'Resume' : 'Pause'}
                </Button>
                <Button variant="destructive" onClick={stopQueue}>
                  <Square className="h-4 w-4 mr-1.5" />
                  Stop
                </Button>
              </>
            )}
            {countdownSec > 0 && (
              <Badge variant="outline" className="text-xs border-primary/40 text-primary py-1.5 px-2.5">
                Next in {countdownSec}s
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="delivered">Completed Orders</option>
              <option value="orders">All Active Orders</option>
              <option value="customers">Customers List</option>
            </select>

            <select
              value={siteKey}
              onChange={(e) => setSiteKey(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All Sites</option>
              {siteOptions.map((s) => (
                <option key={s.siteKey} value={s.siteKey}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="desc">Newest First (Date)</option>
              <option value="asc">Oldest First (Date)</option>
            </select>

            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') fetchRecipients(0);
                }}
                placeholder="Search name / phone..."
                className="pl-8 h-9 w-48 sm:w-56"
              />
            </div>

            <Button variant="outline" size="sm" onClick={() => fetchRecipients(0)} disabled={loading}>
              {loading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
              Load List
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleCheckWhatsApp} disabled={checkingWa || rows.length === 0}>
              {checkingWa ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />}
              Check WhatsApp ({rows.length})
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-black text-left text-xs font-semibold text-white">
                <th className="p-3 w-10">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && selectedKeys.size === rows.length}
                    onChange={toggleSelectAll}
                    className="cursor-pointer"
                  />
                </th>
                <th className="p-3">Customer</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Site / Order</th>
                <th className="p-3">Last Order</th>
                <th className="p-3">WhatsApp</th>
                <th className="p-3">Send Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
                    Loading recipients...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    No recipients found for the current filter.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const waInfo = waCheckMap[row.phone];
                  const sendState = sendStateMap[row.key];
                  return (
                    <tr key={row.key} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedKeys.has(row.key)}
                          onChange={() => toggleRowSelection(row.key)}
                          className="cursor-pointer"
                        />
                      </td>
                      <td className="p-3 font-medium">{row.name}</td>
                      <td className="p-3 font-mono text-xs">{formatBdWhatsAppNumber(row.phone) || row.phone}</td>
                      <td className="p-3 text-xs text-muted-foreground">
                        {row.clientDomain || row.siteKey || '—'}
                        {row.orderNumber ? ` • #${row.orderNumber}` : ''}
                        {row.totalOrders > 1 ? ` (${row.totalOrders} orders)` : ''}
                      </td>
                      <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatOrderDate(row.lastOrderAt)}
                      </td>
                      <td className="p-3">
                        {!waInfo ? (
                          <Badge variant="outline" className="text-[11px]">Unchecked</Badge>
                        ) : waInfo.exists ? (
                          <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px]">
                            <MessageCircle className="h-3 w-3 mr-1" />
                            Active
                          </Badge>
                        ) : (
                          <Badge className="bg-red-500/15 text-red-400 border border-red-500/30 text-[11px]">
                            No WhatsApp
                          </Badge>
                        )}
                      </td>
                      <td className="p-3">
                        {!sendState ? (
                          <span className="text-xs text-muted-foreground">Pending</span>
                        ) : sendState.status === 'sending' ? (
                          <Badge variant="outline" className="text-[11px] text-amber-400 border-amber-500/30">
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Sending
                          </Badge>
                        ) : sendState.status === 'sent' ? (
                          <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px]">
                            Sent {sendState.sentAt ? `(${sendState.sentAt})` : ''}
                          </Badge>
                        ) : sendState.status === 'skipped' ? (
                          <Badge variant="outline" className="text-[11px] text-muted-foreground">
                            Skipped
                          </Badge>
                        ) : (
                          <Badge className="bg-red-500/15 text-red-400 border border-red-500/30 text-[11px]" title={sendState.error}>
                            Failed
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant={sendState?.status === 'sent' ? 'outline' : 'default'}
                          disabled={sendState?.status === 'sending' || waInfo?.exists === false || waStatus.status !== 'connected'}
                          onClick={() => sendToRow(row)}
                        >
                          <Send className="h-3.5 w-3.5 mr-1.5" />
                          {sendState?.status === 'sent' ? 'Resend' : 'Send'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {total > PAGE_LIMIT && (
          <div className="flex items-center justify-between p-3 border-t text-xs text-muted-foreground">
            <span>
              Showing {skip + 1}–{Math.min(skip + rows.length, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={skip === 0 || loading}
                onClick={() => fetchRecipients(Math.max(0, skip - PAGE_LIMIT))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={skip + PAGE_LIMIT >= total || loading}
                onClick={() => fetchRecipients(skip + PAGE_LIMIT)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketingMessages;
