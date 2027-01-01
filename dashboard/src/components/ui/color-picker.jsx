import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const HEX_RX = /^#[0-9a-f]{6}$/i;

const QUICK_SWATCHES = [
  '#0A5E61',
  '#0C7C7B',
  '#132B47',
  '#125A45',
  '#194575',
  '#c5a059',
  '#2563eb',
  '#059669',
  '#e11d48',
  '#ea580c',
  '#7c3aed',
  '#111827',
];

// Validates a 6-digit hexadecimal color string
const isHex = (val) => HEX_RX.test(String(val || '').trim());

// Converts 0..255 channel to 2-digit uppercase hex
const toHexByte = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();

// Converts #RRGGBB hex string into HSV components
const hexToHsv = (hex) => {
  const clean = isHex(hex) ? hex.trim() : '#0A5E61';
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
};

// Converts HSV components into an uppercase #RRGGBB hex string
const hsvToHex = (h, s, v) => {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const vn = Math.max(0, Math.min(100, v)) / 100;
  const c = vn * sn;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const m = vn - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hp >= 0 && hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp >= 1 && hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp >= 2 && hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp >= 3 && hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp >= 4 && hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return `#${toHexByte((r1 + m) * 255)}${toHexByte((g1 + m) * 255)}${toHexByte((b1 + m) * 255)}`;
};

// Formats a hex string as decimal R, G, B summary text
const hexToRgbLabel = (hex) => {
  const clean = isHex(hex) ? hex.trim() : '#0A5E61';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
};

// Interactive hex-first color picker popover rendered in React DOM without native OS RGB dialogs
export const ColorPicker = ({
  value,
  onChange,
  fallback = '#0A5E61',
  ariaLabel = 'Pick color',
  presets = QUICK_SWATCHES,
  className = '',
  swatchClassName = '',
}) => {
  const activeHex = isHex(value) ? String(value).trim().toUpperCase() : fallback;
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(activeHex);
  const [hsv, setHsv] = useState(() => hexToHsv(activeHex));
  const satRef = useRef(null);
  const hueRef = useRef(null);

  useEffect(() => {
    setHexDraft(activeHex);
    setHsv(hexToHsv(activeHex));
  }, [activeHex]);

  // Emits an updated hex string from current HSV coordinates
  const commitHsv = useCallback(
    (nextH, nextS, nextV) => {
      const nextHex = hsvToHex(nextH, nextS, nextV);
      setHsv({ h: nextH, s: nextS, v: nextV });
      setHexDraft(nextHex);
      onChange?.(nextHex);
    },
    [onChange]
  );

  // Tracks pointer coordinates across the 2D saturation-brightness square
  const bindSatDrag = (e) => {
    e.preventDefault();
    const el = satRef.current;
    if (!el) return;
    const applyPoint = (clientX, clientY) => {
      const rect = el.getBoundingClientRect();
      const sx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))) * 100;
      const vy = (1 - Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)))) * 100;
      commitHsv(hsv.h, sx, vy);
    };
    applyPoint(e.clientX, e.clientY);
    const onMove = (ev) => applyPoint(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Tracks pointer horizontal coordinate along the hue spectrum bar
  const bindHueDrag = (e) => {
    e.preventDefault();
    const el = hueRef.current;
    if (!el) return;
    const applyHue = (clientX) => {
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      commitHsv(ratio * 359.9, hsv.s, hsv.v);
    };
    applyHue(e.clientX);
    const onMove = (ev) => applyHue(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Parses typed hexadecimal input and updates the picker immediately when 6 hex digits are valid
  const handleHexInput = (raw) => {
    let cleaned = String(raw || '').trim().toUpperCase().replace(/[^#0-9A-F]/g, '');
    if (cleaned && !cleaned.startsWith('#')) cleaned = `#${cleaned}`;
    cleaned = cleaned.slice(0, 7);
    setHexDraft(cleaned);
    if (isHex(cleaned)) {
      setHsv(hexToHsv(cleaned));
      onChange?.(cleaned);
    }
  };

  const hueColor = hsvToHex(hsv.h, 100, 100);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={ariaLabel}
            className={cn(
              'inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-lg border border-input bg-card p-1 shadow-2xs transition-all hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer',
              className
            )}
          >
            <span
              className={cn('h-full w-full rounded-[5px] border border-black/15 dark:border-white/15', swatchClassName)}
              style={{ backgroundColor: activeHex }}
            />
          </button>
        }
      />
      <PopoverContent align="start" sideOffset={6} className="w-68 p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Hexadecimal Color
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setOpen(false)}
            className="h-6 w-6 text-destructive hover:bg-destructive/15 cursor-pointer"
            aria-label="Close color picker"
          >
            <X className="size-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="size-8 shrink-0 rounded-md border border-border shadow-2xs"
            style={{ backgroundColor: activeHex }}
          />
          <Input
            value={hexDraft}
            onChange={(e) => handleHexInput(e.target.value)}
            placeholder="#0A5E61"
            maxLength={7}
            className="h-8 font-mono text-xs uppercase tracking-wider"
            aria-label="Hexadecimal color code"
          />
        </div>

        <div
          ref={satRef}
          onPointerDown={bindSatDrag}
          className="relative h-36 w-full rounded-lg border border-border overflow-hidden touch-none select-none cursor-crosshair"
          style={{ backgroundColor: hueColor }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
          <span
            className="pointer-events-none absolute size-3.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
            style={{ left: `${hsv.s}%`, bottom: `${hsv.v}%` }}
          />
        </div>

        <div
          ref={hueRef}
          onPointerDown={bindHueDrag}
          className="relative h-3.5 w-full rounded-full border border-border touch-none select-none cursor-pointer"
          style={{
            background:
              'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
          }}
        >
          <span
            className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-transparent shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
            style={{ left: `${(hsv.h / 360) * 100}%`, backgroundColor: hueColor }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((swatch) => {
            const selected = activeHex.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                onClick={() => handleHexInput(swatch)}
                title={swatch}
                className={cn(
                  'relative flex size-5 items-center justify-center rounded-md border transition-transform hover:scale-110 cursor-pointer',
                  selected ? 'ring-2 ring-primary ring-offset-1 border-white' : 'border-black/15 dark:border-white/15'
                )}
                style={{ backgroundColor: swatch }}
              >
                {selected && <Check className="size-3 text-white drop-shadow" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/60 text-[10px] font-mono text-muted-foreground">
          <span>HEX {activeHex}</span>
          <span>RGB {hexToRgbLabel(activeHex)}</span>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ColorPicker;
