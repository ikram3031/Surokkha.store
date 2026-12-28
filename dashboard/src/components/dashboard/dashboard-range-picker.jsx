import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Check, ChevronDown } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { RANGE_OPTIONS } from '@/lib/dashboard-range';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

// Returns the BD-local (+06:00) calendar date formatted as YYYY-MM-DD
const todayStr = () => {
  return new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
};

// Date range picker rendering a desktop dropdown or mobile bottom sheet with custom date inputs
export const DashboardRangePicker = ({ value, onChange }) => {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');

  const activeOption = RANGE_OPTIONS.find((o) => o.value === value.range) || RANGE_OPTIONS[1];
  const activeLabel = t(activeOption.key, activeOption.label);
  const isCustomValid = Boolean(draftFrom && draftTo && draftFrom <= draftTo);

  const handleRange = (range) => {
    if (range === 'custom') {
      const today = todayStr();
      onChange({ range, from: value.from || today, to: value.to || today });
      return;
    }
    onChange({ range });
  };

  const handleOpenSheet = () => {
    const today = todayStr();
    setDraftFrom(value.from || today);
    setDraftTo(value.to || today);
    setShowCustom(value.range === 'custom');
    setSheetOpen(true);
  };

  const handleMobileSelect = (range) => {
    if (range === 'custom') {
      const today = todayStr();
      setDraftFrom((prev) => prev || value.from || today);
      setDraftTo((prev) => prev || value.to || today);
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    setSheetOpen(false);
    onChange({ range });
  };

  const handleApplyCustom = () => {
    if (!isCustomValid) return;
    setSheetOpen(false);
    onChange({ range: 'custom', from: draftFrom, to: draftTo });
  };

  const handleCancelSheet = () => {
    setShowCustom(false);
    setSheetOpen(false);
  };

  if (isMobile) {
    return (
      <>
        <button
          type="button"
          onClick={handleOpenSheet}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-hair bg-raised px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{activeLabel}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent
            side="bottom"
            className="max-h-[90dvh] gap-0 rounded-t-[22px] border-hair bg-card p-0"
          >
            <SheetHeader className="border-b border-hair px-5 py-4">
              <SheetTitle className="text-base font-semibold text-foreground">
                {t('overview.date_range', 'Date range')}
              </SheetTitle>
            </SheetHeader>
            <div className="overflow-y-auto px-4 py-3 pb-6 space-y-1.5">
              {RANGE_OPTIONS.map((o) => {
                const isSelected = showCustom ? o.value === 'custom' : value.range === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => handleMobileSelect(o.value)}
                    className={cn(
                      'flex min-h-[48px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors',
                      isSelected
                        ? 'bg-primary/12 font-semibold text-primary'
                        : 'text-foreground hover:bg-muted/60'
                    )}
                  >
                    <span>{t(o.key, o.label)}</span>
                    {isSelected ? <Check className="size-4 shrink-0 text-primary" /> : null}
                  </button>
                );
              })}
              {showCustom ? (
                <div className="mt-3 space-y-3 rounded-2xl border border-hair bg-raised p-3.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1.5 text-xs font-medium text-quiet">
                      <span>{t('common.from', 'From')}</span>
                      <Input
                        type="date"
                        className="h-10 bg-background text-sm"
                        value={draftFrom}
                        max={draftTo || undefined}
                        onChange={(e) => setDraftFrom(e.target.value)}
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-medium text-quiet">
                      <span>{t('common.to', 'To')}</span>
                      <Input
                        type="date"
                        className="h-10 bg-background text-sm"
                        value={draftTo}
                        min={draftFrom || undefined}
                        onChange={(e) => setDraftTo(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleCancelSheet}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-destructive/40 bg-destructive/10 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/20"
                    >
                      {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={!isCustomValid}
                      onClick={handleApplyCustom}
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                    >
                      {t('common.apply', 'Apply')}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Select value={value.range} onValueChange={handleRange}>
        <SelectTrigger className="h-9 w-auto min-w-[155px] gap-2 rounded-xl border-hair bg-raised px-3 text-sm font-semibold text-foreground dark:bg-raised">
          <Calendar className="size-4 shrink-0 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RANGE_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{t(o.key, o.label)}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {value.range === 'custom' ? (
        <div className="flex items-center gap-2">
          <Input
            type="date"
            className="h-9 w-[140px] rounded-xl border-hair bg-raised text-sm dark:bg-raised"
            value={value.from || ''}
            max={value.to || undefined}
            onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })}
          />
          <span className="text-sm text-muted-foreground">–</span>
          <Input
            type="date"
            className="h-9 w-[140px] rounded-xl border-hair bg-raised text-sm dark:bg-raised"
            value={value.to || ''}
            min={value.from || undefined}
            onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })}
          />
        </div>
      ) : null}
    </div>
  );
};

export default DashboardRangePicker;
