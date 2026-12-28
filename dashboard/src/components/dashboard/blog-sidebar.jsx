import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRightLeft,
  FileText,
  Folder,
  Gauge,
  Heading,
  KeyRound,
  LayoutDashboard,
  Map,
  MessageSquare,
  Newspaper,
  PlusCircle,
  ScanSearch,
  Search,
  Share2,
  Tag,
} from 'lucide-react';

import {
  SecondaryMobileStrip,
  SecondaryNavAccordion,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Builds editorial and SEO navigation groups and mobile links for the /blog workspace
export const useBlogNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const activeGroup =
    pathname.startsWith('/blog/seo/meta') ||
    pathname.startsWith('/blog/seo/social') ||
    pathname.startsWith('/blog/seo/keywords')
      ? 'optimize'
      : pathname.startsWith('/blog/seo/sitemap') || pathname.startsWith('/blog/seo/redirects')
        ? 'technical'
        : null;

  const contentItems = [
    {
      to: '/blog',
      active: pathname === '/blog',
      icon: LayoutDashboard,
      label: t('blog.overview', 'Overview'),
    },
    {
      to: '/blog/posts',
      active: pathname === '/blog/posts' || (pathname.startsWith('/blog/posts/') && pathname !== '/blog/posts/new'),
      icon: FileText,
      label: t('blog.all_posts', 'All Posts'),
    },
    {
      to: '/blog/posts/new',
      active: pathname === '/blog/posts/new',
      icon: PlusCircle,
      label: t('blog.new_post', 'New Post'),
    },
    {
      to: '/blog/categories',
      active: pathname.startsWith('/blog/categories'),
      icon: Folder,
      label: t('blog.categories', 'Categories'),
    },
    {
      to: '/blog/tags',
      active: pathname.startsWith('/blog/tags'),
      icon: Tag,
      label: t('blog.tags', 'Tags'),
    },
    {
      to: '/blog/comments',
      active: pathname.startsWith('/blog/comments'),
      icon: MessageSquare,
      label: t('blog.comments', 'Comments'),
    },
  ];

  const seoItems = [
    {
      to: '/blog/seo',
      active: pathname === '/blog/seo',
      icon: Gauge,
      label: t('blog.seo_overview', 'SEO Overview'),
    },
    {
      to: '/blog/seo/audit',
      active: pathname.startsWith('/blog/seo/audit'),
      icon: ScanSearch,
      label: t('blog.site_audit', 'Site Audit'),
    },
  ];

  const optimizeItems = [
    {
      to: '/blog/seo/meta',
      active: pathname.startsWith('/blog/seo/meta'),
      icon: Heading,
      label: t('blog.meta_titles', 'Meta & Titles'),
    },
    {
      to: '/blog/seo/social',
      active: pathname.startsWith('/blog/seo/social'),
      icon: Share2,
      label: t('blog.social_schema', 'Social & Schema'),
    },
    {
      to: '/blog/seo/keywords',
      active: pathname.startsWith('/blog/seo/keywords'),
      icon: KeyRound,
      label: t('blog.keywords', 'Keywords'),
    },
  ];

  const technicalItems = [
    {
      to: '/blog/seo/sitemap',
      active: pathname.startsWith('/blog/seo/sitemap'),
      icon: Map,
      label: t('blog.sitemap_robots', 'Sitemap & Robots'),
    },
    {
      to: '/blog/seo/redirects',
      active: pathname.startsWith('/blog/seo/redirects'),
      icon: ArrowRightLeft,
      label: t('blog.redirects', 'Redirects & 404s'),
    },
  ];

  return {
    t,
    activeGroup,
    contentItems,
    seoItems,
    optimizeItems,
    technicalItems,
    mobileItems: [...contentItems, ...seoItems, ...optimizeItems, ...technicalItems],
  };
};

// Renders the contextual secondary sidebar for the /blog Editorial workspace
export const BlogSidebar = ({ className = '' } = {}) => {
  const { t, activeGroup, contentItems, seoItems, optimizeItems, technicalItems } = useBlogNav();
  const [openMenu, setOpenMenu] = useState(activeGroup);

  useEffect(() => {
    if (activeGroup) setOpenMenu(activeGroup);
  }, [activeGroup]);

  const toggleMenu = (key) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  return (
    <SecondarySidebarShell
      eyebrow="Editorial"
      title={t('blog.workspace', 'Blog & SEO')}
      subtitle="Posts, categories & technical SEO"
      className={className}
    >
      <SecondaryNavGroupLabel>{t('blog.group_content', 'Content')}</SecondaryNavGroupLabel>
      {contentItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}

      <SecondaryNavGroupLabel>{t('blog.group_seo', 'SEO')}</SecondaryNavGroupLabel>
      {seoItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}

      <SecondaryNavAccordion
        id="optimize"
        icon={Search}
        label={t('blog.optimize', 'Optimize')}
        active={activeGroup === 'optimize'}
        open={openMenu === 'optimize'}
        onToggle={toggleMenu}
      >
        {optimizeItems.map((item) => (
          <SecondaryNavLink key={item.to} {...item} />
        ))}
      </SecondaryNavAccordion>

      <SecondaryNavAccordion
        id="technical"
        icon={Newspaper}
        label={t('blog.technical', 'Technical')}
        active={activeGroup === 'technical'}
        open={openMenu === 'technical'}
        onToggle={toggleMenu}
      >
        {technicalItems.map((item) => (
          <SecondaryNavLink key={item.to} {...item} />
        ))}
      </SecondaryNavAccordion>
    </SecondarySidebarShell>
  );
};

// Renders the horizontal mobile navigation strip for the /blog workspace
export const BlogMobileStrip = () => {
  const { mobileItems } = useBlogNav();
  return <SecondaryMobileStrip items={mobileItems} />;
};

export default BlogSidebar;
