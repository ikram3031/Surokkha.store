import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Globe, Layers, Settings2, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiClient, resolveImageUrl } from '@/lib/api-client';
import { toast } from 'sonner';
import WhiteLabelsListView from './whiteLabel/WhiteLabelsListView';
import WhiteLabelConfigView from './whiteLabel/WhiteLabelConfigView';
import WhiteLabelCreateModal from './whiteLabel/WhiteLabelCreateModal';
import {
  SITE_CONFIGS_API,
  extractSiteConfigsList,
  getBrandInitials,
} from './whiteLabel/whiteLabelUtils';

// Manages multi-domain White Label storefronts with a two-column list and configuration workspace
const WhiteLabelSettingsPage = () => {
  const queryClient = useQueryClient();
  const [activeView, setActiveView] = useState('list');
  const [selectedId, setSelectedId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState('White Label');
  const [togglingId, setTogglingId] = useState('');

  const { data: configs = [], isLoading } = useQuery({
    queryKey: ['site-configs'],
    queryFn: async () => {
      const res = await apiClient.get(SITE_CONFIGS_API);
      return extractSiteConfigsList(res);
    },
  });

  useEffect(() => {
    if (!configs.length) return;
    if (!selectedId || !configs.some((c) => c._id === selectedId)) {
      setSelectedId(configs[0]._id);
    }
  }, [configs, selectedId]);

  const selectedConfig = useMemo(
    () => configs.find((c) => c._id === selectedId) || configs[0] || null,
    [configs, selectedId]
  );

  const toggleStatusMutation = useMutation({
    mutationFn: async (item) => {
      const nextStatus = item.status === 'inactive' ? 'active' : 'inactive';
      setTogglingId(item._id);
      const res = await apiClient.patch(`${SITE_CONFIGS_API}/${item._id}/status`, { status: nextStatus });
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      toast.success('White Label status updated');
      queryClient.invalidateQueries({ queryKey: ['site-configs'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update status');
    },
    onSettled: () => {
      setTogglingId('');
    },
  });

  const handleOpenCreate = (mode) => {
    setCreateMode(mode);
    setCreateOpen(true);
  };

  const handleCreated = (created) => {
    queryClient.invalidateQueries({ queryKey: ['site-configs'] });
    if (created?._id) {
      setSelectedId(created._id);
      setActiveView('settings');
    }
  };

  const handleManage = (id) => {
    setSelectedId(id);
    setActiveView('settings');
  };

  const handleSaved = () => {
    queryClient.invalidateQueries({ queryKey: ['site-configs'] });
  };

  const contextLogo = selectedConfig?.branding?.primaryLogo
    ? resolveImageUrl(selectedConfig.branding.primaryLogo)
    : '';
  const contextActive = selectedConfig?.status !== 'inactive';

  return (
    <div className="page-container flex-1 space-y-6 p-4 md:p-8 pt-6">
      <PageHeader
        icon={<Globe />}
        title="White Label"
        description="Provision and customize multi-domain storefronts, themes, branding, CMS content, SEO, and Meta Pixel per domain."
      />

      <div className="flex flex-col md:flex-row gap-6 items-start">
        <aside className="w-full md:w-64 shrink-0 space-y-4">
          <Card className="border-border/60 shadow-xs">
            <CardContent className="p-2 space-y-1">
              <button
                type="button"
                onClick={() => setActiveView('list')}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'list'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Layers className="h-4 w-4 shrink-0" />
                  <span>White Labels</span>
                </span>
                <Badge
                  variant="secondary"
                  className={`text-[10px] font-mono px-1.5 py-0 whitespace-nowrap shrink-0 ${
                    activeView === 'list' ? 'bg-primary-foreground/20 text-primary-foreground border-0' : ''
                  }`}
                >
                  {configs.length}
                </Badge>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('settings')}
                className={`w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'settings'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Settings2 className="h-4 w-4 shrink-0" />
                <span>Settings</span>
              </button>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-xs">
            <CardContent className="p-4 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Active Context
              </p>

              {selectedConfig ? (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg border border-border/60 bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
                      {contextLogo ? (
                        <img
                          src={contextLogo}
                          alt={selectedConfig.name}
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-xs font-bold text-primary">
                          {getBrandInitials(selectedConfig.name)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{selectedConfig.name}</p>
                      <p className="text-[11px] font-mono text-muted-foreground truncate">
                        {selectedConfig.domain}
                      </p>
                    </div>
                  </div>

                  <div>
                    <Badge
                      variant="outline"
                      className={`text-[11px] font-semibold gap-1 whitespace-nowrap shrink-0 ${
                        contextActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          : 'bg-muted text-muted-foreground border-border'
                      }`}
                    >
                      {contextActive ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                      ) : (
                        <XCircle className="h-3 w-3 shrink-0" />
                      )}
                      <span>{contextActive ? 'Active' : 'Inactive'}</span>
                    </Badge>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveView('settings')}
                    className="w-full h-8 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Settings2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Configure Instance</span>
                  </Button>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No White Label instance selected yet.
                </p>
              )}
            </CardContent>
          </Card>
        </aside>

        <div className="flex-1 min-w-0 w-full">
          {activeView === 'list' ? (
            <WhiteLabelsListView
              configs={configs}
              isLoading={isLoading}
              selectedId={selectedConfig?._id || ''}
              togglingId={togglingId}
              onSelect={setSelectedId}
              onManage={handleManage}
              onToggleStatus={(item) => toggleStatusMutation.mutate(item)}
              onOpenCreate={handleOpenCreate}
            />
          ) : (
            <WhiteLabelConfigView
              configs={configs}
              selectedConfig={selectedConfig}
              onSelectConfig={setSelectedId}
              onBackToList={() => setActiveView('list')}
              onSaved={handleSaved}
            />
          )}
        </div>
      </div>

      <WhiteLabelCreateModal
        open={createOpen}
        initialMode={createMode}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />
    </div>
  );
};

export default WhiteLabelSettingsPage;
