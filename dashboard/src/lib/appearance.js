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
  { name: 'Gold', value: '#c5a059' },
  { name: 'Blue', value: '#2563eb' },
  { name: 'Teal', value: '#0d9488' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Orange', value: '#ea580c' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Slate', value: '#475569' },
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

// Every surface, text, border and chart token for one mode, derived from primary, secondary and page background
const buildPalette = (brand, secondary, bg, dark) => {
  const fg = dark ? '#e7e5e4' : '#111827';
  const border = mix(mix(bg, fg, dark ? 14 : 11), brand, 10);
  const sidebar = mix(mix(bg, fg, dark ? 3 : 4), brand, dark ? 8 : 7);
  const secBase = secondary || brand;
  return {
    '--background': bg,
    '--foreground': fg,
    '--card': mix(bg, '#ffffff', dark ? 4 : 60),
    '--card-foreground': fg,
    '--popover': mix(bg, '#ffffff', dark ? 5 : 70),
    '--popover-foreground': fg,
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

// Reads the tenant brand colour currently in effect, used when the user keeps the tenant colour
const tenantPrimary = () => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#c5a059';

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

// Generates high-specificity CSS rules for customized buttons, badges, inputs, and charts
const buildComponentCss = (componentStyles = {}) => {
  if (!componentStyles || typeof componentStyles !== 'object') return '';
  const rules = [];
  for (const def of COMPONENT_STYLE_DEFS) {
    if (def.kind === 'chart') continue;
    const cfg = componentStyles[def.key];
    if (!cfg || typeof cfg !== 'object') continue;
    const hasBg = isValidColor(cfg.bgColor) || hasOpacity(cfg.bgOpacity);
    const hasBorder = isValidColor(cfg.borderColor) || hasOpacity(cfg.borderOpacity);
    const hasText = isValidColor(cfg.textColor);
    const hasFocus = def.kind === 'input' && isValidColor(cfg.focusColor);
    const decls = [];
    if (hasBg) {
      decls.push(`background-color: ${colorWithOpacity(cfg.bgColor, cfg.bgOpacity, def.defaultBg, def.defaultBgOpacity)} !important`);
    }
    if (hasBorder) {
      decls.push(`border-color: ${colorWithOpacity(cfg.borderColor, cfg.borderOpacity, def.defaultBorder, def.defaultBorderOpacity)} !important`);
    }
    if (hasText) {
      decls.push(`color: ${cfg.textColor} !important`);
    }
    if (decls.length > 0) {
      const scoped = def.selector
        .split(',')
        .map((s) => `html body ${s.trim()}`)
        .join(', ');
      rules.push(`${scoped} { ${decls.join('; ')}; }`);
    }
    if (hasBg && def.kind === 'button') {
      const base = isValidColor(cfg.bgColor) ? cfg.bgColor : def.defaultBg;
      const pct = hasOpacity(cfg.bgOpacity)
        ? Math.min(100, Math.max(0, Math.round(Number(cfg.bgOpacity))))
        : isValidColor(cfg.bgColor)
          ? 100
          : def.defaultBgOpacity;
      const hoverVal =
        pct < 85
          ? `color-mix(in srgb, ${base} ${Math.min(100, pct + 14)}%, transparent)`
          : `color-mix(in srgb, ${base} 86%, var(--foreground))`;
      rules.push(`html body ${def.selector}:hover:not(:disabled) { background-color: ${hoverVal} !important; }`);
    }
    if (hasFocus) {
      const focusSelectors = def.selector
        .split(',')
        .map((s) => `html body ${s.trim()}:focus-visible`)
        .join(', ');
      rules.push(
        `${focusSelectors} { border-color: ${cfg.focusColor} !important; box-shadow: 0 0 0 3px color-mix(in srgb, ${cfg.focusColor} 35%, transparent) !important; }`
      );
    }
  }
  return rules.join(' ');
};

// Clears the injected user appearance stylesheet
export const clearAppearance = () => {
  if (typeof document === 'undefined') return;
  document.getElementById(STYLE_ID)?.remove();
};

// Overrides the tenant theme for the signed-in user: primary, secondary, page background, corner roundness, and UI elements
export const applyAppearance = (appearance) => {
  if (typeof document === 'undefined') return;
  const color = isValidColor(appearance?.primaryColor) ? appearance.primaryColor : '';
  const secondary = isValidColor(appearance?.secondaryColor) ? appearance.secondaryColor : '';
  const radius = RADIUS_OPTIONS.some((o) => o.value === appearance?.radius) ? appearance.radius : '';
  const background = appearance?.background || '';
  const componentStyles = appearance?.componentStyles || {};
  const componentCss = buildComponentCss(componentStyles);
  const chartCfg = componentStyles?.chart || {};
  const chart1 = isValidColor(chartCfg.chart1) ? chartCfg.chart1 : '';
  const chart2 = isValidColor(chartCfg.chart2) ? chartCfg.chart2 : '';
  const chart3 = isValidColor(chartCfg.chart3) ? chartCfg.chart3 : '';

  if (!color && !secondary && !radius && !background && !componentCss && !chart1 && !chart2 && !chart3) {
    clearAppearance();
    return;
  }

  clearAppearance();
  const brand = color || tenantPrimary();
  const block = (dark) => {
    const tokens = color || secondary || background
      ? buildPalette(brand, secondary, backgroundFor(background, brand, dark), dark)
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
      Object.assign(tokens, { '--foreground': text, '--card-foreground': text, '--popover-foreground': text, '--accent-foreground': text, '--sidebar-foreground': text, '--sidebar-accent-foreground': text });
    }
    if (radius) tokens['--radius'] = radius;
    return Object.entries(tokens).map(([k, v]) => `${k}: ${v} !important`).join('; ');
  };

  const tag = document.createElement('style');
  tag.id = STYLE_ID;
  const shellTokens = {};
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
  if (chart1) shellTokens['--chart-1'] = chart1;
  if (chart2) shellTokens['--chart-2'] = chart2;
  if (chart3) shellTokens['--chart-3'] = chart3;
  const shell = Object.entries(shellTokens).map(([k, v]) => `${k}: ${v} !important`).join('; ');
  tag.textContent = `html:root { ${block(false)}; } html.dark { ${block(true)}; }${shell ? ` html .dark { ${shell}; }` : ''}${componentCss ? ` ${componentCss}` : ''}`;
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
