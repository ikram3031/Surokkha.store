import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  GalleryHorizontal,
  Globe,
  HardDrive,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  Mail,
  Megaphone,
  Receipt,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Truck,
} from 'lucide-react';

import { clientConfig } from '@/clientConfig';
import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import {
  SecondaryMobileStrip,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Builds RBAC-filtered navigation sections and mobile links for the /settings workspace
const useSettingsNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const can = (key) => hasMenuAccess(user, key);

  const showSettings = can('settings');
  const showTemplates = clientConfig?.features?.templates !== false && can('settings.templates');
  const showUsers = can('users');

  const isCmsActive = pathname === '/settings/cms-content' || pathname === '/settings/cms-content/shop';
  const isSliderActive = pathname.startsWith('/settings/cms-content/slider');

  const businessItems =
    showSettings && can('settings.business')
      ? [
          {
            to: '/settings/business',
            active: pathname.startsWith('/settings/business') || pathname.startsWith('/settings/site-config'),
            icon: Building2,
            label: t('nav.general_settings', 'General Settings'),
          },
          {
            to: '/settings/white-label',
            active: pathname.startsWith('/settings/white-label'),
            icon: Globe,
            label: t('nav.white_label', 'White Label'),
          },
        ]
      : [];

  const contentItems = showSettings
    ? [
        can('settings.cms-content') && {
          to: '/settings/cms-content',
          active: isCmsActive,
          icon: ImageIcon,
          label: t('nav.cms_content', 'CMS Content'),
        },
        can('settings.cms-content') && {
          to: '/settings/cms-content/slider',
          active: isSliderActive,
          icon: GalleryHorizontal,
          label: t('nav.hero_slider', 'Hero Slider'),
        },
        can('settings.seo') && {
          to: '/settings/seo',
          active: pathname.startsWith('/settings/seo'),
          icon: Search,
          label: t('nav.general_seo', 'General & SEO'),
        },
        showTemplates && {
          to: '/settings/templates',
          active: pathname.startsWith('/settings/templates'),
          icon: Receipt,
          label: t('nav.templates', 'Invoice & Templates'),
        },
        can('settings.styles') && {
          to: '/settings/admin-view/styles',
          active: pathname.startsWith('/settings/admin-view/styles'),
          icon: Sparkles,
          label: t('nav.admin_view_styles', 'Admin View Styles'),
        },
      ].filter(Boolean)
    : [];

  const marketingItems = showSettings
    ? [
        can('settings.meta-pixel') && {
          to: '/settings/meta-pixel',
          active: pathname.startsWith('/settings/meta-pixel'),
          icon: Share2,
          label: t('nav.meta_pixel', 'Meta Pixel'),
        },
        clientConfig?.features?.tiktokPixel !== false &&
          can('settings.tiktok-pixel') && {
            to: '/settings/tiktok-pixel',
            active: pathname.startsWith('/settings/tiktok-pixel'),
            icon: Megaphone,
            label: t('nav.tiktok_pixel', 'TikTok Pixel'),
          },
        can('settings.landing-pages') && {
          to: '/settings/landing-pages',
          active: pathname.startsWith('/settings/landing-pages'),
          icon: LayoutTemplate,
          label: t('nav.landing_pages', 'Landing Pages'),
        },
      ].filter(Boolean)
    : [];

  const integrationItems = showSettings
    ? [
        can('settings.couriers') && {
          to: '/settings/couriers',
          active: pathname.startsWith('/settings/couriers'),
          icon: Truck,
          label: t('nav.couriers', 'Couriers'),
        },
        can('settings.pathao-courier') && {
          to: '/settings/pathao-courier',
          active: pathname.startsWith('/settings/pathao'),
          icon: Truck,
          label: t('nav.pathao_courier', 'Pathao Courier'),
        },
        can('settings.redx-courier') && {
          to: '/settings/redx-courier',
          active: pathname.startsWith('/settings/redx'),
          icon: Truck,
          label: t('nav.redx_courier', 'RedX Courier'),
        },
        can('settings.smtp') && {
          to: '/settings/smtp',
          active: pathname.startsWith('/settings/smtp'),
          icon: Mail,
          label: t('nav.email_server_setup', 'Mail (SMTP & IMAP)'),
        },
        can('settings.r2-storage') && {
          to: '/settings/r2-storage',
          active: pathname.startsWith('/settings/r2-storage'),
          icon: HardDrive,
          label: t('nav.r2_storage', 'R2 Storage'),
        },
        can('settings.r2-storage') && {
          to: '/settings/plexivia-sync',
          active: pathname.startsWith('/settings/plexivia-sync'),
          icon: Link2,
          label: t('nav.plexivia_sync', 'Plexivia Sync'),
        },
      ].filter(Boolean)
    : [];

  const teamItems = showUsers
    ? [
        {
          to: '/settings/users',
          active: pathname.startsWith('/settings/users'),
          icon: ShieldAlert,
          label: t('nav.system_users', 'System Users'),
        },
      ]
    : [];

  return {
    t,
    showSettings,
    showIntegrationsLabel: showSettings && can('settings.smtp'),
    showUsers,
    businessItems,
    contentItems,
    marketingItems,
    integrationItems,
    teamItems,
    mobileItems: [
      ...businessItems,
      ...contentItems,
      ...marketingItems,
      ...integrationItems,
      ...teamItems,
    ],
  };
};

// Renders the contextual secondary sidebar for the /settings Global HQ workspace
export const SettingsSidebar = ({ className = '' } = {}) => {
  const {
    t,
    showSettings,
    showIntegrationsLabel,
    showUsers,
    businessItems,
    contentItems,
    marketingItems,
    integrationItems,
    teamItems,
  } = useSettingsNav();

  const footer = (
    <div className="rounded-xl border border-sidebar-border bg-sidebar/80 p-3 space-y-1.5">
      <p className="text-[11px] font-medium text-muted-foreground leading-snug">
        Looking for storefront settings?
      </p>
      <Link
        to="/sites"
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        Open Sites Workspace →
      </Link>
    </div>
  );

  return (
    <SecondarySidebarShell
      eyebrow="Global HQ"
      title={t('settings.workspace', 'Settings')}
      subtitle="Business-wide configuration across all instances"
      footer={footer}
      className={className}
    >
      {showSettings && (
        <>
          {businessItems.length > 0 && (
            <>
              <SecondaryNavGroupLabel>{t('nav.business', 'Business')}</SecondaryNavGroupLabel>
              {businessItems.map((item) => (
                <SecondaryNavLink key={item.to} {...item} />
              ))}
            </>
          )}

          <SecondaryNavGroupLabel>{t('nav.content', 'Content')}</SecondaryNavGroupLabel>
          {contentItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}

          <SecondaryNavGroupLabel>{t('nav.marketing', 'Marketing')}</SecondaryNavGroupLabel>
          {marketingItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}

          {showIntegrationsLabel && (
            <SecondaryNavGroupLabel>{t('nav.integrations', 'Integrations')}</SecondaryNavGroupLabel>
          )}
          {integrationItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}
        </>
      )}

      {showUsers && (
        <>
          <SecondaryNavGroupLabel>{t('nav.team', 'Team')}</SecondaryNavGroupLabel>
          {teamItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}
        </>
      )}
    </SecondarySidebarShell>
  );
};

// Renders the horizontal mobile navigation strip for the /settings workspace
export const SettingsMobileStrip = () => {
  const { mobileItems } = useSettingsNav();

  return (
    <SecondaryMobileStrip
      items={mobileItems}
      action={
        <Link
          to="/sites"
          className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary whitespace-nowrap shrink-0"
        >
          Sites →
        </Link>
      }
    />
  );
};

export default SettingsSidebar;
