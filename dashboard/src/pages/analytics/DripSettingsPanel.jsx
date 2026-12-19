import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Package,
  Search,
  Save,
  Timer,
  Layers,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const FUNNEL_STEP_FIELDS = [
  {
    label: 'PageView → ViewContent',
    minKey: 'minPvToVcSec',
    maxKey: 'maxPvToVcSec',
  },
  {
    label: 'ViewContent → AddToCart',
    minKey: 'minVcToAtcSec',
    maxKey: 'maxVcToAtcSec',
  },
  {
    label: 'AddToCart → InitiateCheckout',
    minKey: 'minAtcToIcSec',
    maxKey: 'maxAtcToIcSec',
  },
  {
    label: 'InitiateCheckout → Lead',
    minKey: 'minIcToLeadSec',
    maxKey: 'maxIcToLeadSec',
  },
];

// Renders a paired min/max numeric input row for a timing range setting
const GapRangeInputs = ({ target, minKey, maxKey, min, max, unit, form, onFieldChange }) => (
  <div className="grid grid-cols-2 gap-3">
    <div className="space-y-1.5">
      <Label htmlFor={`${minKey}-${target}`} className="text-xs">Min ({unit})</Label>
      <Input
        id={`${minKey}-${target}`}
        type="number"
        min={min}
        max={max}
        required
        value={form?.[minKey] ?? ''}
        onChange={(e) => onFieldChange(minKey, e.target.value)}
      />
    </div>
    <div className="space-y-1.5">
      <Label htmlFor={`${maxKey}-${target}`} className="text-xs">Max ({unit})</Label>
      <Input
        id={`${maxKey}-${target}`}
        type="number"
        min={min}
        max={max}
        required
        value={form?.[maxKey] ?? ''}
        onChange={(e) => onFieldChange(maxKey, e.target.value)}
      />
    </div>
  </div>
);

// Renders the drip timing and store catalog product mapping settings card
const DripSettingsPanel = ({
  target,
  mode,
  form,
  settings,
  onFieldChange,
  onSubmit,
  isSaving,
  savedNotice,
  catalogProducts = [],
  selectedDids = [],
  onToggleProductDid,
  onClearSelectedDids,
}) => {
  const [productSearch, setProductSearch] = useState('');

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return catalogProducts;
    return catalogProducts.filter(
      (p) =>
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.did || '').toLowerCase().includes(q) ||
        String(p.slug || '').toLowerCase().includes(q),
    );
  }, [catalogProducts, productSearch]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Drip Timing &amp; Catalog Settings</CardTitle>
            </div>
            <CardDescription>
              Random gap ranges for buyer events{mode === 'store' ? ', organic traffic, funnel steps, and catalog mapping' : ''}. Saving while running updates the next scheduled Lead immediately if outside the new range.
            </CardDescription>
          </div>
          {savedNotice && (
            <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              Saved
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.03] p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-emerald-400">Next Buyer Order / Lead Gap (Minutes)</p>
                <p className="text-xs text-muted-foreground">Random interval between consecutive Lead fires.</p>
              </div>
              <GapRangeInputs
                target={target}
                minKey="minLeadGapMin"
                maxKey="maxLeadGapMin"
                min={1}
                max={1440}
                unit="min"
                form={form}
                onFieldChange={onFieldChange}
              />
            </div>

            <div className="rounded-lg border border-sky-500/20 bg-sky-500/[0.03] p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-sky-400">Lead → Purchase Delay (Minutes)</p>
                <p className="text-xs text-muted-foreground">Random delay after each Lead before firing its Purchase.</p>
              </div>
              <GapRangeInputs
                target={target}
                minKey="minPurchaseDelayMin"
                maxKey="maxPurchaseDelayMin"
                min={1}
                max={1440}
                unit="min"
                form={form}
                onFieldChange={onFieldChange}
              />
            </div>
          </div>

          {mode === 'store' && (
            <>
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/[0.03] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-amber-400" />
                  <div>
                    <p className="text-sm font-semibold text-amber-400">
                      Organic Traffic (PageView / ViewContent) Gap (Seconds)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Random interval between background non-buyer browse events.
                    </p>
                  </div>
                </div>
                <div className="max-w-md">
                  <GapRangeInputs
                    target={target}
                    minKey="minOrganicGapSec"
                    maxKey="maxOrganicGapSec"
                    min={10}
                    max={3600}
                    unit="sec"
                    form={form}
                    onFieldChange={onFieldChange}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-violet-500/20 bg-violet-500/[0.03] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-violet-400" />
                  <div>
                    <p className="text-sm font-semibold text-violet-400">Buyer Funnel Step Gaps (Seconds)</p>
                    <p className="text-xs text-muted-foreground">
                      Random step-by-step delays before each buyer reaches Lead.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {FUNNEL_STEP_FIELDS.map((step) => (
                    <div key={step.minKey} className="rounded-md border border-border/60 bg-background/40 p-3 space-y-2">
                      <p className="text-xs font-semibold text-foreground">{step.label}</p>
                      <GapRangeInputs
                        target={target}
                        minKey={step.minKey}
                        maxKey={step.maxKey}
                        min={5}
                        max={600}
                        unit="sec"
                        form={form}
                        onFieldChange={onFieldChange}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border bg-muted/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      <Package className="h-4 w-4 text-primary" />
                      <span>Catalog Product Mapping (meta-catalog-store.csv)</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Select specific catalog products or leave empty to auto-match; 2–3 products are combined into 1000+ BDT carts.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {selectedDids.length > 0
                        ? `${selectedDids.length} selected`
                        : `Auto-match all (${catalogProducts.length})`}
                    </Badge>
                    {selectedDids.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={onClearSelectedDids}
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Filter meta-catalog-store.csv by name or DID..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>

                <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((p) => {
                    const active = selectedDids.includes(p.did);
                    return (
                      <button
                        key={p.did}
                        type="button"
                        onClick={() => onToggleProductDid(p.did)}
                        className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition ${
                          active
                            ? 'border-primary bg-primary/15 text-foreground'
                            : 'border-border/60 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground'
                        }`}
                      >
                        <span className="truncate font-medium">{p.name}</span>
                        <span className="shrink-0 font-mono text-[11px] opacity-80">৳{p.price}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Active defaults: Lead {settings?.minLeadGapMin}–{settings?.maxLeadGapMin}m · Purchase {settings?.minPurchaseDelayMin}–{settings?.maxPurchaseDelayMin}m
              {mode === 'store' && settings?.minOrganicGapSec !== undefined && (
                <> · Organic {settings.minOrganicGapSec}–{settings.maxOrganicGapSec}s</>
              )}
            </p>
            <Button type="submit" size="sm" disabled={isSaving}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {isSaving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default DripSettingsPanel;
