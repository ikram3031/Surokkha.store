import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageCircle,
  QrCode,
  Send,
  Search,
  RefreshCw,
  Power,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';

// Formats ISO timestamps into readable short time or date labels
const formatTime = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

// Renders the real-time WhatsApp Inbox and QR pairing workspace
const WhatsappInbox = () => {
  const { user } = useAuth();
  const isAdmin = ['Owner', 'Admin'].includes(user?.role);

  const [waStatus, setWaStatus] = useState({ status: 'disconnected', connectedPhone: null, qrDataUrl: null, lastError: null });
  const [chats, setChats] = useState([]);
  const [selectedJid, setSelectedJid] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [showQrPanel, setShowQrPanel] = useState(false);
  const messagesEndRef = useRef(null);

  // Fetches current WhatsApp connection status from the service backend
  const fetchStatus = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/v2/whatsapp/status');
      const data = res.data?.data;
      if (data) {
        setWaStatus(data);
        if (data.status === 'qr') setShowQrPanel(true);
        if (data.status === 'connected') setShowQrPanel(false);
      }
    } catch {
      toast.error('Failed to check WhatsApp status');
    }
  }, []);

  // Fetches chat threads ordered by latest message
  const fetchChats = useCallback(async (q = '') => {
    try {
      const res = await apiClient.get('/api/v2/whatsapp/chats', { params: q ? { search: q } : {} });
      setChats(res.data?.data?.chats || []);
    } catch {
      toast.error('Failed to load WhatsApp chats');
    } finally {
      setLoadingChats(false);
    }
  }, []);

  // Fetches message history for the selected WhatsApp chat
  const fetchMessages = useCallback(async (jid) => {
    if (!jid) return;
    setLoadingMessages(true);
    try {
      const res = await apiClient.get(`/api/v2/whatsapp/chats/${encodeURIComponent(jid)}/messages`);
      setMessages(res.data?.data?.messages || []);
      setChats((prev) => prev.map((c) => (c.jid === jid ? { ...c, unreadCount: 0 } : c)));
    } catch {
      toast.error('Failed to load messages');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
    void fetchChats();
  }, [fetchStatus, fetchChats]);

  useEffect(() => {
    if (!showQrPanel || waStatus.status === 'connected' || waStatus.status === 'disconnected') {
      return undefined;
    }
    const timer = setInterval(() => {
      void fetchStatus();
    }, 2000);
    return () => clearInterval(timer);
  }, [showQrPanel, waStatus.status, fetchStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchChats(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, fetchChats]);

  useEffect(() => {
    if (selectedJid) {
      void fetchMessages(selectedJid);
    }
  }, [selectedJid, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Handles incoming real-time WhatsApp status events
    const onStatus = (e) => {
      const data = e.detail;
      if (!data) return;
      setWaStatus(data);
      if (data.status === 'qr') setShowQrPanel(true);
      if (data.status === 'connected') {
        setShowQrPanel(false);
        toast.success(`WhatsApp connected (${data.connectedPhone || 'Linked'})`);
      }
    };

    // Handles incoming real-time WhatsApp message events
    const onMessage = (e) => {
      const { chat, message } = e.detail || {};
      if (!chat || !message) return;

      setChats((prev) => {
        const filtered = prev.filter((c) => c.jid !== chat.jid);
        const nextChat = selectedJid === chat.jid ? { ...chat, unreadCount: 0 } : chat;
        return [nextChat, ...filtered];
      });

      if (selectedJid === message.jid) {
        setMessages((prev) => {
          if (prev.some((m) => m.messageId === message.messageId)) return prev;
          return [...prev, message];
        });
      }
    };

    window.addEventListener('whatsapp:status', onStatus);
    window.addEventListener('whatsapp:message', onMessage);
    return () => {
      window.removeEventListener('whatsapp:status', onStatus);
      window.removeEventListener('whatsapp:message', onMessage);
    };
  }, [selectedJid]);

  // Starts WhatsApp session and reveals QR pairing panel
  const handleConnect = async () => {
    setConnecting(true);
    setShowQrPanel(true);
    try {
      const res = await apiClient.post('/api/v2/whatsapp/connect');
      if (res.data?.data) setWaStatus(res.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to start WhatsApp session');
    } finally {
      setConnecting(false);
    }
  };

  // Disconnects and clears the paired WhatsApp session
  const handleDisconnect = async () => {
    try {
      const res = await apiClient.post('/api/v2/whatsapp/disconnect');
      if (res.data?.data) setWaStatus(res.data.data);
      setShowQrPanel(false);
      toast.success('WhatsApp disconnected');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to disconnect');
    }
  };

  // Sends a plain-text reply to the active chat or entered phone number
  const handleSend = async (e) => {
    e.preventDefault();
    const target = selectedJid || newPhone.trim();
    const text = draft.trim();
    if (!target || !text || sending) return;

    setSending(true);
    try {
      const res = await apiClient.post('/api/v2/whatsapp/send', { jidOrPhone: target, text });
      const sentJid = res.data?.data?.jid;
      setDraft('');
      if (!selectedJid && sentJid) {
        setNewPhone('');
        setSelectedJid(sentJid);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const selectedChat = chats.find((c) => c.jid === selectedJid);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] p-4 md:p-6 gap-4">
      <PageHeader
        title="WhatsApp Inbox"
        description="Customer support chat via dedicated WhatsApp Web session"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {waStatus.status === 'connected' ? (
              <Badge variant="outline" className="gap-1.5 border-emerald-500/40 text-emerald-500 bg-emerald-500/10 py-1 px-2.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected {waStatus.connectedPhone ? `(+${waStatus.connectedPhone})` : ''}
              </Badge>
            ) : waStatus.status === 'connecting' || waStatus.status === 'qr' ? (
              <Badge variant="outline" className="gap-1.5 border-amber-500/40 text-amber-500 bg-amber-500/10 py-1 px-2.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {waStatus.status === 'qr' ? 'Scan QR to Pair' : 'Connecting...'}
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1.5 border-destructive/40 text-destructive bg-destructive/10 py-1 px-2.5">
                <AlertCircle className="h-3.5 w-3.5" />
                Disconnected
              </Badge>
            )}

            {isAdmin && waStatus.status !== 'connected' && (
              <Button size="sm" onClick={handleConnect} disabled={connecting} className="gap-1.5">
                <QrCode className="h-4 w-4" />
                {connecting ? 'Starting...' : 'Connect QR'}
              </Button>
            )}

            {isAdmin && waStatus.status === 'connected' && (
              <Button size="sm" variant="outline" onClick={handleDisconnect} className="gap-1.5 text-destructive">
                <Power className="h-4 w-4" />
                Disconnect
              </Button>
            )}

            <Button size="icon" variant="ghost" onClick={() => { void fetchStatus(); void fetchChats(search); }} title="Refresh">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {showQrPanel && waStatus.status !== 'connected' && (
        <div className="rounded-xl border bg-card p-5 flex flex-col sm:flex-row items-center gap-6">
          <div className="flex h-56 w-56 shrink-0 items-center justify-center rounded-lg border bg-white p-2">
            {waStatus.qrDataUrl ? (
              <img src={waStatus.qrDataUrl} alt="WhatsApp Pairing QR" className="h-full w-full object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground text-xs text-center">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span>Generating QR code...</span>
              </div>
            )}
          </div>
          <div className="space-y-2 text-sm">
            <h3 className="font-semibold text-base">Pair Secondary WhatsApp Account</h3>
            <p className="text-muted-foreground">
              Open WhatsApp on your phone → Linked Devices → Link a Device → Scan this QR code.
            </p>
            {waStatus.lastError && <p className="text-xs text-destructive">{waStatus.lastError}</p>}
            <Button size="sm" variant="outline" onClick={() => setShowQrPanel(false)}>
              Hide QR
            </Button>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 rounded-xl border bg-card overflow-hidden">
        <div className="md:col-span-4 border-r flex flex-col min-h-0">
          <div className="p-3 border-b space-y-2">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search phone or message..."
                className="pl-9"
              />
            </div>
            <div className="flex gap-1.5">
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="New chat: 01XXXXXXXXX"
                className="h-8 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-8 text-xs shrink-0"
                disabled={!newPhone.trim()}
                onClick={() => setSelectedJid(null)}
              >
                <Phone className="h-3.5 w-3.5 mr-1" />
                Start
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y">
            {loadingChats ? (
              <div className="p-4 text-sm text-muted-foreground">Loading chats...</div>
            ) : chats.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No WhatsApp conversations yet.
              </div>
            ) : (
              chats.map((chat) => {
                const active = selectedJid === chat.jid;
                return (
                  <button
                    key={chat.jid}
                    type="button"
                    onClick={() => setSelectedJid(chat.jid)}
                    className={`w-full text-left p-3 hover:bg-muted/50 transition-colors flex items-start justify-between gap-2 ${
                      active ? 'bg-muted' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">
                          {chat.pushName || `+${chat.phone}`}
                        </span>
                        {chat.pushName && (
                          <span className="text-xs text-muted-foreground truncate">+{chat.phone}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{chat.lastMessage}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[11px] text-muted-foreground">{formatTime(chat.lastMessageAt)}</span>
                      {chat.unreadCount > 0 && (
                        <Badge className="h-5 min-w-5 px-1.5 text-[10px] justify-center">
                          {chat.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="md:col-span-8 flex flex-col min-h-0">
          {selectedJid || newPhone.trim() ? (
            <>
              <div className="p-3.5 border-b flex items-center justify-between bg-muted/20">
                <div>
                  <div className="font-semibold text-sm">
                    {selectedChat?.pushName || (selectedChat ? `+${selectedChat.phone}` : newPhone.trim())}
                  </div>
                  {selectedChat?.pushName && (
                    <div className="text-xs text-muted-foreground">+{selectedChat.phone}</div>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-muted/10">
                {loadingMessages ? (
                  <div className="text-sm text-muted-foreground">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="text-sm text-muted-foreground text-center py-8">
                    No messages in this thread yet. Send a message below.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isOut = msg.direction === 'out';
                    return (
                      <div key={msg.messageId} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${
                            isOut ? 'bg-primary text-primary-foreground' : 'bg-muted border'
                          }`}
                        >
                          <div>{msg.body}</div>
                          <div
                            className={`text-[10px] mt-1 text-right ${
                              isOut ? 'text-primary-foreground/70' : 'text-muted-foreground'
                            }`}
                          >
                            {formatTime(msg.timestamp)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 border-t flex gap-2 bg-card">
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    waStatus.status === 'connected'
                      ? 'Type a WhatsApp reply...'
                      : 'Connect WhatsApp first to send replies...'
                  }
                  disabled={waStatus.status !== 'connected' || sending}
                  maxLength={4096}
                />
                <Button type="submit" disabled={waStatus.status !== 'connected' || !draft.trim() || sending}>
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-6 text-center gap-2">
              <MessageCircle className="h-10 w-10 opacity-40" />
              <p className="text-sm font-medium">Select a conversation or enter a phone number</p>
              <p className="text-xs max-w-sm">
                Incoming WhatsApp messages appear here in real time once your secondary WhatsApp is paired.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WhatsappInbox;
