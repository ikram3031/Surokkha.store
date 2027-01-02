import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Layers, Loader2, Palette, Plus, RotateCcw, SlidersHorizontal, Sparkles, Square, X } from 'lucide-react';
import { toast } from 'sonner';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ColorPicker } from '@/components/ui/color-picker';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_MOTION_SETTINGS, MOTION_PRESETS, useMotionSettings } from '@/components/motion';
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
const DEFAULT_SECONDARY_COLOR = COLOR_PRESETS[5]?.value || '#128C8A';
const DEFAULT_RADIUS = RADIUS_OPTIONS[1].value;
const COMPONENT_HEX_FIELDS = ['bgColor', 'borderColor', 'textColor', 'focusColor', 'chart1', 'chart2', 'chart3'];
const MOTION_PRESET_ORDER = ['off', 'minimal', 'smooth', 'expressive'];
const MOTION_TOGGLES = [
  {
    key: 'pageTransition',
    label: 'Page Transitions',
    description: 'Smooth fade-up entrance and exit when switching dashboard routes.',
    isStringMode: true,
  },
  {
    key: 'sidebarAnimation',
    label: 'Sidebar Navigation',
    description: 'Fluid active indicator pill and collapsible group transitions.',
  },
  {
    key: 'cardStagger',
    label: 'Card Stagger',
    description: 'Sequential reveal for dashboard KPI cards and content grids.',
  },
  {
    key: 'animatedCounters',
    label: 'Animated Counters',
    description: 'Count-up number transitions on revenue, orders, and analytics KPIs.',
  },
  {
    key: 'chartAnimation',
    label: 'Chart Animations',
    description: 'Animated series drawing and tooltip transitions in analytics charts.',
  },
  {
    key: 'microInteractions',
    label: 'Micro-Interactions',
    description: 'Tactile press and hover feedback on buttons, cards, and interactive items.',
  },
  {
    key: 'respectReducedMotion',
    label: 'Respect Reduced Motion',
    description: 'Automatically disable motion when your OS prefers reduced motion.',
    alwaysInteractive: true,
  },
];

// Normalizes user-typed hex string without blocking intermediate edits
const formatTypedHex = (raw) => {
  const cleaned = String(raw || '').trim().replace(/[^#0-9a-fA-F]/g, '');
  if (!cleaned) return '';
  return (cleaned.startsWith('#') ? cleaned : `#${cleaned}`).slice(0, 7);
};

// Renders a preset card grid and custom swatch form for a theme color slot
const BrandColorGrid = ({
  title,
  value,
  presets,
  customColors,
  onSelect,
  onAddCustom,
  onRemoveCustom,
  defaultHex = '#0A5E61',
  allowCustomAdd = false,
}) => {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newHex, setNewHex] = useState(defaultHex);

  // Validates and appends a new custom swatch then selects it
  const handleAdd = () => {
    const cleanHex = newHex.trim();
    const cleanName = newName.trim() || cleanHex;
    if (!isValidColor(cleanHex)) {
      toast.error('Enter a valid 6-digit hex code like #0A5E61');
      return;
    }
    onAddCustom({ name: cleanName, hex: cleanHex });
    onSelect(cleanHex);
    setNewName('');
    setAdding(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
        {value && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase text-muted-foreground">{value}</span>
            <Button
              type="button"
              variant="cancel"
              size="xs"
              onClick={() => onSelect('')}
              className="h-6 px-2 text-[11px] cursor-pointer"
            >
              Clear
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {presets.map((preset) => {
          const active = Boolean(value) && value.toLowerCase() === preset.value.toLowerCase();
          return (
            <button
              key={`${preset.name}-${preset.value}`}
              type="button"
              onClick={() => onSelect(active ? '' : preset.value)}
              title={`${preset.name} (${preset.value})`}
              aria-pressed={active}
              className={`group flex flex-col gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                active
                  ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-muted/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="flex size-7 items-center justify-center rounded-lg border border-black/15 dark:border-white/15 shrink-0 shadow-2xs"
                  style={{ backgroundColor: preset.value }}
                >
                  {active && <Check className="size-3.5 text-white drop-shadow" />}
                </span>
                <span className="font-mono text-[11px] uppercase text-muted-foreground">
                  {preset.value}
                </span>
              </div>
              <span className="text-xs font-medium text-foreground truncate">{preset.name}</span>
            </button>
          );
        })}

        {customColors.map((item, idx) => {
          const active = Boolean(value) && value.toLowerCase() === String(item.hex || '').toLowerCase();
          return (
            <div
              key={`${item.name}-${item.hex}-${idx}`}
              className={`relative flex flex-col gap-2.5 rounded-xl border p-3 transition-all ${
                active
                  ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                  : 'border-border bg-card hover:border-primary/40'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(active ? '' : item.hex)}
                className="flex flex-col gap-2.5 text-left cursor-pointer"
                title={`${item.name} (${item.hex})`}
              >
                <div className="flex items-center justify-between gap-2 pr-5">
                  <span
                    className="flex size-7 items-center justify-center rounded-lg border border-black/15 dark:border-white/15 shrink-0"
                    style={{ backgroundColor: item.hex }}
                  >
                    {active && <Check className="size-3.5 text-white drop-shadow" />}
                  </span>
                  <span className="font-mono text-[11px] uppercase text-muted-foreground">
                    {item.hex}
                  </span>
                </div>
                <span className="text-xs font-medium text-foreground truncate">{item.name}</span>
              </button>
              <button
                type="button"
                onClick={() => onRemoveCustom(idx)}
                className="absolute right-2 top-2 rounded-full p-1 text-destructive hover:bg-destructive/15 cursor-pointer"
                title="Remove colour"
              >
                <X className="size-3" />
              </button>
            </div>
          );
        })}

        {allowCustomAdd && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/50 bg-primary/5 p-3 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer min-h-[82px]"
            title="Add custom colour swatch"
          >
            <Plus className="size-4" />
            <span>Add Custom</span>
          </button>
        )}
      </div>

      {allowCustomAdd && adding && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/25 p-2.5">
          <ColorPicker
            value={isValidColor(newHex) ? newHex : defaultHex}
            fallback={defaultHex}
            onChange={(hex) => setNewHex(hex)}
            ariaLabel={`Pick ${title.toLowerCase()}`}
          />
          <Input
            value={newHex}
            onChange={(e) => setNewHex(formatTypedHex(e.target.value))}
            placeholder={defaultHex}
            maxLength={7}
            className="h-9 w-28 font-mono text-xs uppercase"
          />
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Colour name (e.g. Brand Teal)..."
            className="h-9 flex-1 min-w-[140px] text-xs"
          />
          <Button type="button" size="sm" onClick={handleAdd} className="h-9 text-xs cursor-pointer">
            Add Swatch
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setAdding(false)}
            className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer"
            aria-label="Cancel add colour"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

// Renders a compact hex picker + text field with an optional danger clear button
const ColorFieldRow = ({ label, value, placeholder = '#0A5E61', onChange, onClear }) => {
  const validHex = isValidColor(value) ? value : placeholder;
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-muted-foreground min-w-[115px]">{label}</span>
      <div className="flex items-center gap-2">
        <ColorPicker
          value={validHex}
          fallback={placeholder}
          onChange={(hex) => onChange(hex)}
          ariaLabel={label}
        />
        <Input
          value={value || ''}
          onChange={(e) => onChange(formatTypedHex(e.target.value))}
          placeholder={placeholder}
          maxLength={7}
          className="h-9 w-28 font-mono text-xs uppercase"
        />
        {value && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onClear}
            title={`Clear ${label.toLowerCase()}`}
            className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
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

// Renders per-component style controls for buttons, badges, inputs, and charts inside its own section card
const ComponentStyleSection = ({ componentStyles, activeKey, onSelectKey, onChange, onResetKey }) => {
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
    <Card className="border shadow-xs w-full">
      <CardHeader className="pb-3 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-primary" />
              Component Styling
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              Customize background colour, opacity, border colour, and text colour per interactive component.
            </CardDescription>
          </div>
          {hasOverride && (
            <Button
              type="button"
              size="xs"
              variant="cancel"
              onClick={() => onResetKey(activeDef.key)}
              className="h-7 px-2.5 text-xs cursor-pointer"
            >
              Reset {activeDef.label}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary/25'
                    : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{def.label}</span>
                {customized && <span className="size-1.5 rounded-full bg-primary shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-3">
          {activeDef.kind === 'chart' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <ColorFieldRow
                label="Chart 1 (Primary)"
                value={activeStyle.chart1 || ''}
                placeholder="#0A5E61"
                onChange={(v) => updateField('chart1', v)}
                onClear={() => updateField('chart1', '')}
              />
              <ColorFieldRow
                label="Chart 2 (Secondary)"
                value={activeStyle.chart2 || ''}
                placeholder="#128C8A"
                onChange={(v) => updateField('chart2', v)}
                onClear={() => updateField('chart2', '')}
              />
              <ColorFieldRow
                label="Chart 3 (Accent)"
                value={activeStyle.chart3 || ''}
                placeholder="#c5a059"
                onChange={(v) => updateField('chart3', v)}
                onClear={() => updateField('chart3', '')}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <ColorFieldRow
                label="Background"
                value={activeStyle.bgColor || ''}
                placeholder="#0A5E61"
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
                placeholder="#0A5E61"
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
                  placeholder="#0A5E61"
                  onChange={(v) => updateField('focusColor', v)}
                  onClear={() => updateField('focusColor', '')}
                />
              )}
            </div>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            Interactive Component Preview
          </span>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background/60 p-3">
            <Button size="sm" onClick={() => onSelectKey('primary')}>Primary</Button>
            <Button size="sm" variant="secondary" onClick={() => onSelectKey('secondary')}>Secondary</Button>
            <Button size="sm" variant="outline" onClick={() => onSelectKey('outline')}>Outline</Button>
            <Button size="sm" variant="cancel" onClick={() => onSelectKey('cancel')}>Cancel</Button>
            <Button size="sm" variant="destructive" onClick={() => onSelectKey('delete')}>Delete</Button>
            <Badge onClick={() => onSelectKey('badge')} className="cursor-pointer">Badge</Badge>
            <button
              type="button"
              onClick={() => onSelectKey('chart')}
              className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-1)' }} />
              <span className="size-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-2)' }} />
              Chart
            </button>
            <Input
              placeholder="Input field"
              className="h-8 w-36 text-xs"
              readOnly
              onFocus={() => onSelectKey('input')}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Renders animation preset cards and granular motion feature toggles inside its own section card
const AnimationsSection = ({ motion, onSelectPreset, onToggleFlag, onReset }) => {
  const activePreset = motion?.enabled === false ? 'off' : (motion?.preset || DEFAULT_MOTION_SETTINGS.preset);
  const isOff = activePreset === 'off';
  const isModified = JSON.stringify(motion) !== JSON.stringify(DEFAULT_MOTION_SETTINGS);

  return (
    <Card className="border shadow-xs w-full">
      <CardHeader className="pb-3 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              Animations
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              Choose an animation intensity preset and fine-tune individual motion behaviours across the dashboard.
            </CardDescription>
          </div>
          {isModified && (
            <Button
              type="button"
              size="xs"
              variant="cancel"
              onClick={onReset}
              className="h-7 px-2.5 text-xs cursor-pointer"
            >
              Reset Animations
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        <div className="space-y-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
            Motion Preset
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {MOTION_PRESET_ORDER.map((key) => {
              const presetMeta = MOTION_PRESETS?.[key] || {};
              const active = activePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectPreset(key)}
                  aria-pressed={active}
                  className={`flex flex-col gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                      : 'border-border bg-card hover:border-primary/40 hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">{presetMeta.label || key}</span>
                    {active && (
                      <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                        <Check className="size-3" />
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground leading-snug">
                    {presetMeta.description || ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-border/60">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
            Granular Motion Controls
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {MOTION_TOGGLES.map((item) => {
              const checked = item.isStringMode ? motion?.[item.key] !== 'none' : motion?.[item.key] !== false;
              const disabled = isOff && !item.alwaysInteractive;
              return (
                <div
                  key={item.key}
                  className={`flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 ${
                    disabled ? 'opacity-60' : ''
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-medium text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground leading-snug">{item.description}</p>
                  </div>
                  <Switch
                    checked={disabled ? false : checked}
                    disabled={disabled}
                    onCheckedChange={(nextChecked) => onToggleFlag(item, nextChecked)}
                    aria-label={item.label}
                    className="cursor-pointer shrink-0"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Personal dashboard appearance organized into separate section cards with live previews and hex-first pickers
const AppearanceTab = () => {
  const { user, updateUser } = useAuth();
  const { sites } = useSitesData();
  const { settings: motionContextSettings, updateSettings: updateMotionSettings } = useMotionSettings();
  const saved = user?.preferences?.appearance || {};
  const savedColor = saved.primaryColor || '';
  const savedSecondaryColor = saved.secondaryColor || '';
  const savedRadius = saved.radius || '';
  const savedBackground = saved.background || '';
  const savedCardColor = saved.cardColor || '';
  const savedCardBorderColor = saved.cardBorderColor || '';
  const savedBrandColors = Array.isArray(saved.customBrandColors) ? saved.customBrandColors : [];
  const savedBgColors = Array.isArray(saved.customBackgroundColors) ? saved.customBackgroundColors : [];
  const savedComponentStyles =
    saved.componentStyles && typeof saved.componentStyles === 'object' ? saved.componentStyles : {};
  const savedMotion = useMemo(
    () => (saved.motion && typeof saved.motion === 'object' ? { ...DEFAULT_MOTION_SETTINGS, ...saved.motion } : { ...DEFAULT_MOTION_SETTINGS }),
    [saved.motion]
  );

  const [color, setColor] = useState(savedColor);
  const [secondaryColor, setSecondaryColor] = useState(savedSecondaryColor);
  const [radius, setRadius] = useState(savedRadius);
  const [background, setBackground] = useState(savedBackground);
  const [cardColor, setCardColor] = useState(savedCardColor);
  const [cardBorderColor, setCardBorderColor] = useState(savedCardBorderColor);
  const [customBrandColors, setCustomBrandColors] = useState(savedBrandColors);
  const [customBgColors, setCustomBgColors] = useState(savedBgColors);
  const [componentStyles, setComponentStyles] = useState(savedComponentStyles);
  const [motion, setMotion] = useState(() =>
    saved.motion && typeof saved.motion === 'object'
      ? { ...DEFAULT_MOTION_SETTINGS, ...saved.motion }
      : { ...DEFAULT_MOTION_SETTINGS, ...motionContextSettings }
  );
  const [activeElement, setActiveElement] = useState('primary');
  const [isSaving, setIsSaving] = useState(false);

  const [addingBg, setAddingBg] = useState(false);
  const [newBgName, setNewBgName] = useState('');
  const [newBgHex, setNewBgHex] = useState('#F3FAF8');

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
  const savedKey = JSON.stringify({
    savedColor,
    savedSecondaryColor,
    savedRadius,
    savedBackground,
    savedCardColor,
    savedCardBorderColor,
    savedBrandColors,
    savedBgColors,
    savedComponentStyles,
    savedMotion,
  });
  const lastSyncedSavedKeyRef = useRef(savedKey);
  const latestDraftRef = useRef({});
  latestDraftRef.current = {
    color,
    secondaryColor,
    radius,
    background,
    cardColor,
    cardBorderColor,
    customBrandColors,
    customBgColors,
    componentStyles,
    motion,
  };

  useEffect(() => {
    if (savedKey === lastSyncedSavedKeyRef.current) return;
    const prev = JSON.parse(lastSyncedSavedKeyRef.current);
    const curr = latestDraftRef.current;
    const isPristine =
      curr.color === prev.savedColor &&
      curr.secondaryColor === prev.savedSecondaryColor &&
      curr.radius === prev.savedRadius &&
      curr.background === prev.savedBackground &&
      curr.cardColor === prev.savedCardColor &&
      curr.cardBorderColor === prev.savedCardBorderColor &&
      JSON.stringify(curr.customBrandColors) === JSON.stringify(prev.savedBrandColors) &&
      JSON.stringify(curr.customBgColors) === JSON.stringify(prev.savedBgColors) &&
      JSON.stringify(curr.componentStyles) === JSON.stringify(prev.savedComponentStyles) &&
      JSON.stringify(curr.motion) === JSON.stringify(prev.savedMotion);
    lastSyncedSavedKeyRef.current = savedKey;
    if (!isPristine) return;
    const next = JSON.parse(savedKey);
    setColor(next.savedColor);
    setSecondaryColor(next.savedSecondaryColor);
    setRadius(next.savedRadius);
    setBackground(next.savedBackground);
    setCardColor(next.savedCardColor);
    setCardBorderColor(next.savedCardBorderColor);
    setCustomBrandColors(next.savedBrandColors);
    setCustomBgColors(next.savedBgColors);
    setComponentStyles(next.savedComponentStyles);
    setMotion(next.savedMotion);
  }, [savedKey]);

  const hasComponentChanges = JSON.stringify(componentStyles) !== JSON.stringify(savedComponentStyles);
  const hasMotionChanges = JSON.stringify(motion) !== JSON.stringify(savedMotion);
  const hasChanges =
    color !== savedColor ||
    secondaryColor !== savedSecondaryColor ||
    radius !== savedRadius ||
    background !== savedBackground ||
    cardColor !== savedCardColor ||
    cardBorderColor !== savedCardBorderColor ||
    hasComponentChanges ||
    hasMotionChanges ||
    JSON.stringify(customBrandColors) !== JSON.stringify(savedBrandColors) ||
    JSON.stringify(customBgColors) !== JSON.stringify(savedBgColors);

  useEffect(() => {
    applyAppearance({
      primaryColor: color,
      secondaryColor,
      radius,
      background,
      cardColor,
      cardBorderColor,
      componentStyles,
    });
  }, [color, secondaryColor, radius, background, cardColor, cardBorderColor, componentStyles]);

  const savedRef = useRef({});
  savedRef.current = {
    primaryColor: savedColor,
    secondaryColor: savedSecondaryColor,
    radius: savedRadius,
    background: savedBackground,
    cardColor: savedCardColor,
    cardBorderColor: savedCardBorderColor,
    componentStyles: savedComponentStyles,
  };

  useEffect(() => () => applyAppearance(savedRef.current), []);

  // Adds a named custom workspace surface swatch and selects it immediately
  const handleAddBgColor = () => {
    const cleanHex = newBgHex.trim();
    const cleanName = newBgName.trim() || cleanHex;
    if (!isValidColor(cleanHex)) {
      toast.error('Enter a valid hex code like #F3FAF8');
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

  // Applies a motion preset immediately to draft state and MotionProvider
  const handleSelectMotionPreset = (presetKey) => {
    const nextMotion = {
      ...motion,
      preset: presetKey,
      enabled: presetKey !== 'off',
    };
    setMotion(nextMotion);
    updateMotionSettings(nextMotion);
  };

  // Updates an individual motion toggle flag immediately in draft state and MotionProvider
  const handleToggleMotionFlag = (item, nextChecked) => {
    const nextValue = item.isStringMode ? (nextChecked ? 'fade-up' : 'none') : nextChecked;
    const nextMotion = {
      ...motion,
      [item.key]: nextValue,
    };
    setMotion(nextMotion);
    updateMotionSettings(nextMotion);
  };

  // Resets motion preferences back to default settings
  const handleResetMotion = () => {
    const nextMotion = { ...DEFAULT_MOTION_SETTINGS };
    setMotion(nextMotion);
    updateMotionSettings(nextMotion);
  };

  // Validates all appearance settings and persists them to the signed-in user's preferences
  const save = async () => {
    if (color && !isValidColor(color)) {
      toast.error('Enter the primary colour as a hex code like #0A5E61');
      return;
    }
    if (secondaryColor && !isValidColor(secondaryColor)) {
      toast.error('Enter the secondary colour as a hex code like #128C8A');
      return;
    }
    if (background && !BACKGROUND_PRESETS.some((p) => p.key === background) && !isValidColor(background)) {
      toast.error('Enter a valid workspace background preset or hex colour');
      return;
    }
    if (cardColor && !isValidColor(cardColor)) {
      toast.error('Enter a valid card surface hex colour like #FFFFFF');
      return;
    }
    if (cardBorderColor && !isValidColor(cardBorderColor)) {
      toast.error('Enter a valid card border hex colour like #C9E1DC');
      return;
    }
    for (const [compKey, entry] of Object.entries(componentStyles || {})) {
      if (!entry || typeof entry !== 'object') continue;
      for (const field of COMPONENT_HEX_FIELDS) {
        const val = String(entry[field] || '').trim();
        if (val && !isValidColor(val)) {
          const label = COMPONENT_STYLE_DEFS.find((d) => d.key === compKey)?.label || compKey;
          toast.error(`Enter a valid hex colour like #0A5E61 for ${label}`);
          return;
        }
      }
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
            cardColor,
            cardBorderColor,
            customBrandColors,
            customBackgroundColors: customBgColors,
            componentStyles,
            motion,
          },
        },
      });
      if (res.data?.data) {
        const nextApp = res.data.data?.preferences?.appearance || {};
        setColor(nextApp.primaryColor || '');
        setSecondaryColor(nextApp.secondaryColor || '');
        setRadius(nextApp.radius || '');
        setBackground(nextApp.background || '');
        setCardColor(nextApp.cardColor || '');
        setCardBorderColor(nextApp.cardBorderColor || '');
        setCustomBrandColors(Array.isArray(nextApp.customBrandColors) ? nextApp.customBrandColors : []);
        setCustomBgColors(Array.isArray(nextApp.customBackgroundColors) ? nextApp.customBackgroundColors : []);
        setComponentStyles(nextApp.componentStyles && typeof nextApp.componentStyles === 'object' ? nextApp.componentStyles : {});
        const nextMotion =
          nextApp.motion && typeof nextApp.motion === 'object'
            ? { ...DEFAULT_MOTION_SETTINGS, ...nextApp.motion }
            : motion;
        setMotion(nextMotion);
        updateMotionSettings(nextMotion);
        updateUser(res.data.data);
      }
      toast.success('Appearance saved');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save appearance');
    } finally {
      setIsSaving(false);
    }
  };

  // Resets all user appearance overrides back to theme defaults
  const reset = () => {
    setColor('');
    setSecondaryColor('');
    setRadius('');
    setBackground('');
    setCardColor('');
    setCardBorderColor('');
    setComponentStyles({});
    handleResetMotion();
  };

  // Appends a newly created custom brand swatch
  const handleAddCustomBrand = (item) => setCustomBrandColors((prev) => [...prev, item]);

  // Removes a custom brand swatch by index
  const handleRemoveCustomBrand = (idx) =>
    setCustomBrandColors((prev) => prev.filter((_, i) => i !== idx));

  const hasAnyOverride =
    Boolean(color) ||
    Boolean(secondaryColor) ||
    Boolean(radius) ||
    Boolean(background) ||
    Boolean(cardColor) ||
    Boolean(cardBorderColor) ||
    Object.keys(componentStyles).length > 0 ||
    JSON.stringify(motion) !== JSON.stringify(DEFAULT_MOTION_SETTINGS);

  return (
    <div className="space-y-4 w-full">
      <Card className="border shadow-xs w-full">
        <CardHeader className="pb-3 border-b border-border/60">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Palette className="size-4 text-primary" />
            Primary Theme &amp; Accent Colours
          </CardTitle>
          <CardDescription className="text-xs">
            Choose your primary brand accent and secondary highlight colour across sidebar active states, buttons, rings, and charts.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4 space-y-5">
          <BrandColorGrid
            title="Primary Theme Colour"
            value={color}
            presets={primaryPresets}
            customColors={customBrandColors}
            onSelect={setColor}
            onAddCustom={handleAddCustomBrand}
            onRemoveCustom={handleRemoveCustomBrand}
            defaultHex="#0A5E61"
            allowCustomAdd
          />

          <BrandColorGrid
            title="Secondary Accent Colour"
            value={secondaryColor}
            presets={secondaryPresets}
            customColors={customBrandColors}
            onSelect={setSecondaryColor}
            onAddCustom={handleAddCustomBrand}
            onRemoveCustom={handleRemoveCustomBrand}
            defaultHex={DEFAULT_SECONDARY_COLOR}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-border/60">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Custom Primary Hex Color</label>
              <div className="flex items-center gap-2">
                <ColorPicker
                  value={isValidColor(color) ? color : DEFAULT_COLOR}
                  fallback={DEFAULT_COLOR}
                  onChange={setColor}
                  ariaLabel="Pick custom primary hex color"
                />
                <Input
                  value={color}
                  onChange={(e) => setColor(formatTypedHex(e.target.value))}
                  placeholder={DEFAULT_COLOR}
                  maxLength={7}
                  className="h-9 font-mono text-xs uppercase"
                />
                {color && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setColor('')}
                    className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
                    title="Clear custom primary"
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Secondary Accent Color</label>
              <div className="flex items-center gap-2">
                <ColorPicker
                  value={isValidColor(secondaryColor) ? secondaryColor : DEFAULT_SECONDARY_COLOR}
                  fallback={DEFAULT_SECONDARY_COLOR}
                  onChange={setSecondaryColor}
                  ariaLabel="Pick custom secondary hex color"
                />
                <Input
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(formatTypedHex(e.target.value))}
                  placeholder={DEFAULT_SECONDARY_COLOR}
                  maxLength={7}
                  className="h-9 font-mono text-xs uppercase"
                />
                {secondaryColor && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setSecondaryColor('')}
                    className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
                    title="Clear custom secondary"
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/20 px-3 py-2 text-xs">
            <span className="text-muted-foreground font-medium">Theme swatch preview:</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground">
                Primary
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground border border-border">
                Secondary
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-1)' }} />
                <span className="size-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-2)' }} />
                Accent Dots
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5 text-xs">
            <span className="text-muted-foreground font-medium">Button System Live Preview:</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="default">Save</Button>
              <Button type="button" size="sm" variant="secondary">Edit</Button>
              <Button type="button" size="sm" variant="outline">Filter</Button>
              <Button type="button" size="sm" variant="ghost">More</Button>
              <Button type="button" size="sm" variant="destructive">Delete</Button>
              <Button type="button" size="sm" variant="cancel">Cancel</Button>
              <Button type="button" size="sm" variant="success">Approve</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border shadow-xs w-full">
        <CardHeader className="pb-3 border-b border-border/60">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            Workspace Surface &amp; Canvas Tint
          </CardTitle>
          <CardDescription className="text-xs">
            Controls the common page body background behind dashboard cards, tables, and panels.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {BACKGROUND_PRESETS.map((preset) => {
              const active = (background || 'neutral') === preset.key;
              const lightBg = preset.light || `color-mix(in oklch, #ffffff, ${effectiveColor} 6%)`;
              const darkBg = preset.dark || `color-mix(in oklch, #0f0f10, ${effectiveColor} 12%)`;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setBackground(preset.key)}
                  aria-pressed={active}
                  className={`flex flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                      : 'border-border bg-card hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-6 w-12 overflow-hidden rounded-md border border-border shadow-2xs">
                      <span className="w-1/2" style={{ background: lightBg }} />
                      <span className="w-1/2" style={{ background: darkBg }} />
                    </span>
                    {active && (
                      <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium text-foreground">{preset.label}</span>
                </button>
              );
            })}

            {customBgColors.map((item, idx) => {
              const active = String(background || '').toLowerCase() === String(item.hex || '').toLowerCase();
              return (
                <div
                  key={`${item.name}-${item.hex}-${idx}`}
                  className={`relative flex flex-col gap-2.5 rounded-xl border p-3.5 transition-all ${
                    active
                      ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                      : 'border-border bg-card hover:border-primary/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setBackground(active ? '' : item.hex)}
                    className="flex flex-col gap-2.5 text-left cursor-pointer"
                    title={`${item.name} (${item.hex})`}
                  >
                    <div className="flex items-center justify-between gap-2 pr-5">
                      <span
                        className="h-6 w-12 rounded-md border border-border shrink-0"
                        style={{ backgroundColor: item.hex }}
                      />
                      {active && (
                        <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-3" />
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-foreground truncate">{item.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomBgColors((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-2 top-2 rounded-full p-1 text-destructive hover:bg-destructive/15 cursor-pointer"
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
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/50 bg-primary/5 p-3.5 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer min-h-[78px]"
              title="Add custom workspace canvas colour"
            >
              <Plus className="size-4" />
              <span>Add Custom</span>
            </button>
          </div>

          {addingBg && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/25 p-2.5">
              <ColorPicker
                value={isValidColor(newBgHex) ? newBgHex : '#F3FAF8'}
                fallback="#F3FAF8"
                onChange={(hex) => setNewBgHex(hex)}
                ariaLabel="Pick workspace background colour"
              />
              <Input
                value={newBgHex}
                onChange={(e) => setNewBgHex(formatTypedHex(e.target.value))}
                placeholder="#F3FAF8"
                maxLength={7}
                className="h-9 w-28 font-mono text-xs uppercase"
              />
              <Input
                value={newBgName}
                onChange={(e) => setNewBgName(e.target.value)}
                placeholder="Canvas name (e.g. Mint Porcelain)..."
                className="h-9 flex-1 min-w-[140px] text-xs"
              />
              <Button type="button" size="sm" onClick={handleAddBgColor} className="h-9 text-xs cursor-pointer">
                Add Canvas
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setAddingBg(false)}
                className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer"
                aria-label="Cancel add background"
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 text-xs">
            <div>
              <p className="font-medium text-foreground">Workspace Canvas Sample</p>
              <p className="text-[11px] text-muted-foreground">Live preview of the outer page body background.</p>
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              {isValidColor(background) ? background : (background || 'neutral')}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="border shadow-xs w-full">
        <CardHeader className="pb-3 border-b border-border/60">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Square className="size-4 text-primary" />
            Card Surface, Border &amp; Corner Shape
          </CardTitle>
          <CardDescription className="text-xs">
            Customize card container backgrounds, card border lines, and corner roundness separately from the workspace body.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Card Surface Background</label>
              <div className="flex items-center gap-2">
                <ColorPicker
                  value={isValidColor(cardColor) ? cardColor : '#FFFFFF'}
                  fallback="#FFFFFF"
                  onChange={setCardColor}
                  ariaLabel="Pick card surface background color"
                />
                <Input
                  value={cardColor}
                  onChange={(e) => setCardColor(formatTypedHex(e.target.value))}
                  placeholder="Default (auto from theme)"
                  maxLength={7}
                  className="h-9 font-mono text-xs uppercase"
                />
                {cardColor && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setCardColor('')}
                    className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
                    title="Reset card background"
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground block">Card Border Color</label>
              <div className="flex items-center gap-2">
                <ColorPicker
                  value={isValidColor(cardBorderColor) ? cardBorderColor : '#C9E1DC'}
                  fallback="#C9E1DC"
                  onChange={setCardBorderColor}
                  ariaLabel="Pick card border color"
                />
                <Input
                  value={cardBorderColor}
                  onChange={(e) => setCardBorderColor(formatTypedHex(e.target.value))}
                  placeholder="#C9E1DC (Default)"
                  maxLength={7}
                  className="h-9 font-mono text-xs uppercase"
                />
                {cardBorderColor && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setCardBorderColor('')}
                    className="h-9 w-9 text-destructive hover:bg-destructive/15 cursor-pointer shrink-0"
                    title="Reset card border"
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-border/60">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
              Component Corner Radius
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {RADIUS_OPTIONS.map((option) => {
                const active = (radius || DEFAULT_RADIUS) === option.value;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setRadius(option.value)}
                    aria-pressed={active}
                    className={`flex flex-col items-center gap-1.5 border p-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/25'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    }`}
                    style={{ borderRadius: option.value }}
                  >
                    <span
                      className="h-5 w-10 border-2 border-primary/60"
                      style={{ borderRadius: option.value }}
                    />
                    <span className="truncate">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-background p-3 border border-dashed border-border/70">
            <div className="rounded-lg border bg-card p-3 shadow-2xs flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-card-foreground">Card Container Preview</p>
                <p className="text-[11px] text-muted-foreground">
                  Reflects Card Surface, Card Border, and Corner Radius inside the Workspace Background.
                </p>
              </div>
              <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                {radius || DEFAULT_RADIUS}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <ComponentStyleSection
        componentStyles={componentStyles}
        activeKey={activeElement}
        onSelectKey={setActiveElement}
        onChange={handleComponentStyleChange}
        onResetKey={handleResetComponentKey}
      />

      <AnimationsSection
        motion={motion}
        onSelectPreset={handleSelectMotionPreset}
        onToggleFlag={handleToggleMotionFlag}
        onReset={handleResetMotion}
      />

      <Card className="border shadow-xs w-full">
        <CardContent className="p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {hasChanges
              ? 'Unsaved appearance changes active in preview.'
              : 'All appearance settings match your saved profile.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={save} disabled={isSaving || !hasChanges} className="gap-1.5 h-9 text-xs cursor-pointer">
              {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              Save appearance
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={reset}
              disabled={isSaving || !hasAnyOverride}
              className="gap-1.5 h-9 text-xs cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              Reset to default
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AppearanceTab;
