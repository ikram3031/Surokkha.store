import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PageView } from '../../types';

export interface BreadcrumbItem {
  label: string;
  page?: PageView;
  category?: string;
}

interface PageHeaderProps {
  title: string;
  kicker?: string;
  subtitle?: string;
  breadcrumbs: BreadcrumbItem[];
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  kicker,
  subtitle,
  breadcrumbs,
}) => {
  const navigateTo = useStore((state) => state.navigateTo);

  return (
    <section className="w-full bg-plexivia-surface border-b border-plexivia-border py-8 sm:py-11">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Centered Breadcrumb */}
        <nav
          className="flex items-center justify-center flex-wrap gap-1.5 text-xs text-plexivia-muted mb-3"
          aria-label="Breadcrumb"
        >
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.label}-${index}`}>
                {index > 0 && <ChevronRight className="w-3.5 h-3.5 text-plexivia-muted/60" />}
                {crumb.page && !isLast ? (
                  <button
                    type="button"
                    onClick={() => navigateTo(crumb.page!, undefined, crumb.category)}
                    className="hover:text-plexivia-cyan transition-colors cursor-pointer"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span
                    className={
                      isLast
                        ? 'text-plexivia-cyan font-semibold truncate max-w-[220px]'
                        : 'text-plexivia-muted'
                    }
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Centered Kicker */}
        {kicker && (
          <span className="block text-[11px] uppercase tracking-[0.22em] text-plexivia-cyan font-bold mb-1.5">
            {kicker}
          </span>
        )}

        {/* Centered Title */}
        <h1 className="text-2xl sm:text-4xl font-black text-plexivia-white tracking-tight font-['Space_Grotesk'] text-balance">
          {title}
        </h1>

        {/* Optional Centered Subtitle */}
        {subtitle && (
          <p className="text-xs sm:text-sm text-plexivia-muted mt-2 max-w-xl mx-auto">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
};
