import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Copy, Eye, EyeOff, KeyRound, Loader2, RefreshCw, Save, Send, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { MobileActionBar } from '@/components/common/MobileActionBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useWebPush } from '@/hooks/use-web-push';

// Renders the DB-backed Web Push & VAPID settings page under Admin Settings
const WebPushSettingsPage = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ subject: 'mailto:admin@surokkha.shop', publicKey: '', privateKey: '' });
  const [showPrivate, setShowPrivate] = useState(false);

  const {
    isSupported,
    isIosNonStandalone,
    permission,
    configured: clientConfigured,
    isSubscribed,
    isBusy: isPushBusy,
    error: pushError,
    subscribe,
    unsubscribe,
    sendTest,
  } = useWebPush();

  const settingsQuery = useQuery({
    queryKey: ['web-push-settings'],
    queryFn: async () => (await apiClient.get('/api/v1/push/settings')).data?.data,
  });

  useEffect(() => {
    const data = settingsQuery.data;
    if (!data) return;
    setForm((prev) => ({
      ...prev,
      subject: data.subject || 'mailto:admin@surokkha.shop',
      publicKey: data.publicKey || '',
      privateKey: '',
    }));
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.put('/api/v1/push/settings', {
          subject: form.subject.trim(),
          publicKey: form.publicKey.trim(),
          ...(form.privateKey.trim() ? { privateKey: form.privateKey.trim() } : {}),
        })
      ).data?.data,
    onSuccess: () => {
      toast.success('Web Push settings saved to database.');
      setForm((prev) => ({ ...prev, privateKey: '' }));
      queryClient.invalidateQueries({ queryKey: ['web-push-settings'] });
      queryClient.invalidateQueries({ queryKey: ['vapid-public-key'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save Web Push settings.'),
  });

  const regenerateMutation = useMutation({
    mutationFn: async () => (await apiClient.post('/api/v1/push/settings/regenerate')).data?.data,
    onSuccess: () => {
      toast.success('New VAPID keys generated and saved to database.');
      queryClient.invalidateQueries({ queryKey: ['web-push-settings'] });
      queryClient.invalidateQueries({ queryKey: ['vapid-public-key'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to regenerate VAPID keys.'),
  });

  // Copies the VAPID public key to the clipboard
  const handleCopyPublicKey = async () => {
    if (!form.publicKey) return;
    try {
      await navigator.clipboard.writeText(form.publicKey);
      toast.success('VAPID public key copied.');
    } catch {
      toast.error('Could not copy public key.');
    }
  };

  // Enables mobile push alerts on the current device
  const handleEnableDevice = async () => {
    const ok = await subscribe();
    if (ok) toast.success('Mobile push alerts enabled on this device.');
  };

  // Disables mobile push alerts on the current device
  const handleDisableDevice = async () => {
    const ok = await unsubscribe();
    if (ok) toast.success('Push alerts disabled on this device.');
  };

  // Sends a test push notification to subscribed devices
  const handleSendTest = async () => {
    const ok = await sendTest();
    if (ok) toast.success('Test push notification sent.');
  };

  const serverConfigured = Boolean(settingsQuery.data?.configured);

  return (
    <div className="space-y-5 pb-24 md:pb-6">
      <PageHeader
        back={false}
        title="Web Push (VAPID)"
        badge={
          <Badge variant="outline" className={serverConfigured ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/40 bg-rose-500/10 text-rose-400'}>
            {serverConfigured ? 'Configured in DB' : 'Not configured'}
          </Badge>
        }
        description="Manage Web Push VAPID keys in MongoDB without any .env configuration."
        actions={
          <div className="hidden md:flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={regenerateMutation.isPending || settingsQuery.isLoading}
              onClick={() => regenerateMutation.mutate()}
            >
              {regenerateMutation.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
              Regenerate Keys
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={saveMutation.isPending || !form.publicKey.trim()}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
              Save Settings
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <KeyRound className="h-4 w-4 text-primary" />
              Database VAPID Configuration
            </CardTitle>
            <CardDescription className="text-xs">
              Keys are stored in StoreSettingsModel (web-push-vapid) and auto-generated on first load if empty.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium">VAPID Subject (mailto: or https://)</label>
              <Input
                value={form.subject}
                onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="mailto:admin@surokkha.shop"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">VAPID Public Key</label>
              <div className="flex gap-2">
                <Input
                  value={form.publicKey}
                  onChange={(e) => setForm((prev) => ({ ...prev, publicKey: e.target.value }))}
                  placeholder="Auto-generated VAPID public key"
                  className="font-mono text-xs"
                />
                <Button type="button" variant="secondary" size="lg" onClick={handleCopyPublicKey} disabled={!form.publicKey}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                VAPID Private Key {settingsQuery.data?.hasPrivateKey ? '(Saved in DB — leave blank to keep current)' : ''}
              </label>
              <div className="flex gap-2">
                <Input
                  type={showPrivate ? 'text' : 'password'}
                  value={form.privateKey}
                  onChange={(e) => setForm((prev) => ({ ...prev, privateKey: e.target.value }))}
                  placeholder={settingsQuery.data?.hasPrivateKey ? '••••••••••••••••••••••••••••••••' : 'Paste VAPID private key'}
                  className="font-mono text-xs"
                />
                <Button type="button" variant="outline" size="lg" onClick={() => setShowPrivate((prev) => !prev)}>
                  {showPrivate ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Smartphone className="h-4 w-4 text-primary" />
              This Device Push Status
            </CardTitle>
            <CardDescription className="text-xs">
              Enable or test browser push alerts on your current device.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3 text-xs space-y-1">
              <p><span className="text-muted-foreground">Browser support:</span> {isSupported ? 'Supported' : 'Not supported'}</p>
              <p><span className="text-muted-foreground">Permission:</span> {permission}</p>
              <p><span className="text-muted-foreground">Server VAPID:</span> {clientConfigured ? 'Ready' : 'Pending deploy/refresh'}</p>
              <p><span className="text-muted-foreground">Subscription:</span> {isSubscribed ? 'Active' : 'Not enabled'}</p>
            </div>

            {pushError && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-2 text-xs text-destructive">
                {pushError}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {isSubscribed ? (
                <>
                  <Button type="button" variant="secondary" size="sm" disabled={isPushBusy} onClick={handleSendTest} className="w-full justify-center gap-1.5">
                    {isPushBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send Test Push
                  </Button>
                  <Button type="button" variant="destructive" size="sm" disabled={isPushBusy} onClick={handleDisableDevice} className="w-full justify-center gap-1.5">
                    Disable on This Device
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={!isSupported || isIosNonStandalone || !clientConfigured || permission === 'denied' || isPushBusy}
                  onClick={handleEnableDevice}
                  className="w-full justify-center gap-1.5"
                >
                  {isPushBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellRing className="h-3.5 w-3.5" />}
                  Enable on This Device
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <MobileActionBar>
        <Button
          type="button"
          variant="secondary"
          disabled={regenerateMutation.isPending || settingsQuery.isLoading}
          onClick={() => regenerateMutation.mutate()}
          className="flex-1 text-xs"
        >
          {regenerateMutation.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
          Regenerate
        </Button>
        <Button
          type="button"
          disabled={saveMutation.isPending || !form.publicKey.trim()}
          onClick={() => saveMutation.mutate()}
          className="flex-[1.5] text-xs"
        >
          {saveMutation.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
          Save Settings
        </Button>
      </MobileActionBar>
    </div>
  );
};

export default WebPushSettingsPage;
