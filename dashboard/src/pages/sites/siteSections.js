import {
  Database,
  FileSpreadsheet,
  GalleryHorizontal,
  Globe,
  Palette,
  Phone,
  Search,
  Share2,
} from 'lucide-react';

export const SITE_SECTIONS = [
  { key: 'general', label: 'General & Domain', icon: Globe },
  { key: 'branding', label: 'Branding & Theme', icon: Palette },
  { key: 'contact', label: 'Contact & Social', icon: Phone },
  { key: 'cms', label: 'CMS & Hero Slider', icon: GalleryHorizontal },
  { key: 'seo', label: 'SEO', icon: Search },
  { key: 'pixels', label: 'Pixels & Tracking', icon: Share2 },
  { key: 'meta-catalog', label: 'Meta Catalog', icon: FileSpreadsheet },
  { key: 'instance', label: 'Instance Config', icon: Database },
];
