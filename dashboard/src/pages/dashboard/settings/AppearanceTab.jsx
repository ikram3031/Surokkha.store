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
  COMPONENT_STYLE_DEFS,
  applyAppearance,
  isValidColor,
} from '@/lib/appearance';

const DEFAULT_COLOR = COLOR_PRESETS[0].value;
const DEFAULT_SECONDARY_COLOR = COLOR_PRESETS[1].value;
const DEFAULT_RADIUS = RADIUS_OPTIONS[1].value;

// Renders a brand colour swatch picker with site presets, custom swatches, and an inline add form
const BrandColorSection = ({
  title,
  value,
  defaultFallback,
  presets,
  customColors,
  onSelect,
  onAddCustom,
  onRemoveCustom,
  defaultHex = '#00a884',
}) => {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newHex, setNewHex] = useState(defaultHex);
  const effectiveValue = value || defaultFallback;

  // Validates and appends a new custom swatch then selects it
  const handleAdd = () => {
    const cleanHex = newHex.trim();
    const cleanName = newName.trim() || cleanHex;
    if (!isValidColor(cleanHex)) {
      toast.error('Enter a valid hex code like #c5a059');
      return;
    }
    onAddCustom({ name: cleanName, hex: cleanHex });
    onSelect(cleanHex);
    setNewName('');
    setAdding(false);
  };

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
        {value && (
          <span className="font-mono text-[11px] text-muted-foreground">{value}</span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const active = effectiveValue.toLowerCase() === preset.value.toLowerCase();
          return (
            <button
              key={`${preset.name}-${preset.value}`}
              type="button"
              onClick={() => onSelect(preset.value)}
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

        {customColors.map((item, idx) => {
          const active = effectiveValue.toLowerCase() === String(item.hex || '').toLowerCase();
          return (
            <div
              key={`${item.name}-${item.hex}-${idx}`}
              className={`inline-flex items-center gap-1 rounded-full border pl-2 pr-1 py-1 text-xs font-medium ${
                active ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30' : 'border-border bg-muted/30 text-muted-foreground'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(item.hex)}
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
                onClick={() => onRemoveCustom(idx)}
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
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-primary/50 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer"
          title="Add custom colour"
        >
          <Plus className="size-3.5" />
          <span>Add</span>
        </button>
      </div>

      {adding && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-muted/20 p-2.5">
          <input
            type="color"
            value={isValidColor(newHex) ? newHex : defaultHex}
            onChange={(e) => setNewHex(e.target.value)}
            className="h-8 w-10 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
            aria-label={`Pick ${title.toLowerCase()}`}
          />
          <Input
            value={newHex}
            onChange={(e) => setNewHex(e.target.value.trim())}
            placeholder={defaultHex}
            maxLength={7}
            className="h-8 w-24 font-mono text-xs"
          />
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Colour name..."
            className="h-8 flex-1 min-w-[120px] text-xs"
          />
          <Button type="button" size="sm" onClick={handleAdd} className="h-8 text-xs cursor-pointer">
            Save
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setAdding(false)}
            className="h-8 w-8 text-destructive hover:bg-destructive/15 cursor-pointer"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}
    </section>
  );
};

// Renders a single colour picker + hex input with a clear button
const ColorFieldRow = ({ label, value, placeholder = '#c5a059', onChange, onClear }) => {
  const validHex = isValidColor(value) ? value : placeholder;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted-foreground min-w-[105px]">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={validHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-9 cursor-pointer rounded-md border border-input bg-transparent p-0.5 shrink-0"
          aria-label={label}
        />
        <Input
          value={value || ''}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="Default"
          maxLength={7}
          className="h-8 w-24 font-mono text-xs"
        />
        {value && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onClear}
            title={`Clear ${label.toLowerCase()}`}
            className="h-8 w-8 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
};

// Renders a 0..100% opacity slider row with live percentage display
const OpacitySliderRow = ({ label, value, defaultOpacity = 100, onChange, onClear }) => {
  const hasCustom = value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value));
  const sliderVal = hasCustom ? Number(value) : defaultOpacity;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted-foreground min-w-[105px]">{label}</span>
      <div className="flex items-center gap-2 flex-1 max-w-[230px]">
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={sliderVal}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
          aria-label={label}
        />
        <span className="w-10 text-right font-mono text-xs tabular-nums text-foreground">
          {sliderVal}%
        </span>
        {hasCustom && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onClear}
            title={`Reset ${label.toLowerCase()}`}
            className="h-7 w-7 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
          >
            <X className="size-3" />
          </Button>
        )}
      </div>
    </div>
  );
};

// Renders per-element style controls for buttons, badges, inputs, and charts
const ComponentStyleEditor = ({ componentStyles, activeKey, onSelectKey, onChange, onResetKey }) => {
  const activeDef = COMPONENT_STYLE_DEFS.find((d) => d.key === activeKey) || COMPONENT_STYLE_DEFS[0];
  const activeStyle = componentStyles?.[activeDef.key] || {};
  const hasOverride = Object.keys(activeStyle).length > 0;

  // Updates a single property inside the selected component style block
  const updateField = (field, val) => {
    const nextEntry = { ...activeStyle };
    if (val === '' || val === null || val === undefined) {
      delete nextEntry[field];
    } else {
      nextEntry[field] = val;
    }
    onChange(activeDef.key, nextEntry);
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Element styling
        </h3>
        {hasOverride && (
          <Button
            type="button"
            size="xs"
            variant="cancel"
            onClick={() => onResetKey(activeDef.key)}
            className="h-6 px-2 text-[11px] cursor-pointer"
          >
            Reset {activeDef.label}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {COMPONENT_STYLE_DEFS.map((def) => {
          const active = def.key === activeDef.key;
          const customized = Object.keys(componentStyles?.[def.key] || {}).length > 0;
          return (
            <button
              key={def.key}
              type="button"
              onClick={() => onSelectKey(def.key)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-primary bg-primary/15 text-foreground'
                  : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>{def.label}</span>
              {customized && <span className="size-1.5 rounded-full bg-primary shrink-0" />}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-2.5">
        {activeDef.kind === 'chart' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ColorFieldRow
              label="Chart 1 (Primary)"
              value={activeStyle.chart1 || ''}
              placeholder="#c5a059"
              onChange={(v) => updateField('chart1', v)}
              onClear={() => updateField('chart1', '')}
            />
            <ColorFieldRow
              label="Chart 2 (Secondary)"
              value={activeStyle.chart2 || ''}
              placeholder="#2563eb"
              onChange={(v) => updateField('chart2', v)}
              onClear={() => updateField('chart2', '')}
            />
            <ColorFieldRow
              label="Chart 3 (Accent)"
              value={activeStyle.chart3 || ''}
              placeholder="#fbcb97"
              onChange={(v) => updateField('chart3', v)}
              onClear={() => updateField('chart3', '')}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <ColorFieldRow
              label="Background"
              value={activeStyle.bgColor || ''}
              placeholder="#c5a059"
              onChange={(v) => updateField('bgColor', v)}
              onClear={() => updateField('bgColor', '')}
            />
            <OpacitySliderRow
              label="Bg opacity"
              value={activeStyle.bgOpacity}
              defaultOpacity={activeDef.defaultBgOpacity ?? 100}
              onChange={(v) => updateField('bgOpacity', v)}
              onClear={() => updateField('bgOpacity', null)}
            />
            <ColorFieldRow
              label="Border colour"
              value={activeStyle.borderColor || ''}
              placeholder="#c5a059"
              onChange={(v) => updateField('borderColor', v)}
              onClear={() => updateField('borderColor', '')}
            />
            <OpacitySliderRow
              label="Border opacity"
              value={activeStyle.borderOpacity}
              defaultOpacity={activeDef.defaultBorderOpacity ?? 100}
              onChange={(v) => updateField('borderOpacity', v)}
              onClear={() => updateField('borderOpacity', null)}
            />
            <ColorFieldRow
              label="Text colour"
              value={activeStyle.textColor || ''}
              placeholder="#ffffff"
              onChange={(v) => updateField('textColor', v)}
              onClear={() => updateField('textColor', '')}
            />
            {activeDef.kind === 'input' && (
              <ColorFieldRow
                label="Focus border"
                value={activeStyle.focusColor || ''}
                placeholder="#c5a059"
                onChange={(v) => updateField('focusColor', v)}
                onClear={() => updateField('focusColor', '')}
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
};

// Personal dashboard appearance: site primary/secondary presets, custom named colours, background and corner style
const AppearanceTab = () => {
  const { user, updateUser } = useAuth();
  const { sites } = useSitesData();
  const saved = user?.preferences?.appearance || {};
  const savedColor = saved.primaryColor || '';
  const savedSecondaryColor = saved.secondaryColor || '';
  const savedRadius = saved.radius || '';
  const savedBackground = saved.background || '';
  const savedBrandColors = Array.isArray(saved.customBrandColors) ? saved.customBrandColors : [];
  const savedBgColors = Array.isArray(saved.customBackgroundColors) ? saved.customBackgroundColors : [];
  const savedComponentStyles =
    saved.componentStyles && typeof saved.componentStyles === 'object' ? saved.componentStyles : {};

  const [color, setColor] = useState(savedColor);
  const [secondaryColor, setSecondaryColor] = useState(savedSecondaryColor);
  const [radius, setRadius] = useState(savedRadius);
  const [background, setBackground] = useState(savedBackground);
  const [customBrandColors, setCustomBrandColors] = useState(savedBrandColors);
  const [customBgColors, setCustomBgColors] = useState(savedBgColors);
  const [componentStyles, setComponentStyles] = useState(savedComponentStyles);
  const [activeElement, setActiveElement] = useState('primary');
  const [isSaving, setIsSaving] = useState(false);

  const [addingBg, setAddingBg] = useState(false);
  const [newBgName, setNewBgName] = useState('');
  const [newBgHex, setNewBgHex] = useState('#141416');

  const { primaryPresets, secondaryPresets } = useMemo(() => {
    const buildList = (kind) => {
      const list = [];
      const seenHex = new Set();
      const pushColor = (name, hex) => {
        const clean = String(hex || '').trim();
        if (!isValidColor(clean)) return;
        const key = clean.toLowerCase();
        if (seenHex.has(key)) return;
        seenHex.add(key);
        list.push({ name, value: clean });
      };
      (sites || []).forEach((site) => {
        const label = site.name || site.domain || site.slug;
        pushColor(
          `${label} ${kind === 'primary' ? 'Primary' : 'Secondary'}`,
          kind === 'primary' ? site?.theme?.colors?.primary : site?.theme?.colors?.secondary
        );
      });
      COLOR_PRESETS.forEach((p) => pushColor(p.name, p.value));
      return list;
    };
    return {
      primaryPresets: buildList('primary'),
      secondaryPresets: buildList('secondary'),
    };
  }, [sites]);

  const effectiveColor = color || DEFAULT_COLOR;
  const effectiveSecondaryColor = secondaryColor || DEFAULT_SECONDARY_COLOR;
  const hasComponentChanges = JSON.stringify(componentStyles) !== JSON.stringify(savedComponentStyles);
  const hasChanges =
    color !== savedColor ||
    secondaryColor !== savedSecondaryColor ||
    radius !== savedRadius ||
    background !== savedBackground ||
    hasComponentChanges ||
    JSON.stringify(customBrandColors) !== JSON.stringify(savedBrandColors) ||
    JSON.stringify(customBgColors) !== JSON.stringify(savedBgColors);

  useEffect(() => {
    applyAppearance({ primaryColor: color, secondaryColor, radius, background, componentStyles });
  }, [color, secondaryColor, radius, background, componentStyles]);

  const savedRef = useRef({});
  savedRef.current = {
    primaryColor: savedColor,
    secondaryColor: savedSecondaryColor,
    radius: savedRadius,
    background: savedBackground,
    componentStyles: savedComponentStyles,
  };

  useEffect(() => () => applyAppearance(savedRef.current), []);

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

  // Updates overrides for one component key and drops the key if empty
  const handleComponentStyleChange = (key, entry) => {
    setComponentStyles((prev) => {
      const next = { ...prev };
      if (!entry || Object.keys(entry).length === 0) {
        delete next[key];
      } else {
        next[key] = entry;
      }
      return next;
    });
  };

  // Clears custom style overrides for a single component key
  const handleResetComponentKey = (key) => handleComponentStyleChange(key, null);

  // Persists the current appearance settings, custom swatches, and component styles to the user profile
  const save = async () => {
    if (color && !isValidColor(color)) {
      toast.error('Enter the primary colour as a hex code like #c5a059');
      return;
    }
    if (secondaryColor && !isValidColor(secondaryColor)) {
      toast.error('Enter the secondary colour as a hex code like #2563eb');
      return;
    }
    setIsSaving(true);
    try {
      const res = await apiClient.put('/api/v1/users/me', {
        preferences: {
          appearance: {
            primaryColor: color,
            secondaryColor,
            radius,
            background,
            customBrandColors,
            customBackgroundColors: customBgColors,
            componentStyles,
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

  // Resets primary, secondary, radius, background, and per-element overrides back to defaults
  const reset = () => {
    setColor('');
    setSecondaryColor('');
    setRadius('');
    setBackground('');
    setComponentStyles({});
  };

  // Appends a newly added custom brand colour swatch
  const handleAddCustomBrand = (item) => setCustomBrandColors((prev) => [...prev, item]);

  // Removes a custom brand colour swatch by index
  const handleRemoveCustomBrand = (idx) =>
    setCustomBrandColors((prev) => prev.filter((_, i) => i !== idx));

  return (
    <Card className="border shadow-xs w-full py-0 gap-0">
      <CardContent className="p-3 sm:p-4 space-y-5">
        <BrandColorSection
          title="Primary colour"
          value={color}
          defaultFallback={DEFAULT_COLOR}
          presets={primaryPresets}
          customColors={customBrandColors}
          onSelect={setColor}
          onAddCustom={handleAddCustomBrand}
          onRemoveCustom={handleRemoveCustomBrand}
          defaultHex="#c5a059"
        />

        <BrandColorSection
          title="Secondary colour"
          value={secondaryColor}
          defaultFallback={DEFAULT_SECONDARY_COLOR}
          presets={secondaryPresets}
          customColors={customBrandColors}
          onSelect={setSecondaryColor}
          onAddCustom={handleAddCustomBrand}
          onRemoveCustom={handleRemoveCustomBrand}
          defaultHex="#2563eb"
        />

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

        <ComponentStyleEditor
          componentStyles={componentStyles}
          activeKey={activeElement}
          onSelectKey={setActiveElement}
          onChange={handleComponentStyleChange}
          onResetKey={handleResetComponentKey}
        />

        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preview</h3>
          <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
            <Button size="sm" onClick={() => setActiveElement('primary')}>Primary</Button>
            <Button size="sm" variant="secondary" onClick={() => setActiveElement('secondary')}>Secondary</Button>
            <Button size="sm" variant="outline" onClick={() => setActiveElement('outline')}>Outline</Button>
            <Button size="sm" variant="cancel" onClick={() => setActiveElement('cancel')}>Cancel</Button>
            <Button size="sm" variant="destructive" onClick={() => setActiveElement('delete')}>Delete</Button>
            <Badge onClick={() => setActiveElement('badge')} className="cursor-pointer">Badge</Badge>
            <button
              type="button"
              onClick={() => setActiveElement('chart')}
              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: componentStyles?.chart?.chart1 || 'var(--chart-1)' }} />
              <span className="size-2.5 rounded-full" style={{ backgroundColor: componentStyles?.chart?.chart2 || effectiveSecondaryColor }} />
              Chart
            </button>
            <Input
              placeholder="Input field"
              className="h-8 w-36 text-xs"
              readOnly
              onFocus={() => setActiveElement('input')}
            />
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
            disabled={isSaving || (!color && !secondaryColor && !radius && !background && Object.keys(componentStyles).length === 0)}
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
