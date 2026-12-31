import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Search,
  RefreshCw,
  Power,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
  Plus,
  ArrowLeft,
  Check,
  CheckCheck,
  Tag,
  X,
  Reply,
  PhoneIncoming,
  QrCode,
  UserPlus,
  ImagePlus,
  Paperclip,
  Share2,
  FileText,
  Globe,
  ShoppingBag,
  Bell,
  BellOff,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { apiClient, getApiBaseUrl } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';
import { captureInvoiceImage } from '@/utils/invoiceImage';
import { WhatsAppShareModal, WhatsAppProductPreviewCard } from './WhatsAppSharePopover';

const TAG_STYLES = {
  'New Order': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  Paid: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'New Customer': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Follow Up': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
};

// Renders the familiar WhatsApp phone-in-bubble brand glyph
const WhatsAppGlyph = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.08c-.25.7-1.44 1.34-2 1.42-.51.08-1.15.11-1.86-.11-.43-.14-.98-.32-1.69-.62-2.98-1.29-4.92-4.29-5.07-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43z" />
  </svg>
);

// Formats ISO timestamps into WhatsApp-style time or short date labels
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
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  ) {
    return 'Yesterday';
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

// Computes deterministic avatar initials from a display name or phone
const getInitials = (name, phone) => {
  const clean = String(name || '').trim();
  if (clean && !clean.startsWith('+')) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.slice(-2) || 'WA';
};

// Normalizes raw local phone input into a WhatsApp JID
const toWhatsAppJid = (input) => {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (raw.includes('@s.whatsapp.net') || raw.includes('@lid')) return raw;
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `88${digits}`;
  }
  return digits.length >= 10 ? `${digits}@s.whatsapp.net` : '';
};

// Resolves a relative backend upload path to a full image URL
const resolveMediaUrl = (url) => {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) return raw;
  const base = getApiBaseUrl().replace(/\/$/, '');
  return `${base}${raw.startsWith('/') ? raw : `/${raw}`}`;
};

// Renders WhatsApp-accurate delivery ticks (1 grey sent, 2 grey delivered, 2 blue read)
const MessageStatusTick = ({ status = 'sent' }) => {
  if (status === 'read') {
    return <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb] shrink-0" title="Seen" />;
  }
  if (status === 'delivered') {
    return <CheckCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" title="Delivered" />;
  }
  return (
    <Check
      className={`h-3.5 w-3.5 text-muted-foreground shrink-0 ${status === 'pending' ? 'opacity-50' : ''}`}
      title={status === 'pending' ? 'Sending' : 'Sent'}
    />
  );
};

// Renders a circular contact avatar with profile image fallback to initials
const ContactAvatar = ({ avatarUrl, name, phone, sizeClass = 'h-10 w-10' }) => (
  <div
    className={`${sizeClass} rounded-full shrink-0 overflow-hidden bg-[#00a884]/20 text-[#00a884] border border-[#00a884]/30 flex items-center justify-center font-semibold text-xs select-none`}
  >
    {avatarUrl ? (
      <img src={avatarUrl} alt={name || phone} className="h-full w-full object-cover" />
    ) : (
      <span>{getInitials(name, phone)}</span>
    )}
  </div>
);

// Renders the WhatsApp-style Inbox with live customer search, tags, and QR pairing
const WhatsappInbox = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = ['owner', 'admin'].includes(String(user?.role || '').toLowerCase());
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAccountId = searchParams.get('accountId') || 'default';
  const initialJid = searchParams.get('jid') || null;

  const [accounts, setAccounts] = useState([
    { accountId: 'default', name: 'Main Inbox', isDefault: true, status: 'disconnected', connectedPhone: null, unreadCount: 0 },
  ]);
  const [activeAccountId, setActiveAccountId] = useState(initialAccountId);
  const [addInboxOpen, setAddInboxOpen] = useState(false);
  const [newInboxName, setNewInboxName] = useState('');
  const [creatingInbox, setCreatingInbox] = useState(false);
  const [notifMuted, setNotifMuted] = useState(() => localStorage.getItem('wa_notif_muted') === 'true');

  const [waStatus, setWaStatus] = useState({
    status: 'disconnected',
    connectedPhone: null,
    qrDataUrl: null,
    lastError: null,
  });
  const [chats, setChats] = useState([]);
  const [availableTags, setAvailableTags] = useState(['New Customer', 'New Order', 'Paid', 'Follow Up']);
  const [selectedJid, setSelectedJid] = useState(initialJid);
  const [activeChatMeta, setActiveChatMeta] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [showQrPanel, setShowQrPanel] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [contactQuery, setContactQuery] = useState('');
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [customTag, setCustomTag] = useState('');
  const [customerContext, setCustomerContext] = useState(null);
  const [pendingImage, setPendingImage] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const fileInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Opens a chat thread and pushes its jid into URL history so mobile Back returns to the chat list
  const handleOpenChat = useCallback((jid) => {
    if (!jid) return;
    setSelectedJid(jid);
    setSearchParams({ accountId: activeAccountId, jid });
  }, [activeAccountId, setSearchParams]);

  // Closes the active chat thread and returns to the WhatsApp chat list
  const handleCloseChat = useCallback(() => {
    setSelectedJid(null);
    setSearchParams({ accountId: activeAccountId });
  }, [activeAccountId, setSearchParams]);

  // Fetches all configured WhatsApp inbox accounts with live status and unread counts
  const fetchAccounts = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/v2/whatsapp/accounts');
      const list = res.data?.data;
      if (Array.isArray(list) && list.length > 0) {
        setAccounts(list);
      }
    } catch {
      return;
    }
  }, []);

  // Fetches current WhatsApp connection status from the service backend
  const fetchStatus = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/v2/whatsapp/status', {
        params: { accountId: activeAccountId },
      });
      const data = res.data?.data;
      if (data) {
        setWaStatus(data);
        if (data.status === 'qr') setShowQrPanel(true);
        if (data.status === 'connected') setShowQrPanel(false);
      }
    } catch {
      toast.error('Failed to check WhatsApp status');
    }
  }, [activeAccountId]);

  // Fetches chat threads with optional search and tag/unread filters
  const fetchChats = useCallback(async (q = '', filter = 'all') => {
    try {
      const params = { accountId: activeAccountId };
      if (q) params.search = q;
      if (filter === 'unread') params.unreadOnly = 'true';
      else if (filter !== 'all') params.tag = filter;
      const res = await apiClient.get('/api/v2/whatsapp/chats', { params });
      setChats(res.data?.data?.chats || []);
      if (Array.isArray(res.data?.data?.availableTags)) {
        setAvailableTags(res.data.data.availableTags);
      }
    } catch {
      toast.error('Failed to load WhatsApp chats');
    } finally {
      setLoadingChats(false);
    }
  }, [activeAccountId]);

  // Fetches live customer and WhatsApp contact results for the New Chat drawer
  const fetchContacts = useCallback(async (q = '') => {
    setLoadingContacts(true);
    try {
      const res = await apiClient.get('/api/v2/whatsapp/contacts', {
        params: q ? { search: q } : {},
      });
      setContacts(res.data?.data?.contacts || []);
    } catch {
      toast.error('Failed to search contacts');
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  // Fetches message history for the selected WhatsApp chat
  const fetchMessages = useCallback(async (jid) => {
    if (!jid) return;
    setLoadingMessages(true);
    try {
      const res = await apiClient.get(`/api/v2/whatsapp/chats/${encodeURIComponent(jid)}/messages`, {
        params: { accountId: activeAccountId },
      });
      setMessages(res.data?.data?.messages || []);
      if (res.data?.data?.chat) {
        setActiveChatMeta(res.data.data.chat);
      }
      setCustomerContext(res.data?.data?.customerContext || null);
      setChats((prev) => prev.map((c) => (c.jid === jid ? { ...c, unreadCount: 0 } : c)));
      void fetchAccounts();
    } catch {
      toast.error('Failed to load messages');
    } finally {
      setLoadingMessages(false);
    }
  }, [activeAccountId, fetchAccounts]);

  useEffect(() => {
    void fetchAccounts();
  }, [fetchAccounts]);

  useEffect(() => {
    const paramAcc = searchParams.get('accountId');
    const paramJid = searchParams.get('jid');
    if (paramAcc && paramAcc !== activeAccountId) {
      setActiveAccountId(paramAcc);
    }
    if (paramJid !== selectedJid) {
      setSelectedJid(paramJid || null);
    }
  }, [searchParams]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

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
      void fetchChats(search, activeFilter);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, activeFilter, fetchChats]);

  useEffect(() => {
    if (!newChatOpen) return undefined;
    const timer = setTimeout(() => {
      void fetchContacts(contactQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [newChatOpen, contactQuery, fetchContacts]);

  const [pendingProduct, setPendingProduct] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [busyShareOrderId, setBusyShareOrderId] = useState(null);

  // Clears any staged image or PDF attachment and revokes its preview object URL
  const clearPendingImage = useCallback(() => {
    setPendingImage((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // Handles selecting an image or PDF file to attach to the next outgoing message
  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isImage && !isPdf) {
      toast.error('Please select an image or PDF file');
      return;
    }
    const maxBytes = isPdf ? 15 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(isPdf ? 'PDF must be under 15 MB' : 'Image must be under 10 MB');
      return;
    }
    setPendingProduct(null);
    setPendingImage((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return { file, previewUrl: isImage ? URL.createObjectURL(file) : '', isPdf };
    });
  };

  useEffect(() => {
    if (selectedJid) {
      setTagMenuOpen(false);
      setReplyTo(null);
      setCustomerContext(null);
      clearPendingImage();
      void fetchMessages(selectedJid);
    }
  }, [selectedJid, fetchMessages, clearPendingImage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const onFocusSync = () => {
      void fetchChats(search, activeFilter);
      if (selectedJid) void fetchMessages(selectedJid);
    };
    window.addEventListener('focus', onFocusSync);
    return () => window.removeEventListener('focus', onFocusSync);
  }, [search, activeFilter, selectedJid, fetchChats, fetchMessages]);

  useEffect(() => {
    // Handles incoming real-time WhatsApp status events
    const onStatus = (e) => {
      const data = e.detail;
      if (!data) return;
      const evtAcc = data.accountId || 'default';
      setAccounts((prev) =>
        prev.map((a) =>
          a.accountId === evtAcc
            ? { ...a, status: data.status, connectedPhone: data.connectedPhone || a.connectedPhone }
            : a
        )
      );
      if (evtAcc !== activeAccountId) return;
      setWaStatus(data);
      if (data.status === 'qr') setShowQrPanel(true);
      if (data.status === 'connected') {
        setShowQrPanel(false);
        toast.success(`WhatsApp connected (${data.connectedPhone || 'Linked'})`);
      }
    };

    // Handles incoming real-time WhatsApp message events
    const onMessage = (e) => {
      const { accountId: evtAcc = 'default', chat, message } = e.detail || {};
      if (!chat || !message) return;

      if (evtAcc !== activeAccountId) {
        if (message.direction === 'in') {
          setAccounts((prev) =>
            prev.map((a) =>
              a.accountId === evtAcc ? { ...a, unreadCount: Number(a.unreadCount || 0) + 1 } : a
            )
          );
        }
        return;
      }

      setChats((prev) => {
        const filtered = prev.filter((c) => c.jid !== chat.jid);
        const nextChat = selectedJid === chat.jid ? { ...chat, unreadCount: 0 } : chat;
        return [nextChat, ...filtered];
      });

      if (selectedJid === message.jid) {
        setActiveChatMeta((prev) => ({ ...(prev || {}), ...chat, unreadCount: 0 }));
        setMessages((prev) => {
          if (prev.some((m) => m.messageId === message.messageId)) return prev;
          return [...prev, message];
        });
      }
    };

    // Handles real-time tag or avatar updates for a chat
    const onChatUpdated = (e) => {
      const evtAcc = e.detail?.accountId || 'default';
      if (evtAcc !== activeAccountId) return;
      const updated = e.detail?.chat;
      if (!updated?.jid) return;
      setChats((prev) => prev.map((c) => (c.jid === updated.jid ? { ...c, ...updated } : c)));
      if (selectedJid === updated.jid) {
        setActiveChatMeta((prev) => ({ ...(prev || {}), ...updated }));
      }
    };

    // Handles real-time delivery and read receipt status updates for outgoing messages
    const onMessageStatus = (e) => {
      const { accountId: evtAcc = 'default', jid, messageId, status } = e.detail || {};
      if (evtAcc !== activeAccountId || !messageId || !status) return;
      if (selectedJid === jid) {
        setMessages((prev) =>
          prev.map((m) => (m.messageId === messageId ? { ...m, status } : m))
        );
      }
      if (jid) {
        setChats((prev) =>
          prev.map((c) => (c.jid === jid && c.lastDirection === 'out' ? { ...c, lastStatus: status } : c))
        );
      }
    };

    window.addEventListener('whatsapp:status', onStatus);
    window.addEventListener('whatsapp:message', onMessage);
    window.addEventListener('whatsapp:chat_updated', onChatUpdated);
    window.addEventListener('whatsapp:message_status', onMessageStatus);
    return () => {
      window.removeEventListener('whatsapp:status', onStatus);
      window.removeEventListener('whatsapp:message', onMessage);
      window.removeEventListener('whatsapp:chat_updated', onChatUpdated);
      window.removeEventListener('whatsapp:message_status', onMessageStatus);
    };
  }, [selectedJid, activeAccountId]);

  // Switches the active WhatsApp inbox tab and resets active chat selection
  const handleSelectAccount = (accountId) => {
    if (accountId === activeAccountId) return;
    setActiveAccountId(accountId);
    setSelectedJid(null);
    setActiveChatMeta(null);
    setMessages([]);
    setChats([]);
    setLoadingChats(true);
    setSearchParams({ accountId });
  };

  // Creates a new WhatsApp inbox account and switches to it for QR pairing
  const handleCreateAccount = async (e) => {
    e.preventDefault();
    const clean = newInboxName.trim();
    if (!clean || creatingInbox) return;
    setCreatingInbox(true);
    try {
      const res = await apiClient.post('/api/v2/whatsapp/accounts', { name: clean });
      const created = res.data?.data;
      if (created?.accountId) {
        setAccounts((prev) => [...prev, created]);
        queryClient.invalidateQueries({ queryKey: ['whatsapp-accounts'] });
        setNewInboxName('');
        setAddInboxOpen(false);
        handleSelectAccount(created.accountId);
        toast.success(`Inbox "${created.name}" created. Click Connect to scan QR.`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create inbox');
    } finally {
      setCreatingInbox(false);
    }
  };

  // Deletes a non-default WhatsApp inbox account
  const handleDeleteAccount = async (accountId) => {
    if (!accountId || accountId === 'default') return;
    try {
      await apiClient.delete(`/api/v2/whatsapp/accounts/${encodeURIComponent(accountId)}`);
      setAccounts((prev) => prev.filter((a) => a.accountId !== accountId));
      queryClient.invalidateQueries({ queryKey: ['whatsapp-accounts'] });
      if (activeAccountId === accountId) {
        handleSelectAccount('default');
      }
      toast.success('Inbox deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete inbox');
    }
  };

  // Toggles sound notifications for incoming WhatsApp messages
  const handleToggleNotifMute = () => {
    const next = !notifMuted;
    setNotifMuted(next);
    localStorage.setItem('wa_notif_muted', String(next));
    toast.info(next ? 'WhatsApp sound notifications muted' : 'WhatsApp sound notifications enabled');
  };

  // Starts WhatsApp session and reveals QR pairing panel
  const handleConnect = async (fresh = false) => {
    setConnecting(true);
    setShowQrPanel(true);
    try {
      const res = await apiClient.post('/api/v2/whatsapp/connect', {
        accountId: activeAccountId,
        ...(fresh ? { fresh: true } : {}),
      });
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
      const res = await apiClient.post('/api/v2/whatsapp/disconnect', { accountId: activeAccountId });
      if (res.data?.data) setWaStatus(res.data.data);
      setShowQrPanel(false);
      void fetchAccounts();
      toast.success('WhatsApp disconnected');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to disconnect');
    }
  };

  // Opens an existing or new contact chat from the live search drawer
  const handleSelectContact = (contact) => {
    if (!contact?.jid) return;
    setActiveChatMeta({
      jid: contact.jid,
      phone: contact.phone,
      pushName: contact.name,
      avatarUrl: contact.avatarUrl || '',
      tags: contact.tags || [],
    });
    handleOpenChat(contact.jid);
    setNewChatOpen(false);
    setContactQuery('');
  };

  // Toggles or adds a tag on the active chat thread
  const handleToggleTag = async (tagName) => {
    const clean = String(tagName || '').trim();
    if (!selectedJid || !clean) return;
    const currentTags = activeChat?.tags || [];
    const nextTags = currentTags.includes(clean)
      ? currentTags.filter((t) => t !== clean)
      : [...currentTags, clean];

    try {
      const res = await apiClient.patch(`/api/v2/whatsapp/chats/${encodeURIComponent(selectedJid)}/tags`, {
        accountId: activeAccountId,
        tags: nextTags,
      });
      const updated = res.data?.data?.chat;
      if (updated) {
        setActiveChatMeta((prev) => ({ ...(prev || {}), ...updated }));
        setChats((prev) => {
          const exists = prev.some((c) => c.jid === updated.jid);
          if (exists) return prev.map((c) => (c.jid === updated.jid ? { ...c, ...updated } : c));
          return [updated, ...prev];
        });
        if (!availableTags.includes(clean)) {
          setAvailableTags((prev) => [...prev, clean]);
        }
      }
    } catch {
      toast.error('Failed to update tag');
    }
  };

  // Wraps a captured PNG blob into a clean single-page PDF file for WhatsApp document delivery
  const imageBlobToPdfFile = async (pngBlob, fileName) => {
    const imgUrl = URL.createObjectURL(pngBlob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const binStr = atob(jpegDataUrl.split(',')[1]);
      const imgBytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i += 1) imgBytes[i] = binStr.charCodeAt(i);
      const pageW = 595.28;
      const pageH = Math.max(400, (canvas.height / canvas.width) * pageW);
      const encoder = new TextEncoder();
      const chunks = [];
      let offset = 0;
      const offsets = [];
      const pushStr = (s) => {
        const b = encoder.encode(s);
        chunks.push(b);
        offset += b.length;
      };
      const pushBytes = (b) => {
        chunks.push(b);
        offset += b.length;
      };
      pushStr('%PDF-1.4\n');
      offsets.push(offset);
      pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
      offsets.push(offset);
      pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
      offsets.push(offset);
      pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
      offsets.push(offset);
      pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
      pushBytes(imgBytes);
      pushStr('\nendstream\nendobj\n');
      const contentStream = `q\n${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
      offsets.push(offset);
      pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);
      const xrefOffset = offset;
      pushStr(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
      for (const off of offsets) {
        pushStr(`${String(off).padStart(10, '0')} 00000 n \n`);
      }
      pushStr(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
      return new File(chunks, fileName, { type: 'application/pdf' });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  };

  // Sends an order invoice PNG directly to the active WhatsApp chat
  const handleShareInvoiceImage = async (order) => {
    if (!selectedJid || !order) return;
    const orderId = order._id || order.id || order.orderNumber;
    setBusyShareOrderId(orderId);
    try {
      const apiBase = (getApiBaseUrl() || '').replace(/\/$/, '');
      const blob = await captureInvoiceImage(`${apiBase}/api/v1/orders/${orderId}/invoice`);
      const file = new File([blob], `Invoice_${order.orderNumber || 'order'}.png`, { type: 'image/png' });
      const formData = new FormData();
      formData.append('accountId', activeAccountId);
      formData.append('jidOrPhone', selectedJid);
      formData.append('image', file);
      formData.append('caption', `Invoice for order #${order.orderNumber || ''}`);
      await apiClient.post('/api/v2/whatsapp/send-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Invoice image sent for #${order.orderNumber || ''}`);
      setShareModalOpen(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to send invoice image');
    } finally {
      setBusyShareOrderId(null);
    }
  };

  // Sends an order invoice PDF document directly to the active WhatsApp chat
  const handleShareInvoicePdf = async (order) => {
    if (!selectedJid || !order) return;
    const orderId = order._id || order.id || order.orderNumber;
    setBusyShareOrderId(orderId);
    try {
      const apiBase = (getApiBaseUrl() || '').replace(/\/$/, '');
      const pngBlob = await captureInvoiceImage(`${apiBase}/api/v1/orders/${orderId}/invoice`);
      const pdfName = `Invoice_${order.orderNumber || 'order'}.pdf`;
      const pdfFile = await imageBlobToPdfFile(pngBlob, pdfName);
      const formData = new FormData();
      formData.append('accountId', activeAccountId);
      formData.append('jidOrPhone', selectedJid);
      formData.append('document', pdfFile);
      formData.append('fileName', pdfName);
      formData.append('caption', `Invoice PDF for order #${order.orderNumber || ''}`);
      await apiClient.post('/api/v2/whatsapp/send-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Invoice PDF sent for #${order.orderNumber || ''}`);
      setShareModalOpen(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to send invoice PDF');
    } finally {
      setBusyShareOrderId(null);
    }
  };

  // Stages a selected product into the horizontal preview card above the composer
  const handleSelectShareProduct = (product, collection) => {
    clearPendingImage();
    setPendingProduct({ product, collection });
  };

  // Sends a plain-text, image, PDF document, or product preview message to the active chat
  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!selectedJid || (!text && !pendingImage && !pendingProduct) || sending) return;

    setSending(true);
    try {
      if (pendingImage?.file) {
        const formData = new FormData();
        formData.append('jidOrPhone', selectedJid);
        if (pendingImage.isPdf) {
          formData.append('document', pendingImage.file);
          formData.append('fileName', pendingImage.file.name || 'document.pdf');
        } else {
          formData.append('image', pendingImage.file);
        }
        if (text) formData.append('caption', text);
        if (replyTo) {
          formData.append('quotedBody', replyTo.body || '');
          formData.append('quotedSender', replyTo.direction === 'out' ? 'You' : activeName);
        }
        const endpoint = pendingImage.isPdf ? '/api/v2/whatsapp/send-document' : '/api/v2/whatsapp/send-image';
        await apiClient.post(endpoint, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        clearPendingImage();
      } else if (pendingProduct?.product) {
        const { product } = pendingProduct;
        const hasOffer = product.offerPrice != null && Number(product.offerPrice) > 0 && Number(product.offerPrice) < Number(product.price);
        const priceLine = hasOffer
          ? `Price: ৳${Number(product.offerPrice).toLocaleString()} (Regular: ~৳${Number(product.price).toLocaleString()}~)`
          : `Price: ৳${Number(product.price || 0).toLocaleString()}`;
        const caption = [product.name, priceLine, text].filter(Boolean).join('\n');
        let sentWithImage = false;
        if (product.image) {
          try {
            const imgRes = await fetch(product.image);
            if (imgRes.ok) {
              const imgBlob = await imgRes.blob();
              const ext = (imgBlob.type || 'image/jpeg').split('/')[1] || 'jpg';
              const imgFile = new File([imgBlob], `product.${ext}`, { type: imgBlob.type || 'image/jpeg' });
              const formData = new FormData();
              formData.append('jidOrPhone', selectedJid);
              formData.append('image', imgFile);
              formData.append('caption', caption);
              await apiClient.post('/api/v2/whatsapp/send-image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
              });
              sentWithImage = true;
            }
          } catch (_) {
            sentWithImage = false;
          }
        }
        if (!sentWithImage) {
          await apiClient.post('/api/v2/whatsapp/send', {
            accountId: activeAccountId,
            jidOrPhone: selectedJid,
            text: caption,
          });
        }
        setPendingProduct(null);
      } else {
        await apiClient.post('/api/v2/whatsapp/send', {
          accountId: activeAccountId,
          jidOrPhone: selectedJid,
          text,
          ...(replyTo
            ? {
                quotedBody: replyTo.body,
                quotedSender: replyTo.direction === 'out' ? 'You' : activeName,
              }
            : {}),
        });
      }
      setDraft('');
      setReplyTo(null);
      requestAnimationFrame(() => messageInputRef.current?.focus());
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const selectedChat = chats.find((c) => c.jid === selectedJid);
  const activeChat = selectedChat || (activeChatMeta?.jid === selectedJid ? activeChatMeta : null);
  const activePhone = activeChat?.phone || String(selectedJid || '').split('@')[0];
  const activeName = activeChat?.pushName || (activePhone ? `+${activePhone}` : 'WhatsApp Chat');
  const directDialJid = toWhatsAppJid(contactQuery);

  return (
    <div className="flex flex-col h-[calc(100vh-4.5rem)] p-2 sm:p-4 gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 shadow-sm shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {accounts.map((acc) => {
            const isActive = acc.accountId === activeAccountId;
            const dotClass =
              acc.status === 'connected'
                ? 'bg-emerald-500'
                : acc.status === 'connecting' || acc.status === 'qr'
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-destructive';
            return (
              <div
                key={acc.accountId}
                className={`inline-flex items-center rounded-lg border text-xs transition-all ${
                  isActive
                    ? 'border-[#00a884]/60 bg-[#00a884]/12 text-foreground font-semibold'
                    : 'border-border/70 bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectAccount(acc.accountId)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer"
                >
                  <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} />
                  <span className="truncate max-w-[140px]">{acc.name}</span>
                  {acc.connectedPhone && (
                    <span className="hidden md:inline text-[10px] text-muted-foreground">+{acc.connectedPhone}</span>
                  )}
                  {Number(acc.unreadCount) > 0 && (
                    <Badge className="h-4 min-w-[16px] px-1 text-[10px] bg-[#00a884] text-white">
                      {acc.unreadCount}
                    </Badge>
                  )}
                </button>
                {isAdmin && !acc.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(acc.accountId)}
                    title="Delete inbox"
                    className="pr-2 pl-0.5 py-1.5 text-destructive hover:text-destructive/80 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

          {isAdmin && (addInboxOpen ? (
            <form onSubmit={handleCreateAccount} className="inline-flex items-center gap-1">
              <Input
                autoFocus
                value={newInboxName}
                onChange={(e) => setNewInboxName(e.target.value)}
                placeholder="Inbox name (e.g. Support)"
                className="h-7 w-40 text-xs"
              />
              <Button type="submit" size="sm" disabled={creatingInbox || !newInboxName.trim()} className="h-7 px-2 text-xs bg-[#00a884] hover:bg-[#008f72] text-white">
                {creatingInbox ? 'Adding...' : 'Add'}
              </Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => setAddInboxOpen(false)} className="h-7 w-7 text-destructive">
                <X className="h-3.5 w-3.5" />
              </Button>
            </form>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddInboxOpen(true)}
              className="h-7 px-2 text-xs gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Inbox</span>
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleToggleNotifMute}
            className="h-7 px-2 text-xs gap-1 cursor-pointer"
            title={notifMuted ? 'Unmute new message sound' : 'Mute new message sound'}
          >
            {notifMuted ? <BellOff className="h-3.5 w-3.5 text-destructive" /> : <Bell className="h-3.5 w-3.5 text-[#00a884]" />}
            <span className="hidden sm:inline">{notifMuted ? 'Muted' : 'Sound On'}</span>
          </Button>
          {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => Notification.requestPermission().catch(() => {})}
              className="h-7 px-2 text-xs cursor-pointer"
            >
              Enable Desktop Alerts
            </Button>
          )}
        </div>
      </div>

      {showQrPanel && waStatus.status !== 'connected' && (
        <div className="rounded-xl border bg-card p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-6 shrink-0">
          <div className="flex h-64 w-64 sm:h-72 sm:w-72 shrink-0 items-center justify-center rounded-xl border bg-white p-3 shadow-xs">
            {waStatus.qrDataUrl ? (
              <img
                src={waStatus.qrDataUrl}
                alt="WhatsApp Pairing QR"
                className="h-full w-full object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground text-xs text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#00a884]" />
                <span>Generating QR code...</span>
              </div>
            )}
          </div>
          <div className="space-y-3 text-sm flex-1">
            <div className="flex items-center gap-2">
              <WhatsAppGlyph className="h-5 w-5 text-[#00a884]" />
              <h3 className="font-semibold text-base">Link WhatsApp Business Account</h3>
            </div>
            <p className="text-muted-foreground text-xs sm:text-sm">
              Open WhatsApp on your phone → Linked Devices → Link a Device → Scan this QR code.
            </p>
            {waStatus.lastError && <p className="text-xs text-destructive">{waStatus.lastError}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={connecting}
                onClick={() => handleConnect(true)}
                className="gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${connecting ? 'animate-spin' : ''}`} />
                Fresh QR
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowQrPanel(false)}>
                Hide QR
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 rounded-xl border bg-card overflow-hidden shadow-sm">
        <div
          className={`md:col-span-4 lg:col-span-4 border-r flex-col min-h-0 min-w-0 ${
            selectedJid ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="px-3 py-2.5 border-b bg-muted/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {newChatOpen ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 shrink-0"
                  onClick={() => {
                    setNewChatOpen(false);
                    setContactQuery('');
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#00a884]/15 text-[#00a884] flex items-center justify-center shrink-0">
                  <WhatsAppGlyph className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="font-semibold text-sm leading-tight truncate">
                  {newChatOpen ? 'New Chat' : 'Chats'}
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  {waStatus.status === 'connected' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-500 font-medium">
                      <CheckCircle2 className="h-3 w-3" />
                      {waStatus.connectedPhone ? `+${waStatus.connectedPhone}` : 'Connected'}
                    </span>
                  ) : waStatus.status === 'connecting' || waStatus.status === 'qr' ? (
                    <span className="inline-flex items-center gap-1 text-amber-500">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {waStatus.status === 'qr' ? 'Scan QR' : 'Connecting...'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      Disconnected
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-[#00a884] hover:bg-[#00a884]/10"
                onClick={() => setNewChatOpen((prev) => !prev)}
                title="New Chat"
              >
                <Plus className="h-4 w-4" />
              </Button>
              {isAdmin && waStatus.status !== 'connected' && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleConnect(false)}
                  disabled={connecting}
                  className="h-8 px-2.5 text-xs bg-[#00a884] hover:bg-[#008f72] text-white gap-1"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>{connecting ? 'Starting...' : 'Connect'}</span>
                </Button>
              )}
              {isAdmin && waStatus.status === 'connected' && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={handleDisconnect}
                  className="h-8 w-8 text-destructive"
                  title="Disconnect WhatsApp"
                >
                  <Power className="h-4 w-4" />
                </Button>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => {
                  void fetchStatus();
                  void fetchChats(search, activeFilter);
                }}
                title="Refresh"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {newChatOpen ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-2.5 border-b">
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    autoFocus
                    value={contactQuery}
                    onChange={(e) => setContactQuery(e.target.value)}
                    placeholder="Search customer name or phone..."
                    className="pl-9 pr-8 text-sm focus-visible:ring-1 focus-visible:ring-[#00a884]"
                  />
                  {contactQuery && (
                    <button
                      type="button"
                      onClick={() => setContactQuery('')}
                      aria-label="Clear contact search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full flex items-center justify-center text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y">
                {directDialJid && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectContact({
                        jid: directDialJid,
                        phone: directDialJid.split('@')[0],
                        name: `+${directDialJid.split('@')[0]}`,
                        avatarUrl: '',
                        tags: [],
                      })
                    }
                    className="w-full text-left px-3 py-2.5 hover:bg-muted/50 flex items-center gap-3 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-full bg-[#00a884] text-white flex items-center justify-center shrink-0">
                      <UserPlus className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">Message +{directDialJid.split('@')[0]}</p>
                      <p className="text-xs text-muted-foreground">Start chat with new number</p>
                    </div>
                  </button>
                )}

                {loadingContacts ? (
                  <div className="p-4 text-xs text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching customers...
                  </div>
                ) : contacts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    No matching customers or contacts found.
                  </div>
                ) : (
                  contacts.map((contact) => (
                    <button
                      key={contact.jid}
                      type="button"
                      onClick={() => handleSelectContact(contact)}
                      className="w-full text-left px-3 py-2.5 hover:bg-muted/50 flex items-center gap-3 transition-colors"
                    >
                      <ContactAvatar
                        avatarUrl={contact.avatarUrl}
                        name={contact.name}
                        phone={contact.phone}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium truncate">{contact.name}</span>
                          {contact.isCustomer && (
                            <Badge variant="secondary" className="text-[10px] h-4 px-1.5 shrink-0">
                              {contact.totalOrders > 0 ? `${contact.totalOrders} orders` : 'Customer'}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">+{contact.phone}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="p-2.5 border-b space-y-2">
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search or start a new chat"
                    className="pl-9 pr-8 text-sm focus-visible:ring-1 focus-visible:ring-[#00a884]"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Clear chat search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full flex items-center justify-center text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  {['all', 'unread', ...availableTags].map((filterKey) => {
                    const active = activeFilter === filterKey;
                    const label =
                      filterKey === 'all' ? 'All' : filterKey === 'unread' ? 'Unread' : filterKey;
                    return (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setActiveFilter(filterKey)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors border ${
                          active
                            ? 'bg-[#00a884]/20 text-[#00a884] border-[#00a884]/40'
                            : 'bg-muted/40 text-muted-foreground border-transparent hover:bg-muted'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y">
                {loadingChats ? (
                  <div className="p-4 text-sm text-muted-foreground">Loading chats...</div>
                ) : chats.length === 0 ? (
                  <div className="p-6 text-center space-y-2 text-sm text-muted-foreground">
                    <p>No conversations found.</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5 text-xs"
                      onClick={() => setNewChatOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Find Customer & Message
                    </Button>
                  </div>
                ) : (
                  chats.map((chat) => {
                    const active = selectedJid === chat.jid;
                    const displayName = chat.pushName || `+${chat.phone}`;
                    return (
                      <button
                        key={chat.jid}
                        type="button"
                        onClick={() => handleOpenChat(chat.jid)}
                        className={`w-full text-left px-3 py-2.5 hover:bg-muted/50 transition-colors flex items-start gap-3 ${
                          active ? 'bg-muted' : ''
                        }`}
                      >
                        <ContactAvatar
                          avatarUrl={chat.avatarUrl}
                          name={chat.pushName}
                          phone={chat.phone}
                          sizeClass="h-11 w-11 mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm truncate">{displayName}</span>
                            <span className="text-[11px] text-muted-foreground shrink-0">
                              {formatTime(chat.lastMessageAt)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                              {chat.lastDirection === 'out' && (
                                <MessageStatusTick status={chat.lastStatus || 'sent'} />
                              )}
                              <span className="truncate">{chat.lastMessage}</span>
                            </p>
                            {chat.unreadCount > 0 && (
                              <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#00a884] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                                {chat.unreadCount}
                              </span>
                            )}
                          </div>
                          {(chat.isCustomer || (Array.isArray(chat.tags) && chat.tags.length > 0)) && (
                            <div className="flex items-center gap-1 flex-wrap mt-1.5">
                              {chat.isCustomer && (
                                <span className="text-[9px] uppercase tracking-wide font-semibold px-1.5 py-0.5 rounded border bg-emerald-500/15 text-emerald-500 border-emerald-500/30">
                                  Customer{chat.orderCount > 1 ? ` · ${chat.orderCount}` : ''}
                                </span>
                              )}
                              {(chat.tags || []).map((tagName) => (
                                <span
                                  key={tagName}
                                  className={`text-[9px] uppercase tracking-wide font-semibold px-1.5 py-0.5 rounded border ${
                                    TAG_STYLES[tagName] || 'bg-muted text-muted-foreground border-border'
                                  }`}
                                >
                                  {tagName}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        <div
          className={`md:col-span-8 lg:col-span-8 flex-col min-h-0 ${
            selectedJid ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!selectedJid ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted-foreground gap-3 bg-muted/10">
              <div className="h-14 w-14 rounded-full bg-[#00a884]/15 text-[#00a884] flex items-center justify-center">
                <WhatsAppGlyph className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <p className="font-medium text-foreground">Surokkha WhatsApp Inbox</p>
                <p className="text-xs max-w-sm">
                  Select a conversation on the left or click the + button to search your customers and start a new chat.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="px-3 sm:px-4 py-2.5 border-b bg-muted/20 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 md:hidden shrink-0"
                    onClick={handleCloseChat}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <ContactAvatar
                    avatarUrl={activeChat?.avatarUrl}
                    name={activeChat?.pushName}
                    phone={activePhone}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm truncate">{activeName}</p>
                      {Array.isArray(activeChat?.tags) &&
                        activeChat.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className={`hidden sm:inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                              TAG_STYLES[t] || 'bg-muted text-muted-foreground border-border'
                            }`}
                          >
                            {t}
                          </span>
                        ))}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">+{activePhone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant={tagMenuOpen ? 'secondary' : 'ghost'}
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => setTagMenuOpen((prev) => !prev)}
                    title="Manage Tags"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Tags</span>
                  </Button>
                  {activePhone && (
                    <Button
                      asChild
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-[#00a884] hover:bg-[#00a884]/10"
                      title={`Call +${activePhone}`}
                    >
                      <a href={`tel:+${activePhone}`}>
                        <Phone className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              {customerContext && (
                <div className="px-3 sm:px-4 py-1.5 border-b bg-muted/15 flex flex-wrap items-center gap-2 text-[11px]">
                  {customerContext.isCustomer ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-2 py-0.5 font-medium">
                        <ShoppingBag className="h-3 w-3" />
                        Customer ({customerContext.totalOrders} {customerContext.totalOrders === 1 ? 'order' : 'orders'})
                      </span>
                      {customerContext.sites?.map((site) => (
                        <span
                          key={site.clientDomain || site.siteKey}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2 py-0.5 font-medium"
                        >
                          <Globe className="h-3 w-3" />
                          {site.clientDomain || site.siteKey}
                        </span>
                      ))}
                      {customerContext.latestOrder && (
                        <span className="text-muted-foreground">
                          Latest: <span className="font-medium text-foreground">#{customerContext.latestOrder.orderNumber}</span> ({customerContext.latestOrder.status})
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground border px-2 py-0.5">
                      Not an existing customer
                    </span>
                  )}
                </div>
              )}

              {tagMenuOpen && (
                <div className="px-4 py-2.5 border-b bg-muted/30 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">Tags:</span>
                  {availableTags.map((tagName) => {
                    const hasTag = (activeChat?.tags || []).includes(tagName);
                    return (
                      <button
                        key={tagName}
                        type="button"
                        onClick={() => handleToggleTag(tagName)}
                        className={`px-2 py-0.5 rounded-full text-xs border transition-colors ${
                          hasTag
                            ? 'bg-[#00a884] text-white border-[#00a884]'
                            : 'bg-background text-muted-foreground border-border hover:border-[#00a884]'
                        }`}
                      >
                        {hasTag ? `✓ ${tagName}` : `+ ${tagName}`}
                      </button>
                    );
                  })}
                  <form
                    className="flex items-center gap-1 ml-auto"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!customTag.trim()) return;
                      void handleToggleTag(customTag);
                      setCustomTag('');
                    }}
                  >
                    <Input
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      placeholder="Custom tag..."
                      className="h-7 w-28 text-xs"
                    />
                    <Button type="submit" size="sm" variant="secondary" className="h-7 text-xs px-2">
                      Add
                    </Button>
                  </form>
                </div>
              )}

              <div
                className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-2.5 bg-muted/15"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(128, 128, 128, 0.12) 1px, transparent 0)',
                  backgroundSize: '20px 20px',
                }}
              >
                {loadingMessages ? (
                  <div className="text-sm text-muted-foreground">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-xs text-muted-foreground py-8">
                    No messages yet. Type below to start chatting.
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.messageType === 'call') {
                      return (
                        <div key={msg.messageId} className="flex justify-center">
                          <div className="inline-flex items-center gap-2 rounded-full bg-card border px-3 py-1 text-xs text-muted-foreground shadow-xs">
                            <PhoneIncoming className="h-3.5 w-3.5 text-[#00a884]" />
                            <span>{msg.body}</span>
                            <span className="text-[10px] opacity-75">{formatTime(msg.timestamp)}</span>
                          </div>
                        </div>
                      );
                    }

                    const isOut = msg.direction === 'out';
                    return (
                      <div
                        key={msg.messageId}
                        className={`group flex items-end gap-1.5 ${isOut ? 'justify-end' : 'justify-start'}`}
                      >
                        {isOut && (
                          <button
                            type="button"
                            onClick={() => setReplyTo(msg)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted text-muted-foreground transition-opacity"
                            title="Reply"
                          >
                            <Reply className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <div
                          className={`max-w-[80%] sm:max-w-[70%] rounded-xl px-3 py-2 text-sm shadow-xs ${
                            isOut
                              ? 'bg-[#d9fdd3] text-[#111b21] dark:bg-[#005c4b] dark:text-[#e9edef] rounded-tr-xs'
                              : 'bg-white text-[#111b21] dark:bg-[#202c33] dark:text-[#e9edef] border border-border/40 rounded-tl-xs'
                          }`}
                        >
                          {msg.quotedBody && (
                            <div className="mb-1.5 rounded bg-black/5 dark:bg-black/25 border-l-3 border-[#00a884] px-2 py-1 text-xs opacity-90">
                              <p className="font-semibold text-[11px] text-[#00a884]">
                                {msg.quotedSender || 'Quoted'}
                              </p>
                              <p className="truncate">{msg.quotedBody}</p>
                            </div>
                          )}
                          {msg.mediaUrl && (
                            <button
                              type="button"
                              onClick={() => setLightboxUrl(resolveMediaUrl(msg.mediaUrl))}
                              className="block mb-1.5 overflow-hidden rounded-lg border border-black/10 dark:border-white/10"
                            >
                              <img
                                src={resolveMediaUrl(msg.mediaUrl)}
                                alt={msg.body || 'WhatsApp image'}
                                loading="lazy"
                                className="max-h-64 max-w-full rounded-lg object-cover"
                              />
                            </button>
                          )}
                          {(!msg.mediaUrl || (msg.body && msg.body !== '[Image]')) && (
                            <p className="whitespace-pre-wrap wrap-break-word leading-relaxed">
                              {msg.mediaUrl && msg.body.startsWith('[Image] ')
                                ? msg.body.slice(8)
                                : msg.body}
                            </p>
                          )}
                          <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70">
                            <span>{formatTime(msg.timestamp)}</span>
                            {isOut && <MessageStatusTick status={msg.status || 'sent'} />}
                          </div>
                        </div>
                        {!isOut && (
                          <button
                            type="button"
                            onClick={() => setReplyTo(msg)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted text-muted-foreground transition-opacity"
                            title="Reply"
                          >
                            <Reply className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {replyTo && (
                <div className="px-4 py-2 border-t bg-muted/40 flex items-center justify-between gap-2">
                  <div className="border-l-3 border-[#00a884] pl-2.5 min-w-0">
                    <p className="text-[11px] font-semibold text-[#00a884]">
                      Replying to {replyTo.direction === 'out' ? 'You' : activeName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{replyTo.body}</p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0"
                    onClick={() => setReplyTo(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}

              {pendingProduct?.product && (
                <div className="px-4 py-2 border-t bg-muted/40">
                  <WhatsAppProductPreviewCard
                    product={pendingProduct.product}
                    collection={pendingProduct.collection}
                    onRemove={() => setPendingProduct(null)}
                  />
                </div>
              )}

              {pendingImage && (
                <div className="px-4 py-2 border-t bg-muted/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {pendingImage.isPdf ? (
                      <div className="h-12 w-12 rounded-md border bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                        <FileText className="h-6 w-6" />
                      </div>
                    ) : (
                      <img
                        src={pendingImage.previewUrl}
                        alt="Attachment preview"
                        className="h-12 w-12 rounded-md object-cover border shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{pendingImage.file.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {pendingImage.isPdf ? 'PDF document · Add an optional caption and send' : 'Add an optional caption below and send'}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={clearPendingImage}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}

              <form onSubmit={handleSend} className="p-2.5 sm:p-3 border-t bg-muted/20 flex gap-1.5 sm:gap-2 items-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  className="hidden"
                  onChange={handleImagePick}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={sending || waStatus.status !== 'connected'}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 w-10 rounded-full text-muted-foreground hover:text-[#00a884] shrink-0"
                  title="Upload Image or PDF"
                >
                  <Paperclip className="h-5 w-5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={sending || waStatus.status !== 'connected'}
                  onClick={() => setShareModalOpen(true)}
                  className="h-10 w-10 rounded-full text-muted-foreground hover:text-[#00a884] shrink-0"
                  title="Share Order Invoice or Product"
                >
                  <Share2 className="h-5 w-5" />
                </Button>
                <Input
                  ref={messageInputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    waStatus.status === 'connected'
                      ? pendingImage || pendingProduct
                        ? 'Add a caption (optional)...'
                        : 'Type a message...'
                      : 'Connect WhatsApp QR to send messages'
                  }
                  disabled={sending || waStatus.status !== 'connected'}
                  className="h-10 rounded-full bg-background px-4"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={sending || (!draft.trim() && !pendingImage && !pendingProduct) || waStatus.status !== 'connected'}
                  className="h-10 w-10 rounded-full bg-[#00a884] hover:bg-[#008f72] text-white shrink-0"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
              <WhatsAppShareModal
                open={shareModalOpen}
                onOpenChange={setShareModalOpen}
                activeChat={activeChat}
                onShareInvoiceImage={handleShareInvoiceImage}
                onShareInvoicePdf={handleShareInvoicePdf}
                onSelectProduct={handleSelectShareProduct}
                busyOrderId={busyShareOrderId}
              />
            </>
          )}
        </div>
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl('')}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl('')}
            className="absolute top-4 right-4 h-9 w-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
            aria-label="Close image preview"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full size preview"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default WhatsappInbox;
