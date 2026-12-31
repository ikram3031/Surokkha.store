import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, getWebSocketUrl } from '@/lib/api-client';
import { isSandboxMode } from '@/lib/sandbox';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Bell, BellOff, BellRing, ShoppingBag, ShoppingCart, Mail, CheckCheck, Clock, ArrowRight, DatabaseBackup, LifeBuoy, Rocket, UserPlus, Smartphone, Loader2, Send } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useWebPush } from '@/hooks/use-web-push';

// Plays a short gentle chime via Web Audio API when a new WhatsApp message arrives
const playWhatsAppChime = () => {
  try {
    if (localStorage.getItem('wa_notif_muted') === 'true') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
    setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    return;
  }
};

// Renders the real-time notification bell and dropdown list
export const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const {
    isSupported,
    isIosNonStandalone,
    permission,
    configured,
    isSubscribed,
    isLoading: isPushLoading,
    isBusy: isPushBusy,
    error: pushError,
    subscribe,
    unsubscribe,
    sendTest,
  } = useWebPush();

  // Enables mobile push alerts on this device from the bell menu
  const handleEnablePush = async (e) => {
    e?.stopPropagation();
    const ok = await subscribe();
    if (ok) toast.success('Mobile push alerts enabled on this device');
  };

  // Disables mobile push alerts on this device from the bell menu
  const handleDisablePush = async (e) => {
    e?.stopPropagation();
    const ok = await unsubscribe();
    if (ok) toast.success('Push alerts disabled on this device');
  };

  // Sends a test push notification from the bell menu
  const handleTestPush = async (e) => {
    e?.stopPropagation();
    const ok = await sendTest();
    if (ok) toast.success('Test push notification sent');
  };

  // Resolves short status text for mobile push alerts inside the bell menu
  const getPushStatusLabel = () => {
    if (isPushLoading) return 'Checking status...';
    if (isIosNonStandalone) return 'Add to Home Screen on iOS to enable';
    if (!isSupported) return 'Not supported in this browser';
    if (!configured) return 'Server VAPID not configured';
    if (permission === 'denied') return 'Blocked in browser settings';
    if (isSubscribed) return 'Active on this device';
    return 'Not enabled';
  };

  const canSubscribePush = !isPushLoading && isSupported && !isIosNonStandalone && configured && permission !== 'denied';

  // Real-time WebSocket connection for live notification alerts
  useEffect(() => {
    if (!user || isSandboxMode()) return;
    let ws = null;
    let reconnectTimeout = null;

    // Connects to server websocket for real-time notifications
    const connectWs = () => {
      try {
        const activeToken = localStorage.getItem('accessToken');
        if (!activeToken) return;
        const wsUrl = `${getWebSocketUrl()}?token=${encodeURIComponent(activeToken)}`;
        ws = new WebSocket(wsUrl);

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.event === 'NEW_NOTIFICATION') {
              queryClient.invalidateQueries({ queryKey: ['notification-logs'] });
              queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
              queryClient.invalidateQueries({ queryKey: ['orders'] });
              if (msg.data?.log?.type === 'newMember') {
                queryClient.invalidateQueries({ queryKey: ['members'] });
                queryClient.invalidateQueries({ queryKey: ['registered-members'] });
              } else if (msg.data?.log?.type === 'abandonedCheckout') {
                queryClient.invalidateQueries({ queryKey: ['checkout-leads'] });
              }
              toast.info(msg.data?.log?.description || 'New order placed!');
            } else if (msg.event === 'SUPPORT_TICKET_UPDATED') {
              // Plexivia changed a ticket: the Support Desk page refreshes itself
              window.dispatchEvent(new CustomEvent('support:updated', { detail: msg.data }));
            } else if (msg.event === 'WHATSAPP_MESSAGE') {
              window.dispatchEvent(new CustomEvent('whatsapp:message', { detail: msg.data }));
              if (msg.data?.message?.direction === 'in') {
                const accId = msg.data?.accountId || 'default';
                const accName = msg.data?.accountName || 'WhatsApp';
                const senderLabel =
                  msg.data?.chat?.pushName ||
                  msg.data?.message?.senderName ||
                  (msg.data?.chat?.phone ? `+${msg.data.chat.phone}` : 'New message');
                const preview = String(msg.data?.message?.body || '').slice(0, 80);
                const jid = msg.data?.message?.jid || msg.data?.chat?.jid || '';
                const targetUrl = `/dashboard/tools/whatsapp?accountId=${encodeURIComponent(accId)}${jid ? `&jid=${encodeURIComponent(jid)}` : ''}`;
                playWhatsAppChime();
                toast.info(`${senderLabel} (${accName})`, {
                  description: preview,
                  action: {
                    label: 'Open',
                    onClick: () => navigate(targetUrl),
                  },
                });
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
                  const n = new Notification(`${senderLabel} · ${accName}`, {
                    body: preview,
                    tag: `wa-${accId}-${jid}`,
                  });
                  n.onclick = () => {
                    window.focus();
                    navigate(targetUrl);
                    n.close();
                  };
                }
              }
            } else if (msg.event === 'WHATSAPP_MESSAGE_STATUS') {
              window.dispatchEvent(new CustomEvent('whatsapp:message_status', { detail: msg.data }));
            } else if (msg.event === 'WHATSAPP_STATUS') {
              window.dispatchEvent(new CustomEvent('whatsapp:status', { detail: msg.data }));
            } else if (msg.event === 'WHATSAPP_CHAT_UPDATED') {
              window.dispatchEvent(new CustomEvent('whatsapp:chat_updated', { detail: msg.data }));
            } else if (msg.event === 'NOTIFICATION_READ_UPDATE') {
              queryClient.invalidateQueries({ queryKey: ['notification-logs'] });
            } else if (msg.event === 'WEBMAIL_UNREAD_UPDATE') {
              // Feeds the sidebar Webmail badge; webmail has no bell notification
              queryClient.setQueryData(['webmail-unread'], { unreadCount: Number(msg.data?.unreadCount) || 0 });
            }
          } catch (_) {}
        };

        ws.onclose = () => {
          const freshToken = localStorage.getItem('accessToken');
          if (freshToken) {
            reconnectTimeout = setTimeout(connectWs, 15000);
          }
        };

        ws.onerror = () => {
          if (ws) ws.close();
        };
      } catch (_) {}
    };

    connectWs();

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
    };
  }, [user, queryClient]);

  // Poll notification logs with fallback
  const { data: notificationData } = useQuery({
    queryKey: ['notification-logs'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/logs/notifications');
      return res.data;
    },
    enabled: Boolean(user),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });

  const logs = notificationData?.data || [];
  const unreadCount = notificationData?.unreadCount || 0;

  // Marks all unread notifications as read
  const handleMarkAllRead = async (e) => {
    e?.stopPropagation();
    setIsMarkingRead(true);
    try {
      await apiClient.put('/api/v1/logs/mark-read', {});
      queryClient.invalidateQueries({ queryKey: ['notification-logs'] });
      queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to mark notifications as read.');
    } finally {
      setIsMarkingRead(false);
    }
  };

  // Handles clicking a notification item and redirects to the appropriate dashboard view
  const handleNotificationClick = async (log) => {
    if (!log.readStatus) {
      try {
        await apiClient.put('/api/v1/logs/mark-read', { ids: [log.id || log._id] });
        queryClient.invalidateQueries({ queryKey: ['notification-logs'] });
        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
      } catch {
        // silent
      }
    }
    setIsOpen(false);
    if (log.type === 'contactMessage' || log.type === 'webmailMessage' || log.type === 'deploy' || log.type === 'error') {
      navigate('/dashboard/tools/messages');
    } else if (log.type === 'backup') {
      navigate('/settings/r2-storage');
    } else if (log.type === 'supportTicket') {
      navigate('/dashboard/tools/support');
    } else if (log.type === 'newMember') {
      navigate('/dashboard/registered-members');
    } else if (log.type === 'abandonedCheckout') {
      navigate('/dashboard/orders/abandoned');
    } else if (/lead order/i.test(log.description || '')) {
      navigate('/dashboard/orders/leads');
    } else {
      navigate('/dashboard/orders');
    }
  };

  // Calculates and formats relative time string
  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="default"
            size="icon"
            className="relative h-8 w-8 cursor-pointer transition-colors"
            title="Notifications"
          >
            {isSubscribed ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground shadow-xs animate-in zoom-in">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
            <span className="sr-only">Notifications</span>
          </Button>
        }
      />

      <DropdownMenuContent align="end" className="w-80 md:w-96 p-0 shadow-lg border border-border">
        <div className="border-b bg-muted/30 px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Smartphone className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground leading-tight">Mobile Push Alerts</p>
                <p className="truncate text-[11px] text-muted-foreground">{getPushStatusLabel()}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {isSubscribed ? (
                <>
                  <Button type="button" variant="secondary" size="xs" disabled={isPushBusy} onClick={handleTestPush} className="cursor-pointer gap-1">
                    {isPushBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                    Test
                  </Button>
                  <Button type="button" variant="destructive" size="xs" disabled={isPushBusy} onClick={handleDisablePush} className="cursor-pointer gap-1">
                    <BellOff className="h-3 w-3" />
                    Disable
                  </Button>
                </>
              ) : (
                <Button type="button" variant="default" size="xs" disabled={!canSubscribePush || isPushBusy} onClick={handleEnablePush} className="cursor-pointer gap-1">
                  {isPushBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <BellRing className="h-3 w-3" />}
                  Enable
                </Button>
              )}
            </div>
          </div>
          {pushError && (
            <div className="rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-[11px] text-destructive">
              {pushError}
            </div>
          )}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b bg-muted/20">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h4 className="text-xs font-bold text-foreground">Notifications</h4>
            {unreadCount > 0 && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                {unreadCount} new
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isMarkingRead}
              className="text-[11px] font-medium text-primary hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all as read
            </button>
          )}
        </div>

        {/* Notification Items List */}
        <div className="max-h-[320px] overflow-y-auto divide-y divide-border/40 py-1">
          {logs.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground space-y-1">
              <Bell className="h-6 w-6 mx-auto text-muted-foreground/40 mb-1.5" />
              <p className="font-semibold text-foreground">No new notifications</p>
              <p className="text-[11px]">When customers place orders, send messages, or a backup finishes, they will appear here.</p>
            </div>
          ) : (
            logs.map((log) => {
              const isUnread = !log.readStatus;
              const isMail = log.type === 'contactMessage' || log.type === 'webmailMessage';
              const isBackup = log.type === 'backup';
              const isSupport = log.type === 'supportTicket';
              const isDeploy = log.type === 'deploy';
              const isNewMember = log.type === 'newMember';
              const isAbandoned = log.type === 'abandonedCheckout';
              const backupFailed = isBackup && /FAILED/.test(log.description || '');

              return (
                <DropdownMenuItem
                  key={log.id || log._id}
                  onClick={() => handleNotificationClick(log)}
                  className={`p-3 flex items-start gap-3 cursor-pointer transition-colors focus:bg-muted/50 ${
                    isUnread ? 'bg-primary/[0.04]' : 'opacity-80'
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      isUnread
                        ? isBackup
                          ? backupFailed
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : isMail
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : isSupport
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                            : isDeploy
                            ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                            : isNewMember
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : isAbandoned
                            ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                            : 'bg-primary/15 text-primary'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {isBackup ? (
                      <DatabaseBackup className="h-4 w-4" />
                    ) : isMail ? (
                      <Mail className="h-4 w-4" />
                    ) : isSupport ? (
                      <LifeBuoy className="h-4 w-4" />
                    ) : isDeploy ? (
                      <Rocket className="h-4 w-4" />
                    ) : isNewMember ? (
                      <UserPlus className="h-4 w-4" />
                    ) : isAbandoned ? (
                      <ShoppingCart className="h-4 w-4" />
                    ) : (
                      <ShoppingBag className="h-4 w-4" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1 overflow-hidden">
                    <p
                      className={`text-xs leading-snug truncate ${
                        isUnread ? 'font-semibold text-foreground' : 'text-foreground/80'
                      }`}
                    >
                      {log.description}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {formatTimeAgo(log.createdAt)}
                      </span>
                      {isUnread && (
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </div>
                  </div>
                </DropdownMenuItem>
              );
            })
          )}
        </div>

        <DropdownMenuSeparator className="m-0" />

        {/* Footer */}
        <div className="p-2 bg-muted/10 text-center">
          <Link
            to="/dashboard/activity-logs"
            onClick={() => setIsOpen(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline p-1"
          >
            View all activity logs
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

