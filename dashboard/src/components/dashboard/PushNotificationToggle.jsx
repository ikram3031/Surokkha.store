import React, { useState } from 'react';
import { Bell, BellOff, BellRing, Loader2, Send, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useWebPush } from '@/hooks/use-web-push';

// Renders a compact header popover toggle for managing PWA Web Push alerts on the current device
export const PushNotificationToggle = () => {
  const [open, setOpen] = useState(false);
  const {
    isSupported,
    isIosNonStandalone,
    permission,
    configured,
    isSubscribed,
    isLoading,
    isBusy,
    error,
    subscribe,
    unsubscribe,
    sendTest,
  } = useWebPush();

  // Handles enabling mobile push alerts and shows feedback toast
  const handleSubscribe = async () => {
    const ok = await subscribe();
    if (ok) {
      toast.success('Mobile push alerts enabled on this device');
    }
  };

  // Handles disabling mobile push alerts on this device
  const handleUnsubscribe = async () => {
    const ok = await unsubscribe();
    if (ok) {
      toast.success('Push alerts disabled on this device');
    }
  };

  // Triggers a test push notification to verify delivery
  const handleSendTest = async () => {
    const ok = await sendTest();
    if (ok) {
      toast.success('Test push notification sent');
    }
  };

  // Resolves human-readable status copy for the popover header
  const getStatusLabel = () => {
    if (isLoading) return 'Checking status...';
    if (isIosNonStandalone) return 'Add to Home Screen on iOS Safari to enable alerts';
    if (!isSupported) return 'Not supported in this browser';
    if (!configured) return 'Server VAPID not configured';
    if (permission === 'denied') return 'Blocked in browser settings';
    if (isSubscribed) return 'Active on this device';
    return 'Not enabled';
  };

  const canSubscribe = !isLoading && isSupported && !isIosNonStandalone && configured && permission !== 'denied';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative h-8.5 w-8.5 rounded-lg border border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent cursor-pointer shrink-0"
            title="Mobile Push Alerts"
            aria-label="Mobile Push Alerts"
          />
        }
      >
        {isSubscribed ? <BellRing className="h-4 w-4 text-emerald-500" /> : <Bell className="h-4 w-4" />}
        {isSubscribed && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-3.5 space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Smartphone className="h-4 w-4 text-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight">Mobile Push Alerts</p>
            <p className="mt-1 text-xs text-muted-foreground leading-snug">{getStatusLabel()}</p>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {isSubscribed ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={handleSendTest}
                className="w-full justify-center gap-1.5 cursor-pointer"
              >
                {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Send Test Push
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isBusy}
                onClick={handleUnsubscribe}
                className="w-full justify-center gap-1.5 cursor-pointer"
              >
                {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellOff className="h-3.5 w-3.5" />}
                Disable on This Device
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={isBusy || !canSubscribe}
              onClick={handleSubscribe}
              className="w-full justify-center gap-1.5 cursor-pointer"
            >
              {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bell className="h-3.5 w-3.5" />}
              Enable Mobile Alerts
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
