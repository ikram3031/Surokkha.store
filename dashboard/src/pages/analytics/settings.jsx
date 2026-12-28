import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, ShieldBan, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';

// Normalizes an IP string for deduplication in the analytics settings form
const normalizeIpInput = (raw) => String(raw || '').split(',')[0].trim().replace(/^::ffff:/i, '').toLowerCase();

// Analytics settings page for managing excluded IPs that never send Meta events
const AnalyticsSettingsPage = () => {
  const queryClient = useQueryClient();
  const [entries, setEntries] = useState([]);
  const [ipInput, setIpInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [dirty, setDirty] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['analytics-capi-settings'],
    queryFn: async () => (await apiClient.get('/api/v1/capi-events/settings')).data?.data,
  });

  useEffect(() => {
    if (!dirty && settingsQuery.data?.excludedIps) {
      setEntries(settingsQuery.data.excludedIps);
    }
  }, [settingsQuery.data, dirty]);

  const saveMutation = useMutation({
    mutationFn: async (nextEntries) =>
      (await apiClient.patch('/api/v1/capi-events/settings', { excludedIps: nextEntries })).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(['analytics-capi-settings'], next);
      setEntries(Array.isArray(next?.excludedIps) ? next.excludedIps : []);
      setDirty(false);
      toast.success('Excluded IP list saved.');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to save settings.');
    },
  });

  // Adds one or more comma/newline-separated IPs to the local excluded list
  const handleAddIp = (event) => {
    event.preventDefault();
    const tokens = String(ipInput || '')
      .split(/[\s,;]+/)
      .map(normalizeIpInput)
      .filter(Boolean);
    if (tokens.length === 0) return;

    const existing = new Set(entries.map((e) => normalizeIpInput(e.ip)));
    const added = [];
    tokens.forEach((ip) => {
      if (existing.has(ip)) return;
      existing.add(ip);
      added.push({
        ip,
        note: String(noteInput || '').trim(),
        addedAt: new Date().toISOString(),
      });
    });

    if (added.length === 0) {
      toast.error('This IP is already in the excluded list.');
      return;
    }

    setEntries((prev) => [...prev, ...added]);
    setIpInput('');
    setNoteInput('');
    setDirty(true);
  };

  // Adds the admin caller's current IP address with one click
  const handleAddCallerIp = () => {
    const callerIp = normalizeIpInput(settingsQuery.data?.callerIp);
    if (!callerIp) return;
    if (entries.some((e) => normalizeIpInput(e.ip) === callerIp)) {
      toast.error('Your current IP is already excluded.');
      return;
    }
    setEntries((prev) => [
      ...prev,
      { ip: callerIp, note: 'My Current IP', addedAt: new Date().toISOString() },
    ]);
    setDirty(true);
  };

  // Removes an IP entry from the local excluded list
  const handleRemoveIp = (targetIp) => {
    setEntries((prev) => prev.filter((e) => e.ip !== targetIp));
    setDirty(true);
  };

  const callerIp = settingsQuery.data?.callerIp || '';

  return (
    <div className="space-y-6">
      <PageHeader
        back={false}
        title="Analytics Settings"
        description="Block Meta Pixel & CAPI events from internal, office, or testing IP addresses."
      />

      <Card className="border-primary/20 bg-card">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldBan className="h-4 w-4 text-rose-400" />
                Excluded IPs (No Meta Events)
              </CardTitle>
              <CardDescription>
                Any request or order originating from these IPs will skip both Server CAPI and Browser Meta Pixel events.
              </CardDescription>
            </div>

            {callerIp && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs">
                  Your IP: {callerIp}
                </Badge>
                <Button type="button" size="sm" variant="outline" onClick={handleAddCallerIp}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add My IP
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleAddIp} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="Enter IP address (e.g. 103.120.45.10 or comma-separated)"
              className="font-mono text-xs sm:flex-1"
            />
            <Input
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Label / Note (optional, e.g. Office)"
              className="text-xs sm:w-56"
            />
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add IP
            </Button>
          </form>

          <div className="rounded-lg border bg-muted/15">
            {entries.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No excluded IPs configured yet. All visitor & testing Meta events are currently sent.
              </p>
            ) : (
              <div className="divide-y">
                {entries.map((entry) => (
                  <div key={entry.ip} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono font-semibold text-foreground">{entry.ip}</span>
                      {entry.note && (
                        <Badge variant="outline" className="text-[11px] text-muted-foreground">
                          {entry.note}
                        </Badge>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => handleRemoveIp(entry.ip)}
                      aria-label={`Remove ${entry.ip}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-muted-foreground">
              {dirty ? 'You have unsaved changes.' : `${entries.length} IP(s) excluded from Meta events.`}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() => saveMutation.mutate(entries)}
              disabled={saveMutation.isPending || !dirty}
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsSettingsPage;
