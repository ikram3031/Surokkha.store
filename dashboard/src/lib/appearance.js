import { clientConfig } from '@/clientConfig';

const STYLE_ID = 'user-appearance-styles';
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

export const COMPONENT_STYLE_DEFS = [
  {
    key: 'primary',
    label: 'Primary',
    kind: 'button',
    selector: '[data-slot="button"][data-variant="default"]',
    defaultBg: 'var(--primary)',
    defaultBgOpacity: 10,
    defaultBorder: 'var(--primary)',
    defaultBorderOpacity: 100,
    defaultText: 'var(--primary)',
  },
  {
    key: 'secondary',
    label: 'Secondary',
    kind: 'button',
    selector: '[data-slot="button"][data-variant="secondary"]',
    defaultBg: 'var(--warning)',
    defaultBgOpacity: 10,
    defaultBorder: 'var(--warning)',
    defaultBorderOpacity: 100,
    defaultText: 'var(--warning)',
  },
  {
    key: 'outline',
    label: 'Outline',
    kind: 'button',
    selector: '[data-slot="button"][data-variant="outline"]',
    defaultBg: 'var(--raised)',
    defaultBgOpacity: 100,
    defaultBorder: 'var(--input)',
    defaultBorderOpacity: 100,
    defaultText: 'var(--foreground)',
  },
  {
    key: 'cancel',
    label: 'Cancel',
    kind: 'button',
    selector: '[data-slot="button"][data-variant="cancel"]',
    defaultBg: 'var(--destructive)',
    defaultBgOpacity: 0,
    defaultBorder: 'var(--destructive)',
    defaultBorderOpacity: 40,
    defaultText: 'var(--destructive)',
  },
  {
    key: 'delete',
    label: 'Delete',
    kind: 'button',
    selector: '[data-slot="button"][data-variant="destructive"]',
    defaultBg: 'var(--destructive)',
    defaultBgOpacity: 100,
    defaultBorder: 'var(--destructive)',
    defaultBorderOpacity: 100,
    defaultText: '#ffffff',
  },
  {
    key: 'badge',
    label: 'Badge',
    kind: 'surface',
    selector: '[data-slot="badge"][data-variant="default"]',
    defaultBg: 'var(--primary)',
    defaultBgOpacity: 100,
    defaultBorder: 'var(--primary)',
    defaultBorderOpacity: 0,
    defaultText: 'var(--primary-foreground)',
  },
  {
    key: 'input',
    label: 'Input',
    kind: 'input',
    selector: '[data-slot="input"], [data-slot="textarea"], [data-slot="select-trigger"]',
    defaultBg: 'var(--raised)',
    defaultBgOpacity: 100,
    defaultBorder: 'var(--input)',
    defaultBorderOpacity: 100,
    defaultText: 'var(--foreground)',
    defaultFocus: 'var(--ring)',
  },
  {
    key: 'chart',
    label: 'Chart',
    kind: 'chart',
  },
];

export const COLOR_PRESETS = [
  { name: 'Deep Teal', value: '#0A5E61' },
  { name: 'Brand Teal', value: '#0C7C7B' },
  { name: 'Clinical Navy', value: '#132B47' },
  { name: 'Botanical Forest', value: '#125A45' },
  { name: 'Ocean Cobalt', value: '#194575' },
  { name: 'Accent Teal', value: '#128C8A' },
  { name: 'Gold', value: '#c5a059' },
  { name: 'Blue', value: '#2563eb' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Rose', value: '#e11d48' },
];

export const RADIUS_OPTIONS = [
  { key: 'sharp', label: 'Sharp', value: '0rem' },
  { key: 'small', label: 'Small', value: '0.25rem' },
  { key: 'medium', label: 'Medium', value: '0.5rem' },
  { key: 'large', label: 'Large', value: '0.75rem' },
  { key: 'round', label: 'Round', value: '1rem' },
];

export const BACKGROUND_PRESETS = [
  { key: 'neutral', label: 'Neutral', light: '#ffffff', dark: '#111113' },
  { key: 'tint', label: 'Brand tint', light: '', dark: '' },
  { key: 'warm', label: 'Warm', light: '#fbf8f3', dark: '#16130f' },
  { key: 'cool', label: 'Cool', light: '#f6f8fb', dark: '#0f1218' },
];

export const isValidColor = (value) => HEX_PATTERN.test(String(value || ''));

// Relative luminance of a hex colour, used to pick readable text on top of it
const luminanceOf = (hex) => {
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Text colour that stays readable on top of the chosen brand colour
const foregroundFor = (hex) => (luminanceOf(hex) > 0.4 ? '#111827' : '#ffffff');

// CSS colour mix of two colours, giving b the stated share
const mix = (a, b, pct) => `color-mix(in oklch, ${a}, ${b} ${pct}%)`;

// Every surface, text, border and chart token for one mode, derived from primary, secondary, canvas background, and card overrides
const buildPalette = (brand, secondary, bg, dark, cardColor = '', cardBorderColor = '') => {
  const fg = dark ? '#e7e5e4' : '#111827';
  const border = cardBorderColor || mix(mix(bg, fg, dark ? 14 : 11), brand, 10);
  const surface = cardColor || mix(bg, '#ffffff', dark ? 4 : 60);
  const surfaceFg = cardColor ? (luminanceOf(cardColor) > 0.4 ? '#111827' : '#e7e5e4') : fg;
  const sidebar = mix(mix(bg, fg, dark ? 3 : 4), brand, dark ? 8 : 7);
  const secBase = secondary || brand;
  return {
    '--background': bg,
    '--foreground': fg,
    '--card': surface,
    '--card-foreground': surfaceFg,
    '--popover': cardColor || mix(bg, '#ffffff', dark ? 5 : 70),
    '--popover-foreground': surfaceFg,
    '--secondary': mix(bg, secBase, dark ? 20 : 13),
    '--secondary-foreground': mix(secBase, dark ? '#ffffff' : '#000000', dark ? 55 : 40),
    '--muted': mix(mix(bg, fg, dark ? 7 : 5), brand, 4),
    '--muted-foreground': mix(fg, bg, 42),
    '--accent': mix(bg, secBase, dark ? 16 : 10),
    '--accent-foreground': fg,
    '--border': border,
    '--input': border,
    '--ring': brand,
    '--chart-1': brand,
    '--chart-2': secondary || mix(brand, bg, 35),
    '--chart-3': mix(secBase, fg, 30),
    '--chart-4': mix(brand, bg, 60),
    '--chart-5': mix(secBase, fg, 55),
    '--sidebar': sidebar,
    '--sidebar-foreground': fg,
    '--sidebar-primary': brand,
    '--sidebar-accent': mix(sidebar, brand, dark ? 22 : 15),
    '--sidebar-accent-foreground': fg,
    '--sidebar-border': border,
    '--sidebar-ring': brand,
  };
};

// Page background for one mode from the saved choice: a preset key, a custom hex, or neutral by default
const backgroundFor = (choice, brand, dark) => {
  if (isValidColor(choice)) return choice;
  if (choice === 'tint') return mix(dark ? '#0f0f10' : '#ffffff', brand, dark ? 8 : 4);
  const preset = BACKGROUND_PRESETS.find((p) => p.key === choice) || BACKGROUND_PRESETS[0];
  return dark ? preset.dark : preset.light;
};

// Reads the tenant brand colour per mode without mount-order dependency on ClientThemeProvider
const tenantPrimary = (dark) =>
  clientConfig?.theme?.[dark ? 'dark' : 'light']?.['--primary'] || (dark ? '#97CC6F' : '#c5a059');

// Checks whether an optional numeric opacity (0..100) is explicitly configured
const hasOpacity = (val) =>
  val !== '' && val !== null && val !== undefined && Number.isFinite(Number(val));

// Formats a CSS colour expression combining hex or CSS var fallback with percentage opacity
const colorWithOpacity = (hex, opacity, defaultColor, defaultOpacity) => {
  const base = isValidColor(hex) ? hex : defaultColor;
  const pct = hasOpacity(opacity)
    ? Math.min(100, Math.max(0, Math.round(Number(opacity))))
    : isValidColor(hex)
      ? 100
      : defaultOpacity;
  if (pct <= 0) return 'transparent';
  if (pct >= 100) return base;
  return `color-mix(in srgb, ${base} ${pct}%, transparent)`;
};

// Computes hover background colour expression from customized colour and opacity
const hoverBgExpression = (hex, opacity, defaultColor, defaultOpacity, solidTarget = 'var(--foreground)') => {
  const base = isValidColor(hex) ? hex : defaultColor;
  const pct = hasOpacity(opacity)
    ? Math.min(100, Math.max(0, Math.round(Number(opacity))))
    : isValidColor(hex)
      ? 100
      : defaultOpacity;
  if (pct < 85) return `color-mix(in srgb, ${base} ${Math.min(100, pct + 14)}%, transparent)`;
  return `color-mix(in srgb, ${base} 86%, ${solidTarget})`;
};

// Builds CSS variable override maps for customized buttons, badges, and inputs without !important conflicts
const buildComponentTokenMaps = (componentStyles = {}) => {
  const shellSafe = {};
  const contentOnly = {};
  if (!componentStyles || typeof componentStyles !== 'object') {
    return { shellSafe, contentOnly };
  }

  for (const def of COMPONENT_STYLE_DEFS) {
    if (def.kind === 'chart') continue;
    const cfg = componentStyles[def.key];
    if (!cfg || typeof cfg !== 'object') continue;
    const hasBg = isValidColor(cfg.bgColor) || hasOpacity(cfg.bgOpacity);
    const hasBorder = isValidColor(cfg.borderColor) || hasOpacity(cfg.borderOpacity);
    const hasText = isValidColor(cfg.textColor);

    if (def.kind === 'input') {
      if (hasBg) {
        const bgVal = colorWithOpacity(cfg.bgColor, cfg.bgOpacity, def.defaultBg, def.defaultBgOpacity);
        contentOnly['--ui-input-bg'] = bgVal;
        contentOnly['--ui-input-textarea-bg'] = bgVal;
      }
      if (hasBorder) {
        contentOnly['--ui-input-border'] = colorWithOpacity(
          cfg.borderColor,
          cfg.borderOpacity,
          def.defaultBorder,
          def.defaultBorderOpacity
        );
      }
      if (hasText) contentOnly['--ui-input-text'] = cfg.textColor;
      if (isValidColor(cfg.focusColor)) {
        contentOnly['--ui-input-focus'] = cfg.focusColor;
        contentOnly['--ui-input-ring'] = `color-mix(in srgb, ${cfg.focusColor} 35%, transparent)`;
      }
      continue;
    }

    const prefix = def.key === 'badge' ? '--ui-badge-default' : `--ui-btn-${def.key}`;
    if (hasBg) {
      shellSafe[`${prefix}-bg`] = colorWithOpacity(cfg.bgColor, cfg.bgOpacity, def.defaultBg, def.defaultBgOpacity);
      if (def.kind === 'button') {
        shellSafe[`${prefix}-hover`] = hoverBgExpression(cfg.bgColor, cfg.bgOpacity, def.defaultBg, def.defaultBgOpacity);
      }
    }
    if (hasBorder) {
      shellSafe[`${prefix}-border`] = colorWithOpacity(
        cfg.borderColor,
        cfg.borderOpacity,
        def.defaultBorder,
        def.defaultBorderOpacity
      );
    }
    if (hasText) {
      shellSafe[`${prefix}-text`] = cfg.textColor;
      if (def.key === 'outline') shellSafe['--ui-btn-outline-hover-text'] = cfg.textColor;
    }
  }

  return { shellSafe, contentOnly };
};

// Clears the injected user appearance stylesheet
export const clearAppearance = () => {
  if (typeof document === 'undefined') return;
  document.getElementById(STYLE_ID)?.remove();
};

// Overrides the tenant theme for the signed-in user: primary, secondary, page background, card surface/border, corner roundness, and UI elements
export const applyAppearance = (appearance) => {
  if (typeof document === 'undefined') return;
  const color = isValidColor(appearance?.primaryColor) ? appearance.primaryColor : '';
  const secondary = isValidColor(appearance?.secondaryColor) ? appearance.secondaryColor : '';
  const radius = RADIUS_OPTIONS.some((o) => o.value === appearance?.radius) ? appearance.radius : '';
  const background = appearance?.background || '';
  const cardColor = isValidColor(appearance?.cardColor) ? appearance.cardColor : '';
  const cardBorderColor = isValidColor(appearance?.cardBorderColor) ? appearance.cardBorderColor : '';
  const componentStyles = appearance?.componentStyles || {};
  const { shellSafe, contentOnly } = buildComponentTokenMaps(componentStyles);
  const chartCfg = componentStyles?.chart || {};
  const chart1 = isValidColor(chartCfg.chart1) ? chartCfg.chart1 : '';
  const chart2 = isValidColor(chartCfg.chart2) ? chartCfg.chart2 : '';
  const chart3 = isValidColor(chartCfg.chart3) ? chartCfg.chart3 : '';

  const hasCustomTokens =
    Object.keys(shellSafe).length > 0 || Object.keys(contentOnly).length > 0;

  if (!color && !secondary && !radius && !background && !cardColor && !cardBorderColor && !hasCustomTokens && !chart1 && !chart2 && !chart3) {
    clearAppearance();
    return;
  }

  clearAppearance();
  const block = (dark) => {
    const brand = color || tenantPrimary(dark);
    const tokens = color || secondary || background || cardColor || cardBorderColor
      ? buildPalette(brand, secondary, backgroundFor(background, brand, dark), dark, cardColor, cardBorderColor)
      : {};
    if (color) {
      tokens['--primary'] = color;
      tokens['--primary-foreground'] = foregroundFor(color);
      tokens['--sidebar-primary-foreground'] = foregroundFor(color);
    }
    if (secondary) tokens['--chart-2'] = secondary;
    if (chart1) tokens['--chart-1'] = chart1;
    if (chart2) tokens['--chart-2'] = chart2;
    if (chart3) tokens['--chart-3'] = chart3;
    if (isValidColor(background)) {
      const text = luminanceOf(background) > 0.4 ? '#111827' : '#e7e5e4';
      Object.assign(tokens, {
        '--foreground': text,
        '--accent-foreground': text,
        '--sidebar-foreground': text,
        '--sidebar-accent-foreground': text,
        ...(cardColor ? {} : { '--card-foreground': text, '--popover-foreground': text }),
      });
    }
    if (radius) tokens['--radius'] = radius;
    Object.assign(tokens, shellSafe, contentOnly);
    return Object.entries(tokens).map(([k, v]) => `${k}: ${v} !important`).join('; ');
  };

  const tag = document.createElement('style');
  tag.id = STYLE_ID;
  const shellTokens = { ...shellSafe };
  if (color) {
    Object.assign(shellTokens, {
      '--primary': color,
      '--primary-foreground': foregroundFor(color),
      '--ring': color,
      '--chart-1': color,
      '--sidebar-primary': color,
      '--sidebar-primary-foreground': foregroundFor(color),
      '--sidebar-ring': color,
      '--sidebar-accent': `color-mix(in srgb, ${color} 12%, transparent)`,
      '--sidebar-accent-foreground': color,
    });
  }
  if (color || secondary) {
    const sec = secondary || color;
    Object.assign(shellTokens, {
      '--secondary': mix('#0a0a0a', sec, 20),
      '--accent': mix('#0a0a0a', sec, 16),
      ...(secondary ? { '--chart-2': secondary } : {}),
    });
  }
  if (radius) shellTokens['--radius'] = radius;
  if (chart1) shellTokens['--chart-1'] = chart1;
  if (chart2) shellTokens['--chart-2'] = chart2;
  if (chart3) shellTokens['--chart-3'] = chart3;
  const shell = Object.entries(shellTokens).map(([k, v]) => `${k}: ${v} !important`).join('; ');
  tag.textContent = `html:root { ${block(false)}; } html.dark { ${block(true)}; }${shell ? ` html .dark { ${shell}; }` : ''}`;
  document.head.appendChild(tag);
};

// Reads the saved appearance from the stored login so it applies before the profile is fetched
export const readStoredAppearance = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('user') || 'null');
    return stored?.preferences?.appearance || null;
  } catch {
    return null;
  }
};
