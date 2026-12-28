import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { LayoutTemplate, Check, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { PageHeader } from '@/components/ui/page-header';
import { SLIDER_TEMPLATES, DEFAULT_SLIDER_TEMPLATE } from '@/lib/slider-templates';

const PALETTE = {
  ivory: '#FAF6EF',
  ivory100: '#F4EDE1',
  ivory200: '#EAE0CF',
  wine: '#5B0E1E',
  wine900: '#22050B',
  crimson: '#9B1B30',
  gold: '#C9A46A',
  ink: '#1A0E10',
};

const Pack = ({ w = 26, bg = PALETTE.crimson, fg = PALETTE.ivory, rotate = 0 }) => (
  <div
    style={{
      width: w,
      height: w * 1.33,
      borderRadius: 4,
      background: `linear-gradient(155deg, ${bg}, ${PALETTE.wine900})`,
      color: fg,
      transform: `rotate(${rotate}deg)`,
      boxShadow: '0 6px 12px -6px rgba(0,0,0,.5)',
      fontSize: w * 0.4,
      fontWeight: 700,
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: 3,
      letterSpacing: '.03em',
    }}
  >
    MO
  </div>
);

const Bar = ({ w, h = 6, color = PALETTE.wine, opacity = 1 }) => (
  <div style={{ width: w, height: h, borderRadius: 3, background: color, opacity }} />
);

const Pill = ({ w = 56, color = PALETTE.wine }) => (
  <div style={{ width: w, height: 14, borderRadius: 999, background: color }} />
);

// Miniature mock of each hero layout, drawn with plain boxes
const PREVIEWS = {
  default: () => (
    <div style={{ height: '100%', background: 'linear-gradient(135deg, #fdf8f6, #f6dfe3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 18 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <Pill w={64} color={PALETTE.crimson} />
        <Bar w={116} h={12} color="#4a0f1f" />
        <Bar w={86} h={12} color="#b0213f" />
        <Bar w={100} h={4} color={PALETTE.ink} opacity={0.3} />
        <div style={{ marginTop: 6 }}><Pill w={74} color="#a51d3a" /></div>
      </div>
      <div style={{ width: 86, height: 86, borderRadius: 14, background: '#f3c9d3', border: '4px solid #fbd6de' }} />
    </div>
  ),
  slider1: () => (
    <div style={{ display: 'flex', height: '100%', background: PALETTE.ivory100 }}>
      <div style={{ flex: 1.1, padding: 18, display: 'flex', flexDirection: 'column', gap: 7, justifyContent: 'center' }}>
        <Bar w={44} h={4} color={PALETTE.crimson} />
        <Bar w={120} h={10} />
        <Bar w={96} h={10} />
        <Bar w={70} h={10} />
        <Bar w={110} h={4} color={PALETTE.ink} opacity={0.35} />
        <div style={{ marginTop: 6 }}><Pill /></div>
        <div style={{ display: 'flex', gap: 5, marginTop: 10 }}>
          <Bar w={22} h={2} /><Bar w={22} h={2} color={PALETTE.ink} opacity={0.2} /><Bar w={22} h={2} color={PALETTE.ink} opacity={0.2} />
        </div>
      </div>
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', bottom: 0, width: '76%', height: '86%', borderRadius: '999px 999px 0 0', background: `linear-gradient(${PALETTE.wine}, ${PALETTE.wine900})` }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', marginBottom: 22 }}>
          <Pack rotate={-10} />
          <Pack w={34} bg={PALETTE.gold} fg={PALETTE.wine900} />
          <Pack rotate={10} bg="#2B2B2E" fg={PALETTE.gold} />
        </div>
      </div>
    </div>
  ),
  slider2: () => (
    <div style={{ height: '100%', background: `radial-gradient(60% 60% at 50% 45%, ${PALETTE.crimson} 0%, #4A0B18 45%, ${PALETTE.wine900} 100%)`, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        <Bar w={54} h={4} color={PALETTE.gold} />
        <Bar w={150} h={14} color={PALETTE.ivory} />
        <Bar w={108} h={4} color={PALETTE.ivory} opacity={0.6} />
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <Pill color={PALETTE.ivory} /><Pill w={48} color="rgba(250,246,239,.25)" />
        </div>
      </div>
      <div style={{ display: 'flex', borderTop: '1px solid rgba(250,246,239,.15)' }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, padding: '9px 10px', borderRight: i < 2 ? '1px solid rgba(250,246,239,.12)' : 'none', borderTop: i === 0 ? `2px solid ${PALETTE.gold}` : 'none' }}>
            <Bar w={12} h={3} color={PALETTE.gold} opacity={i === 0 ? 1 : 0.4} />
            <div style={{ marginTop: 4 }}><Bar w={40} h={4} color={PALETTE.ivory} opacity={i === 0 ? 0.95 : 0.45} /></div>
          </div>
        ))}
      </div>
    </div>
  ),
  slider3: () => (
    <div style={{ height: '100%', background: PALETTE.ivory, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Bar w={120} h={9} />
      <div style={{ display: 'flex', gap: 8, flex: 1 }}>
        <div style={{ flex: 3, borderRadius: 10, background: PALETTE.wine, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Bar w={34} h={3} color={PALETTE.gold} />
            <Bar w={104} h={11} color={PALETTE.ivory} />
            <Bar w={72} h={4} color={PALETTE.ivory} opacity={0.6} />
            <div style={{ marginTop: 4 }}><Pill w={48} color={PALETTE.ivory} /></div>
          </div>
          <Pack w={34} bg={PALETTE.gold} fg={PALETTE.wine900} rotate={-4} />
        </div>
        <div style={{ flex: 0.55, borderRadius: 10, background: PALETTE.ivory200, opacity: 0.6 }} />
      </div>
      <div style={{ display: 'flex', gap: 5 }}>
        <Bar w={26} h={4} /><Bar w={26} h={4} color={PALETTE.wine} opacity={0.2} /><Bar w={26} h={4} color={PALETTE.wine} opacity={0.2} /><Bar w={26} h={4} color={PALETTE.wine} opacity={0.2} />
      </div>
    </div>
  ),
  slider4: () => (
    <div style={{ display: 'flex', height: '100%' }}>
      <div style={{ width: 118, background: PALETTE.wine900, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Bar w={62} h={8} color={PALETTE.ivory} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 7, borderBottom: '1px solid rgba(250,246,239,.12)' }}>
            <Bar w={76} h={6} color={PALETTE.ivory} opacity={i === 0 ? 0.95 : 0.4} />
            <Bar w={i === 0 ? 40 : 0} h={2} color={PALETTE.gold} />
          </div>
        ))}
      </div>
      <div style={{ flex: 1, background: PALETTE.ivory100, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 16 }}>
        <div style={{ display: 'flex' }}>
          <Pack rotate={-6} />
          <Pack rotate={4} bg="#2B2B2E" fg={PALETTE.gold} />
          <Pack rotate={9} bg="#E9DFCC" fg={PALETTE.wine} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Bar w={46} h={3} color={PALETTE.crimson} />
          <Bar w={92} h={10} />
          <Bar w={66} h={10} />
          <div style={{ marginTop: 4 }}><Pill w={52} /></div>
        </div>
      </div>
    </div>
  ),
  slider5: () => (
    <div style={{ height: '100%', background: PALETTE.ivory, padding: 12, display: 'flex', gap: 8 }}>
      <div style={{ flex: 2, borderRadius: 10, background: `linear-gradient(130deg, ${PALETTE.crimson}, ${PALETTE.wine900})`, padding: 14, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 6 }}>
        <div style={{ position: 'absolute', top: 12, right: 12 }}><Pack w={32} bg={PALETTE.gold} fg={PALETTE.wine900} rotate={8} /></div>
        <Bar w={40} h={3} color={PALETTE.gold} />
        <Bar w={104} h={11} color={PALETTE.ivory} />
        <div style={{ marginTop: 3 }}><Pill w={54} color={PALETTE.ivory} /></div>
        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
          <Bar w={18} h={3} color={PALETTE.ivory} /><Bar w={18} h={3} color="rgba(250,246,239,.3)" /><Bar w={18} h={3} color="rgba(250,246,239,.3)" />
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ flex: 1, borderRadius: 10, background: PALETTE.ivory100, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Bar w={30} h={3} color={PALETTE.crimson} />
          <Bar w={62} h={8} />
        </div>
        <div style={{ flex: 1, borderRadius: 10, background: PALETTE.ink, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Bar w={34} h={3} color={PALETTE.gold} />
          <Bar w={62} h={8} color={PALETTE.ivory} />
        </div>
      </div>
    </div>
  ),
};

import { useSitesData } from '@/pages/sites/useSitesData';
import { clientConfig } from '@/clientConfig';

// Dashboard gallery for picking which hero slider layout the storefront renders
const SliderTemplatesPage = () => {
  const queryClient = useQueryClient();
  const { sites } = useSitesData();
  const [site, setSite] = useState('');
  const fallbackSlug = Object.values(clientConfig?.sites || {})[0]?.slug || clientConfig?.clientKey || '';
  const activeSiteSlug = site || sites[0]?.slug || fallbackSlug;
  const activeSiteObj = sites.find((s) => s.slug === activeSiteSlug) || sites[0];

  const { data: doc, isLoading } = useQuery({
    queryKey: ['cms-content', 'slider', 'home', activeSiteSlug],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/cms-content', { params: { type: 'slider', page: 'home', site: activeSiteSlug } });
      return res.data?.data?.[0] || null;
    },
  });

  const current = doc?.settings?.template || DEFAULT_SLIDER_TEMPLATE;

  const applyMutation = useMutation({
    mutationFn: async (template) => {
      const body = {
        name: doc?.name || 'Home Hero Slider',
        page: 'home',
        site: activeSiteSlug,
        type: 'slider',
        isActive: doc?.isActive !== false,
        settings: { ...(doc?.settings || {}), template },
        items: (doc?.items || []).map(({ _id, ...rest }) => ({ ...rest, _id })),
      };
      const res = doc?._id
        ? await apiClient.put(`/api/v1/cms-content/${doc._id}`, body)
        : await apiClient.post('/api/v1/cms-content', body);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Template applied');
      queryClient.invalidateQueries({ queryKey: ['cms-content', 'slider', 'home', activeSiteSlug] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to apply template'),
  });

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        icon={<LayoutTemplate />}
        title="Slider Templates"
        badge={
          <Badge variant="outline" className="text-xs font-semibold px-2.5 py-0.5 bg-muted">
            {activeSiteObj?.domain || activeSiteObj?.name || activeSiteSlug}
          </Badge>
        }
        description="Five hero layouts. Pick one and the storefront renders your saved slides in that layout."
        actions={
          <div className="flex gap-1.5">
            {sites.map((s) => (
              <Button
                key={s.slug}
                variant={activeSiteSlug === s.slug ? 'default' : 'outline'}
                className="h-9 px-4 cursor-pointer"
                onClick={() => setSite(s.slug)}
              >
                {s.name || s.domain || s.slug}
              </Button>
            ))}
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SLIDER_TEMPLATES.map((item) => (
            <Skeleton key={item.value} className="h-72 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SLIDER_TEMPLATES.map((item) => {
            const Preview = PREVIEWS[item.value];
            const isCurrent = current === item.value;
            return (
              <Card key={item.value} className={`overflow-hidden border shadow-xs ${isCurrent ? 'ring-2 ring-primary' : ''}`}>
                <div className="h-48 border-b border-border/50">
                  <Preview />
                </div>
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{item.label}</h3>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{item.description}</p>
                    </div>
                    {isCurrent && (
                      <Badge className="shrink-0 gap-1 text-[10px] font-semibold">
                        <Check className="h-3 w-3" /> In use
                      </Badge>
                    )}
                  </div>
                  <Button
                    className="h-9 w-full cursor-pointer gap-1.5"
                    variant={isCurrent ? 'outline' : 'default'}
                    disabled={isCurrent || applyMutation.isPending}
                    onClick={() => applyMutation.mutate(item.value)}
                  >
                    {applyMutation.isPending && applyMutation.variables === item.value ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>{isCurrent ? 'Currently in use' : 'Use this template'}</span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SliderTemplatesPage;
