import { useStockItems } from '@/hooks/use-stock-items';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

// API/form extra links -> [{ stockItem: id, stockQty }], rows without an inventory item dropped
export const toExtraStockForm = (list) =>
  (Array.isArray(list) ? list : [])
    .map((l) => {
      const s = l?.stockItem;
      return { stockItem: s ? String(s._id || s.id || s) : null, stockQty: Math.max(1, Math.round(Number(l?.stockQty) || 1)) };
    })
    .filter((l) => l.stockItem);

const NONE = 'none';

// Picks the inventory piece a product/variant sells; "No link" means no stock is tracked for it
export const StockItemPicker = ({ value, onChange, className = 'w-full', disabled = false, noneLabel = 'No inventory link' }) => {
  const { data } = useStockItems({ status: 'active' });
  const items = useMemo(() => data?.data || [], [data]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const options = useMemo(() => {
    const base = [
      { value: NONE, label: noneLabel, searchText: noneLabel.toLowerCase() },
      ...items.map((s) => {
        const label = `${s.shortName}${s.name ? ` · ${s.name}` : ''} (${Number(s.quantity || 0)} ${s.unit || 'pcs'})`;
        return { value: s.id, label, searchText: `${s.shortName || ''} ${s.name || ''}`.toLowerCase() };
      }),
    ];
    if (value && !items.some((s) => s.id === value)) {
      base.push({ value, label: 'Linked item (inactive)', searchText: 'linked item inactive' });
    }
    return base;
  }, [items, noneLabel, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.value === NONE || o.searchText.includes(q));
  }, [options, query]);

  const selected = options.find((o) => o.value === (value || NONE)) || options[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [open]);

  // Selects an option and notifies the parent callback
  const handleSelect = (optValue) => {
    setOpen(false);
    onChange(optValue === NONE ? null : optValue, items.find((s) => s.id === optValue) || null);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-raised px-3 py-1.5 text-sm shadow-xs transition-colors hover:bg-muted/60 focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        <span className={`truncate text-left ${!value ? 'text-muted-foreground' : 'text-foreground'}`}>
          {selected?.label || noneLabel}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-1 w-full min-w-[260px] rounded-md border border-border bg-popover text-popover-foreground shadow-md">
          <div className="border-b border-border p-2">
            <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-raised px-2.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stock item..."
                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-destructive hover:text-destructive/80 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">
                No matching inventory items
              </div>
            ) : (
              filtered.map((o) => {
                const isSelected = o.value === (value || NONE);
                return (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => handleSelect(o.value)}
                    className={`flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer ${
                      isSelected ? 'bg-accent/60 font-medium text-foreground' : 'text-foreground'
                    }`}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// How many pieces of the linked inventory item one sale takes; pack buttons fill it in (1 Packet = 10)
export const StockQtyInput = ({ stockItemId, value, onChange, onCommit, disabled = false }) => {
  const { data } = useStockItems({ status: 'active' });
  const piece = (data?.data || []).find((s) => s.id === stockItemId);
  const packs = (piece?.packs || []).filter((p) => p.unitsPerPack > 1);
  const unit = piece?.unit || 'pcs';
  const [text, setText] = useState(String(value || 1));
  useEffect(() => setText(String(value || 1)), [value]);
  const commit = (v) => {
    const n = Math.max(1, Math.round(Number(v) || 1));
    setText(String(n));
    if (n !== Number(value || 1)) {
      onChange?.(n);
      onCommit?.(n);
    }
  };
  if (!stockItemId) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted-foreground">Each sale takes</span>
      <Input
        type="number"
        min={1}
        step={1}
        className="h-8 w-20"
        value={text}
        disabled={disabled}
        onChange={(e) => { setText(e.target.value); if (!onCommit && Number(e.target.value) >= 1) onChange?.(Math.round(Number(e.target.value))); }}
        onBlur={(e) => commit(e.target.value)}
      />
      <span className="text-xs text-muted-foreground">{unit}</span>
      {packs.map((p) => (
        <button
          key={p.label}
          type="button"
          disabled={disabled}
          onClick={() => commit(p.unitsPerPack)}
          className={`cursor-pointer rounded-full border px-2 py-0.5 text-[11px] ${Number(value) === p.unitsPerPack ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'}`}
        >
          1 {p.label} = {p.unitsPerPack}
        </button>
      ))}
    </div>
  );
};

// More inventory pieces one sale also takes, under the main link; the green + adds another row.
// qtyOnCommit: report piece counts only when the input is left (for pages that save on every change).
export const ExtraStockRows = ({ value = [], onChange, disabled = false, qtyOnCommit = false, pickerClassName = 'h-9 w-full bg-background sm:w-96' }) => {
  const rows = Array.isArray(value) ? value : [];
  const setRow = (i, patch) => onChange?.(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const removeRow = (i) => onChange?.(rows.filter((_, idx) => idx !== i));
  const addRow = () => onChange?.([...rows, { stockItem: null, stockQty: 1 }]);

  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="space-y-1.5 rounded-lg border border-dashed border-border p-2">
          <div className="flex items-center gap-2">
            <StockItemPicker
              className={pickerClassName}
              value={r.stockItem || null}
              noneLabel="Select inventory item"
              disabled={disabled}
              onChange={(id) => setRow(i, { stockItem: id })}
            />
            <button
              type="button"
              aria-label="Remove inventory item"
              title="Remove"
              disabled={disabled}
              onClick={() => removeRow(i)}
              className="shrink-0 cursor-pointer rounded-md bg-destructive/10 p-1.5 text-destructive hover:bg-destructive/20 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <StockQtyInput
            stockItemId={r.stockItem || null}
            value={r.stockQty || 1}
            disabled={disabled}
            {...(qtyOnCommit ? { onCommit: (n) => setRow(i, { stockQty: n }) } : { onChange: (n) => setRow(i, { stockQty: n }) })}
          />
        </div>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={addRow}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        <Plus className="h-3.5 w-3.5" /> Add inventory item
      </button>
    </div>
  );
};

export default StockItemPicker;
