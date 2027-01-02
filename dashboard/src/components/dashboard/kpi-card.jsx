import { useTranslation } from 'react-i18next';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useMotionSettings } from '@/components/motion/useMotionSettings';

const HERO_CURVE_PATHS = Array.from(
  { length: 32 },
  (_, i) => `M ${148 + i * 5} 180 C ${325 + i * 4} 100 ${158 + i * 7} 20 ${355 + i * 3} -35`
);

// Formats KPI display values with dimmed trailing decimal digits on currency figures
const renderMetricValue = (value) => {
  if (typeof value !== 'string') return value;
  const dotIndex = value.lastIndexOf('.');
  if (dotIndex === -1) return value;
  const whole = value.slice(0, dotIndex);
  const decimals = value.slice(dotIndex);
  return (
    <>
      {whole}
      <span className="text-[0.68em] opacity-70">{decimals}</span>
    </>
  );
};

// Renders either the hero revenue card or a tinted metric tile using theme tokens
export const KpiCard = ({
  variant = 'metric',
  title,
  value,
  icon: Icon,
  trend,
  trendDirection,
  subtext,
  tone = 'var(--primary)',
  className,
}) => {
  const { t } = useTranslation();
  const { isEnabled, shouldAnimate, presetConfig } = useMotionSettings();
  const microActive = isEnabled('microInteractions') && shouldAnimate;
  const cleanTrend = String(trend ?? '0.0').trim().replace(/^[+-]+/, '').replace(/%$/, '');
  const sign = trendDirection === 'up' ? '+' : trendDirection === 'down' ? '-' : '';
  const TrendIcon = trendDirection === 'down' ? ArrowDownRight : ArrowUpRight;
  const trendLabel = subtext || t('overview.growth', 'vs last period');

  if (variant === 'hero') {
    return (
      <motion.section
        whileHover={microActive ? { y: -2, transition: presetConfig.spring } : undefined}
        whileTap={microActive ? { scale: 0.99 } : undefined}
        className={cn(
          'relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[21px] p-[19px] text-primary-foreground sm:p-6',
          className
        )}
        style={{
          background:
            'linear-gradient(118deg, color-mix(in oklab, var(--primary) 78%, var(--background)), var(--primary) 64%, color-mix(in oklab, var(--primary) 82%, var(--foreground)))',
        }}
      >
        <svg
          viewBox="0 0 360 150"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-current opacity-25"
        >
          <g fill="none" stroke="currentColor" strokeWidth="0.85">
            {HERO_CURVE_PATHS.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </g>
        </svg>
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          <div className="mt-1.5 mb-3.5 text-[clamp(30px,8vw,36px)] font-bold leading-[1.15] tracking-[-0.04em] tabular-nums">
            {renderMetricValue(value)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-foreground px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
            <TrendIcon className="size-3.5 shrink-0 stroke-[2.4]" />
            {sign}{cleanTrend}%
          </span>
          <span className="text-xs font-medium opacity-80">{trendLabel}</span>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.article
      whileHover={microActive ? { y: -2, transition: presetConfig.spring } : undefined}
      whileTap={microActive ? { scale: 0.985 } : undefined}
      className={cn(
        'flex h-full min-w-0 flex-col justify-between rounded-2xl p-2.5 sm:p-4 transition-colors',
        className
      )}
      style={{
        '--tone': tone,
        background:
          'linear-gradient(145deg, color-mix(in oklab, var(--tone) 12%, transparent), transparent 78%), var(--raised)',
        border: '1px solid color-mix(in oklab, var(--tone) 20%, var(--hair))',
      }}
    >
      <div
        className="mb-2.5 sm:mb-3 flex items-center justify-between gap-1"
        style={{ color: 'var(--tone)' }}
      >
        <span
          className="grid size-7 sm:size-8 shrink-0 place-items-center rounded-[9px]"
          style={{ background: 'color-mix(in oklab, var(--tone) 14%, transparent)' }}
        >
          {Icon ? <Icon className="size-4" /> : null}
        </span>
        <span
          title={`${sign}${cleanTrend}% ${trendLabel}`}
          className={cn(
            'inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-semibold tabular-nums',
            trendDirection === 'down' && 'text-destructive'
          )}
        >
          <TrendIcon className="size-3 shrink-0 stroke-[2.4]" />
          {trendDirection === 'down' ? '-' : ''}{cleanTrend}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="truncate text-[10.5px] min-[380px]:text-[11px] sm:text-xs font-medium tracking-tight text-quiet">
          {title}
        </p>
        <div className="mt-1 text-[clamp(16px,4.5vw,23px)] font-bold leading-tight tracking-tight tabular-nums text-foreground sm:text-2xl">
          {renderMetricValue(value)}
        </div>
      </div>
    </motion.article>
  );
};
