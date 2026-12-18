import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Navigation, Search, X } from 'lucide-react';
import { API_BASE_URL, getTenantHeaders } from '../../services/api';
import { DISTRICT_BN, DISTRICT_THANAS, ThanaEntry } from '../../data/districts';
import { registerThanaCharges } from '../../utils/deliveryCharge';

const thanaCache: Record<string, string[]> = {};

// Loads thana/upazila options for a district from backend API with bundled fallback
export const useThanas = (district: string) => {
  const [state, setState] = useState<{ options: string[]; loading: boolean }>({
    options: [],
    loading: false,
  });

  useEffect(() => {
    if (!district) {
      setState({ options: [], loading: false });
      return;
    }
    const apiDistrict = district === 'Cumilla' ? 'Comilla' : district;
    if (thanaCache[district]) {
      setState({ options: thanaCache[district], loading: false });
      return;
    }

    let cancelled = false;
    const fallback = (DISTRICT_THANAS[district] || []).map((t) => t.name);
    setState({ options: fallback, loading: true });

    const cleanBase = API_BASE_URL.replace(/\/$/, '');
    fetch(`${cleanBase}/api/v1/locations/districts/${encodeURIComponent(apiDistrict)}/thanas`, {
      headers: getTenantHeaders(),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data)) {
          registerThanaCharges(district, json.data as ThanaEntry[]);
        }
        const names = Array.isArray(json?.data)
          ? json.data.map((t: ThanaEntry) => t.name).filter(Boolean)
          : [];
        const options = names.length > 0 ? names : fallback;
        if (options.length > 0) thanaCache[district] = options;
        if (!cancelled) setState({ options, loading: false });
      })
      .catch(() => {
        if (!cancelled) setState({ options: fallback, loading: false });
      });

    return () => {
      cancelled = true;
    };
  }, [district]);

  return state;
};

interface LocationSelectProps {
  id: string;
  value: string;
  options: string[];
  onSelect: (val: string) => void;
  placeholder: string;
  disabled?: boolean;
  emptyText?: string;
  iconType?: 'district' | 'thana';
  searchPlaceholder?: string;
}

// Searchable location dropdown supporting both English and Bangla district names
export const LocationSelect: React.FC<LocationSelectProps> = ({
  id,
  value,
  options,
  onSelect,
  placeholder,
  disabled = false,
  emptyText = 'No matching results',
  iconType = 'district',
  searchPlaceholder = 'Search... (English or বাংলা)',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? options.filter((o) => o.toLowerCase().includes(q) || (DISTRICT_BN[o] || '').includes(q))
    : options;

  const formatOption = (opt: string) => (DISTRICT_BN[opt] ? `${opt} (${DISTRICT_BN[opt]})` : opt);

  useEffect(() => {
    if (!isOpen) return;
    const idx = Math.max(0, options.indexOf(value));
    setActive(idx);
    requestAnimationFrame(() => {
      if (window.matchMedia?.('(pointer: fine)').matches) {
        searchRef.current?.focus({ preventScroll: true });
      }
    });
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [isOpen, options, value]);

  const handlePick = (opt: string) => {
    onSelect(opt);
    setIsOpen(false);
    setQuery('');
  };

  const Icon = iconType === 'thana' ? Navigation : MapPin;

  return (
    <div ref={rootRef} className="relative">
      <div
        id={id}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((o) => !o)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((o) => !o);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        className={`w-full flex items-center justify-between gap-2 bg-plexivia-card border ${
          isOpen ? 'border-plexivia-cyan' : 'border-plexivia-border-light'
        } rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-plexivia-cyan/60'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon className="w-4 h-4 text-plexivia-muted shrink-0" />
          <span className={`truncate ${value ? 'text-plexivia-white font-medium' : 'text-plexivia-muted'}`}>
            {value ? formatOption(value) : placeholder}
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect('');
              }}
              aria-label={`Clear ${placeholder}`}
              className="p-0.5 rounded hover:bg-plexivia-border text-plexivia-muted hover:text-plexivia-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            className={`w-4 h-4 text-plexivia-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </span>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl bg-plexivia-dark border border-plexivia-border-light shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-plexivia-border flex items-center gap-2 bg-plexivia-surface">
            <Search className="w-3.5 h-3.5 text-plexivia-muted shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActive((i) => Math.min(filtered.length - 1, i + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActive((i) => Math.max(0, i - 1));
                } else if (e.key === 'Enter' && filtered[active]) {
                  e.preventDefault();
                  handlePick(filtered[active]);
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-plexivia-white placeholder-plexivia-muted focus:outline-none"
            />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3.5 py-2.5 text-xs text-plexivia-muted text-center">{emptyText}</li>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt === value;
                return (
                  <li
                    key={opt}
                    onClick={() => handlePick(opt)}
                    className={`px-3.5 py-2 text-xs cursor-pointer transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-plexivia-cyan/20 text-plexivia-cyan font-semibold'
                        : idx === active
                        ? 'bg-plexivia-surface text-plexivia-white'
                        : 'text-plexivia-white/90 hover:bg-plexivia-surface'
                    }`}
                  >
                    <span>{formatOption(opt)}</span>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
