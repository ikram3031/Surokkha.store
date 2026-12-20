import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Plus, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth-context';
import { apiClient } from '@/lib/api-client';
import { useSitesData } from '@/pages/sites/useSitesData';
import {
  COLOR_PRESETS,
  BACKGROUND_PRESETS,
  RADIUS_OPTIONS,
  applyAppearance,
  isValidColor,
} from '@/lib/appearance';

const DEFAULT_COLOR = COLOR_PRESETS[0].value;
const DEFAULT_RADIUS = RADIUS_OPTIONS[1].value;

// Personal dashboard appearance: site brand colour presets, custom named colours, background and corner style
const AppearanceTab = () => {
  const { user, updateUser } = useAuth();
  const { sites } = useSitesData();
  const saved = user?.preferences?.appearance || {};
  const savedColor = saved.primaryColor || '';
  const savedRadius = saved.radius || '';
  const savedBackground = saved.background || '';
  const savedBrandColors = Array.isArray(saved.customBrandColors) ? saved.customBrandColors : [];
  const savedBgColors = Array.isArray(saved.customBackgroundColors) ? saved.customBackgroundColors : [];

  const [color, setColor] = useState(savedColor);
  const [radius, setRadius] = useState(savedRadius);
  const [background, setBackground] = useState(savedBackground);
  const [customBrandColors, setCustomBrandColors] = useState(savedBrandColors);
  const [customBgColors, setCustomBgColors] = useState(savedBgColors);
  const [isSaving, setIsSaving] = useState(false);

  const [addingBrand, setAddingBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandHex, setNewBrandHex] = useState('#00a884');

  const [addingBg, setAddingBg] = useState(false);
  const [newBgName, setNewBgName] = useState('');
  const [newBgHex, setNewBgHex] = useState('#141416');

  const siteColorPresets = useMemo(() => {
    const list = [];
    const seen = new Set();
    const pushColor = (name, hex) => {
      const clean = String(hex || '').trim();
      if (!isValidColor(clean)) return;
      const key = `${name}:${clean.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ name, value: clean });
    };
    (sites || []).forEach((site) => {
      const label = site.name || site.domain || site.slug;
      pushColor(`${label} Primary`, site?.theme?.colors?.primary);
      pushColor(`${label} Secondary`, site?.theme?.colors?.secondary);
    });
    return list.length > 0 ? list : COLOR_PRESETS.slice(0, 4);
  }, [sites]);

  const effectiveColor = color || DEFAULT_COLOR;
  const hasChanges =
    color !== savedColor ||
    radius !== savedRadius ||
    background !== savedBackground ||
    JSON.stringify(customBrandColors) !== JSON.stringify(savedBrandColors) ||
    JSON.stringify(customBgColors) !== JSON.stringify(savedBgColors);

  useEffect(() => {
    applyAppearance({ primaryColor: color, radius, background });
  }, [color, radius, background]);

  const savedRef = useRef({});
  savedRef.current = { primaryColor: savedColor, radius: savedRadius, background: savedBackground };

  useEffect(() => () => applyAppearance(savedRef.current), []);

  // Adds a named custom brand colour swatch and selects it immediately
  const handleAddBrandColor = () => {
    const cleanHex = newBrandHex.trim();
    const cleanName = newBrandName.trim() || cleanHex;
    if (!isValidColor(cleanHex)) {
      toast.error('Enter a valid hex code like #c5a059');
      return;
    }
    setCustomBrandColors((prev) => [...prev, { name: cleanName, hex: cleanHex }]);
    setColor(cleanHex);
    setNewBrandName('');
    setAddingBrand(false);
  };

  // Adds a named custom background colour swatch and selects it immediately
  const handleAddBgColor = () => {
    const cleanHex = newBgHex.trim();
    const cleanName = newBgName.trim() || cleanHex;
    if (!isValidColor(cleanHex)) {
      toast.error('Enter a valid hex code like #141416');
      return;
    }
    setCustomBgColors((prev) => [...prev, { name: cleanName, hex: cleanHex }]);
    setBackground(cleanHex);
    setNewBgName('');
    setAddingBg(false);
  };

  // Persists the current appearance settings and custom colour arrays to the user profile
  const save = async () => {
    if (color && !isValidColor(color)) {
      toast.error('Enter the colour as a hex code like #c5a059');
      return;
    }
    setIsSaving(true);
    try {
      const res = await apiClient.put('/api/v1/users/me', {
        preferences: {
          appearance: {
            primaryColor: color,
            radius,
            background,
            customBrandColors,
            customBackgroundColors: customBgColors,
          },
        },
      });
      if (res.data?.data) updateUser(res.data.data);
      toast.success('Appearance saved');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save appearance');
    } finally {
      setIsSaving(false);
    }
  };

  // Resets colour, radius, and background back to theme defaults
  const reset = () => {
    setColor('');
    setRadius('');
    setBackground('');
  };

  return (
    <Card className="border shadow-xs w-full py-0 gap-0">
      <CardContent className="p-3 sm:p-4 space-y-5">
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Brand colour</h3>
          <div className="flex flex-wrap items-center gap-2">
            {siteColorPresets.map((preset) => {
              const active = effectiveColor.toLowerCase() === preset.value.toLowerCase();
              return (
                <button
                  key={`${preset.name}-${preset.value}`}
                  type="button"
                  onClick={() => setColor(preset.value)}
                  title={`${preset.name} (${preset.value})`}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                    active ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30' : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span
                    className="flex size-4 items-center justify-center rounded-full border border-white/20 shrink-0"
                    style={{ backgroundColor: preset.value }}
                  >
                    {active && <Check className="size-2.5 text-white drop-shadow" />}
                  </span>
                  <span className="truncate max-w-[140px]">{preset.name}</span>
                </button>
              );
            })}

            {customBrandColors.map((item, idx) => {
              const active = effectiveColor.toLowerCase() === String(item.hex || '').toLowerCase();
              return (
                <div
                  key={`${item.name}-${item.hex}-${idx}`}
                  className={`inline-flex items-center gap-1 rounded-full border pl-2 pr-1 py-1 text-xs font-medium ${
                    active ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30' : 'border-border bg-muted/30 text-muted-foreground'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setColor(item.hex)}
                    className="inline-flex items-center gap-1.5 cursor-pointer"
                    title={`${item.name} (${item.hex})`}
                  >
                    <span
                      className="flex size-4 items-center justify-center rounded-full border border-white/20 shrink-0"
                      style={{ backgroundColor: item.hex }}
                    >
                      {active && <Check className="size-2.5 text-white drop-shadow" />}
                    </span>
                    <span className="truncate max-w-[120px]">{item.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomBrandColors((prev) => prev.filter((_, i) => i !== idx))}
                    className="ml-0.5 rounded-full p-0.5 text-destructive hover:bg-destructive/15 cursor-pointer"
                    title="Remove colour"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setAddingBrand((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-primary/50 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer"
              title="Add custom brand colour"
            >
              <Plus className="size-3.5" />
              <span>Add</span>
            </button>
          </div>

          {addingBrand && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-muted/20 p-2.5">
              <input
                type="color"
                value={isValidColor(newBrandHex) ? newBrandHex : '#00a884'}
                onChange={(e) => setNewBrandHex(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                aria-label="Pick brand colour"
              />
              <Input
                value={newBrandHex}
                onChange={(e) => setNewBrandHex(e.target.value.trim())}
                placeholder="#00a884"
                maxLength={7}
                className="h-8 w-24 font-mono text-xs"
              />
              <Input
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="Colour name..."
                className="h-8 flex-1 min-w-[120px] text-xs"
              />
              <Button type="button" size="sm" onClick={handleAddBrandColor} className="h-8 text-xs cursor-pointer">
                Save
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setAddingBrand(false)}
                className="h-8 w-8 text-destructive hover:bg-destructive/15 cursor-pointer"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          )}
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Background colour</h3>
          <div className="flex flex-wrap items-center gap-2">
            {BACKGROUND_PRESETS.map((preset) => {
              const active = (background || 'neutral') === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setBackground(preset.key)}
                  aria-pressed={active}
                  className={`flex w-20 flex-col items-center gap-1.5 rounded-lg border p-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span className="flex h-6 w-14 overflow-hidden rounded border border-border">
                    <span className="w-1/2" style={{ background: preset.light || `color-mix(in oklch, #ffffff, ${effectiveColor} 6%)` }} />
                    <span className="w-1/2" style={{ background: preset.dark || `color-mix(in oklch, #0f0f10, ${effectiveColor} 12%)` }} />
                  </span>
                  {preset.label}
                </button>
              );
            })}

            {customBgColors.map((item, idx) => {
              const active = String(background || '').toLowerCase() === String(item.hex || '').toLowerCase();
              return (
                <div
                  key={`${item.name}-${item.hex}-${idx}`}
                  className={`inline-flex items-center gap-1 rounded-lg border pl-2 pr-1 py-1.5 text-xs font-medium ${
                    active ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/30 text-muted-foreground'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setBackground(item.hex)}
                    className="inline-flex items-center gap-1.5 cursor-pointer"
                    title={`${item.name} (${item.hex})`}
                  >
                    <span
                      className="size-4 rounded border border-border shrink-0"
                      style={{ backgroundColor: item.hex }}
                    />
                    <span className="truncate max-w-[100px]">{item.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomBgColors((prev) => prev.filter((_, i) => i !== idx))}
                    className="ml-0.5 rounded p-0.5 text-destructive hover:bg-destructive/15 cursor-pointer"
                    title="Remove background"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setAddingBg((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-primary/50 bg-primary/10 px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer"
              title="Add custom background colour"
            >
              <Plus className="size-3.5" />
              <span>Add</span>
            </button>
          </div>

          {addingBg && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-muted/20 p-2.5">
              <input
                type="color"
                value={isValidColor(newBgHex) ? newBgHex : '#141416'}
                onChange={(e) => setNewBgHex(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                aria-label="Pick background colour"
              />
              <Input
                value={newBgHex}
                onChange={(e) => setNewBgHex(e.target.value.trim())}
                placeholder="#141416"
                maxLength={7}
                className="h-8 w-24 font-mono text-xs"
              />
              <Input
                value={newBgName}
                onChange={(e) => setNewBgName(e.target.value)}
                placeholder="Background name..."
                className="h-8 flex-1 min-w-[120px] text-xs"
              />
              <Button type="button" size="sm" onClick={handleAddBgColor} className="h-8 text-xs cursor-pointer">
                Save
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setAddingBg(false)}
                className="h-8 w-8 text-destructive hover:bg-destructive/15 cursor-pointer"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          )}
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Corner style</h3>
          <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
            {RADIUS_OPTIONS.map((option) => {
              const active = (radius || DEFAULT_RADIUS) === option.value;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setRadius(option.value)}
                  aria-pressed={active}
                  className={`flex sm:w-22 flex-col items-center gap-1.5 border p-2 text-[11px] font-medium transition-colors cursor-pointer ${
                    active ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                  style={{ borderRadius: option.value }}
                >
                  <span
                    className="h-5 w-9 sm:h-6 sm:w-11 border-2 border-primary/60"
                    style={{ borderRadius: option.value }}
                  />
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preview</h3>
          <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
            <Button size="sm">Primary</Button>
            <Button size="sm" variant="outline">Outline</Button>
            <Button size="sm" variant="cancel">Cancel</Button>
            <Button size="sm" variant="destructive">Delete</Button>
            <Badge>Badge</Badge>
            <Input placeholder="Input field" className="h-8 w-36 text-xs" readOnly />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button onClick={save} disabled={isSaving || !hasChanges} className="gap-1.5 h-9 text-xs cursor-pointer">
            {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            Save appearance
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={reset}
            disabled={isSaving || (!color && !radius && !background)}
            className="gap-1.5 h-9 text-xs cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            Reset to default
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AppearanceTab;
