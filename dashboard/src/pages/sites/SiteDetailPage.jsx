import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/ui/page-header';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  X,
  Zap,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { getStorefrontApiBaseUrl, resolveImageUrl } from '@/lib/api-client';
import { useSitesData } from './useSitesData';
import { SITE_SECTIONS } from './siteSections';
import {
  BRANDING_SLOTS,
  CATALOG_COLLECTION_OPTIONS,
  FONT_OPTIONS,
  buildJournalCmsForm,
  createEmptySlide,
  createEmptyTrustItem,
  getBrandInitials,
  toSafePickerHex,
} from './siteUtils';
import { toast } from 'sonner';

const MAX_HEADER_PROMOS = 10;
const EMPTY_PROMO_LINE = { text: '', link: '' };

const THEME_COLOR_FIELDS = [
  { key: 'primary', label: 'Primary Accent', fallback: '#58c1c3' },
  { key: 'accent', label: 'Secondary / Accent', fallback: '#97cc6f' },
  { key: 'bgDark', label: 'Background Dark', fallback: '#0c1618' },
  { key: 'surface', label: 'Surface', fallback: '#122225' },
  { key: 'card', label: 'Card Surface', fallback: '#15272b' },
  { key: 'border', label: 'Border', fallback: '#1e373d' },
  { key: 'text', label: 'Primary Text', fallback: '#f5f7f7' },
  { key: 'muted', label: 'Muted Text', fallback: '#94afb5' },
];

const JOURNAL_TABS = [
  { key: 'hero', label: 'Hero' },
  { key: 'trust', label: 'Trust Items' },
  { key: 'sections', label: 'Sections & Newsletter' },
  { key: 'about', label: 'About' },
  { key: 'privacy', label: 'Privacy' },
  { key: 'contact', label: 'Contact' },
];

const JOURNAL_HERO_FIELDS = [
  { label: 'Brand Tagline', enKey: 'brandTaglineEn', bnKey: 'brandTaglineBn' },
  { label: 'Hero Eyebrow', enKey: 'heroEyebrowEn', bnKey: 'heroEyebrowBn' },
  { label: 'Hero Title (Before Accent)', enKey: 'heroTitleBeforeEn', bnKey: 'heroTitleBeforeBn' },
  { label: 'Hero Title (Accent Word)', enKey: 'heroTitleAccentEn', bnKey: 'heroTitleAccentBn' },
  { label: 'Hero Title (After Accent)', enKey: 'heroTitleAfterEn', bnKey: 'heroTitleAfterBn' },
  { label: 'Hero Copy', enKey: 'heroCopyEn', bnKey: 'heroCopyBn', multiline: true },
  { label: 'Hero Primary CTA', enKey: 'heroPrimaryCtaEn', bnKey: 'heroPrimaryCtaBn' },
  { label: 'Hero Secondary CTA', enKey: 'heroSecondaryCtaEn', bnKey: 'heroSecondaryCtaBn' },
  { label: 'Hero Note Lead', enKey: 'heroNoteLeadEn', bnKey: 'heroNoteLeadBn' },
  { label: 'Hero Note Tail', enKey: 'heroNoteTailEn', bnKey: 'heroNoteTailBn' },
  { label: 'Hero Artwork Label Eyebrow', enKey: 'heroLabelEyebrowEn', bnKey: 'heroLabelEyebrowBn' },
  { label: 'Hero Artwork Label Title', enKey: 'heroLabelTitleEn', bnKey: 'heroLabelTitleBn' },
];

const JOURNAL_SECTION_FIELDS = [
  { label: 'Featured Eyebrow', enKey: 'featuredEyebrowEn', bnKey: 'featuredEyebrowBn' },
  { label: 'Featured Heading', enKey: 'featuredHeadingEn', bnKey: 'featuredHeadingBn' },
  { label: 'Featured Intro', enKey: 'featuredIntroEn', bnKey: 'featuredIntroBn', multiline: true },
  { label: 'Browse Eyebrow', enKey: 'browseEyebrowEn', bnKey: 'browseEyebrowBn' },
  { label: 'Browse Heading', enKey: 'browseHeadingEn', bnKey: 'browseHeadingBn' },
  { label: 'Newsletter Eyebrow', enKey: 'newsletterEyebrowEn', bnKey: 'newsletterEyebrowBn' },
  { label: 'Newsletter Heading', enKey: 'newsletterHeadingEn', bnKey: 'newsletterHeadingBn' },
  { label: 'Newsletter Copy', enKey: 'newsletterCopyEn', bnKey: 'newsletterCopyBn', multiline: true },
];

const JOURNAL_ABOUT_FIELDS = [
  { label: 'Eyebrow', enKey: 'eyebrowEn', bnKey: 'eyebrowBn' },
  { label: 'Heading', enKey: 'headingEn', bnKey: 'headingBn' },
  { label: 'Intro', enKey: 'introEn', bnKey: 'introBn', multiline: true },
  { label: 'Why We Write Heading', enKey: 'whyHeadingEn', bnKey: 'whyHeadingBn' },
  { label: 'Why We Write Body', enKey: 'whyBodyEn', bnKey: 'whyBodyBn', multiline: true },
  { label: 'Our Standard Heading', enKey: 'standardHeadingEn', bnKey: 'standardHeadingBn' },
  { label: 'Our Standard Body', enKey: 'standardBodyEn', bnKey: 'standardBodyBn', multiline: true },
];

const JOURNAL_PRIVACY_FIELDS = [
  { label: 'Eyebrow', enKey: 'eyebrowEn', bnKey: 'eyebrowBn' },
  { label: 'Heading', enKey: 'headingEn', bnKey: 'headingBn' },
  { label: 'Intro', enKey: 'introEn', bnKey: 'introBn', multiline: true },
  { label: 'What We Collect Heading', enKey: 'collectHeadingEn', bnKey: 'collectHeadingBn' },
  { label: 'What We Collect Body', enKey: 'collectBodyEn', bnKey: 'collectBodyBn', multiline: true },
  { label: 'What We Do Not Do Heading', enKey: 'notDoHeadingEn', bnKey: 'notDoHeadingBn' },
  { label: 'What We Do Not Do Body', enKey: 'notDoBodyEn', bnKey: 'notDoBodyBn', multiline: true },
  { label: 'Questions Heading', enKey: 'questionsHeadingEn', bnKey: 'questionsHeadingBn' },
  { label: 'Questions Prefix', enKey: 'questionsBeforeEn', bnKey: 'questionsBeforeBn' },
  { label: 'Questions Suffix', enKey: 'questionsAfterEn', bnKey: 'questionsAfterBn' },
];

const JOURNAL_CONTACT_FIELDS = [
  { label: 'Eyebrow', enKey: 'eyebrowEn', bnKey: 'eyebrowBn' },
  { label: 'Heading', enKey: 'headingEn', bnKey: 'headingBn' },
  { label: 'Intro', enKey: 'introEn', bnKey: 'introBn', multiline: true },
  { label: 'Box Heading', enKey: 'boxHeadingEn', bnKey: 'boxHeadingBn' },
  { label: 'Send Email CTA', enKey: 'sendCtaEn', bnKey: 'sendCtaBn' },
  { label: 'Store Support Note', enKey: 'storeNoteEn', bnKey: 'storeNoteBn', multiline: true },
];

// Renders a paired English and Bangla input or textarea row for the journal CMS
const BilingualFieldRow = ({ label, enValue, bnValue, onEnChange, onBnChange, multiline = false }) => {
  const Control = multiline ? Textarea : Input;
  const controlProps = multiline ? { rows: 2, className: 'bg-card' } : { className: 'bg-card' };
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="space-y-1">
        <Label className="text-[11px] font-semibold text-muted-foreground">{label} (EN)</Label>
        <Control value={enValue} onChange={(e) => onEnChange(e.target.value)} {...controlProps} />
      </div>
      <div className="space-y-1">
        <Label className="text-[11px] font-semibold text-muted-foreground">{label} (বাংলা)</Label>
        <Control value={bnValue} onChange={(e) => onBnChange(e.target.value)} {...controlProps} />
      </div>
    </div>
  );
};

// Builds editable header promo rows from structured headerPromos or legacy announcement text
const buildHeaderPromos = (cms) => {
  if (Array.isArray(cms?.headerPromos) && cms.headerPromos.length > 0) {
    return cms.headerPromos.map((item) => ({
      text: String(item?.text || ''),
      link: String(item?.link || ''),
    }));
  }
  const legacyList =
    Array.isArray(cms?.promoMessages) && cms.promoMessages.length > 0
      ? cms.promoMessages
      : String(cms?.announcement || '')
          .split(/[·|\n]/)
          .map((item) => item.trim())
          .filter(Boolean);
  if (legacyList.length > 0) {
    return legacyList.map((text) => ({ text: String(text || ''), link: '' }));
  }
  return [{ ...EMPTY_PROMO_LINE }];
};

// Converts a site document into the editable section form state
const buildSiteForm = (site) => {
  const slug = site?.slug || '';
  const domain = site?.domain || '';
  const colors = site?.theme?.colors || {};
  return {
    name: site?.name || '',
    domain,
    slug,
    status: site?.status === 'inactive' ? 'inactive' : 'active',
    orderPrefix: site?.orderPrefix || '',
    catalogCollection: ['products', 'store_products', 'plexi_products', 'items'].includes(site?.catalogCollection)
      ? site.catalogCollection
      : 'items',
    branding: {
      primaryLogo: site?.branding?.primaryLogo || '',
      darkLogo: site?.branding?.darkLogo || '',
      invoiceLogo: site?.branding?.invoiceLogo || '',
      favicon: site?.branding?.favicon || '',
    },
    theme: {
      colors: {
        primary: colors.primary || '#58c1c3',
        accent: colors.accent || '#97cc6f',
        bgDark: colors.bgDark || '#0c1618',
        surface: colors.surface || '#122225',
        card: colors.card || '#15272b',
        border: colors.border || '#1e373d',
        borderLight: colors.borderLight || '#284a52',
        text: colors.text || '#f5f7f7',
        muted: colors.muted || '#94afb5',
      },
      fontDisplay: site?.theme?.fontDisplay || 'Space Grotesk',
      fontSans: site?.theme?.fontSans || 'Plus Jakarta Sans',
      themeColor: site?.theme?.themeColor || '#0c1618',
    },
    contact: {
      phone: site?.contact?.phone || '',
      email: site?.contact?.email || '',
      whatsappNumber: site?.contact?.whatsappNumber || '',
      whatsappDefaultMessage: site?.contact?.whatsappDefaultMessage || '',
      address: site?.contact?.address || '',
      facebookUrl: site?.contact?.facebookUrl || '',
      instagramUrl: site?.contact?.instagramUrl || '',
    },
    cms: {
      announcement: site?.cms?.announcement || '',
      headerPromos: buildHeaderPromos(site?.cms),
      copyright: site?.cms?.copyright || '',
      copyrightBn: site?.cms?.copyrightBn || '',
      about: site?.cms?.about || '',
      aboutBn: site?.cms?.aboutBn || '',
      journal: buildJournalCmsForm(site?.cms?.journal),
    },
    slides:
      Array.isArray(site?.slides) && site.slides.length > 0
        ? site.slides.map((slide, idx) => ({
            _key: `${site?._id || slug}-slide-${idx}`,
            title: slide?.title || '',
            subtitle: slide?.subtitle || '',
            badge: slide?.badge || '',
            image: slide?.image || '',
            ctaText: slide?.ctaText || '',
            ctaLink: slide?.ctaLink || '',
          }))
        : [],
    seo: {
      title: site?.seo?.title || '',
      description: site?.seo?.description || '',
      keywords: site?.seo?.keywords || '',
      ogTitle: site?.seo?.ogTitle || '',
      ogDescription: site?.seo?.ogDescription || '',
      canonicalBaseUrl: site?.seo?.canonicalBaseUrl || '',
      robotsDirective: site?.seo?.robotsDirective || 'index, follow',
      ogImage: site?.seo?.ogImage || '',
    },
    pixel: {
      pixelId: site?.pixel?.pixelId || '',
      oldPixelId: site?.pixel?.oldPixelId || '',
      accessToken: site?.pixel?.accessToken || '',
      testEventCode: site?.pixel?.testEventCode || '',
      tiktokPixelId: site?.pixel?.tiktokPixelId || '',
      enabled: Boolean(site?.pixel?.enabled),
      enableBrowserPixel: site?.pixel?.enableBrowserPixel !== false,
      enableCapi: site?.pixel?.enableCapi !== false,
      advancedMatching: site?.pixel?.advancedMatching !== false,
    },
    instance: {
      dbName: site?.instance?.dbName || '',
      apiBaseUrl: site?.instance?.apiBaseUrl || '',
      accountingSync: site?.instance?.accountingSync || 'realtime',
      catalogRef: site?.instance?.catalogRef || '',
    },
  };
};

// Renders View B (/sites/:slug): storefront configuration workspace navigated via Sites sidebar sub-menu
const SiteDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { sites, isLoading, updateMutation, testMetaPixelMutation, uploadAsset } = useSitesData();

  const currentSite = useMemo(
    () => sites.find((s) => s.slug === slug || s._id === slug) || null,
    [sites, slug]
  );

  const requestedTab = searchParams.get('tab');
  const activeSection = SITE_SECTIONS.find((s) => s.key === requestedTab) || SITE_SECTIONS[0];
  const activeTab = activeSection.key;

  const [form, setForm] = useState(() => buildSiteForm(currentSite));
  const [dirty, setDirty] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState('');
  const [testingCapi, setTestingCapi] = useState(false);
  const [capiTestOutput, setCapiTestOutput] = useState(null);
  const [journalTab, setJournalTab] = useState('hero');
  const fileInputRefs = useRef({});

  useEffect(() => {
    setForm(buildSiteForm(currentSite));
    setDirty(false);
    setCapiTestOutput(null);
  }, [currentSite]);

  useEffect(() => {
    if (!dirty) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  // Handles navigating back to the sites registry with an unsaved-changes confirmation
  const handleBackToSites = () => {
    if (dirty && !window.confirm('You have unsaved storefront changes. Leave without saving?')) {
      return;
    }
    navigate('/sites');
  };

  // Switches active section tab via URL search params
  const handleSectionChange = (nextTab) => {
    if (!nextTab || nextTab === activeTab) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextTab === 'general') next.delete('tab');
      else next.set('tab', nextTab);
      return next;
    });
  };

  const updateForm = (updater) => {
    setDirty(true);
    setForm((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  // Updates a top-level field inside cms.journal
  const updateJournalField = (key, value) => {
    updateForm((prev) => ({
      ...prev,
      cms: {
        ...prev.cms,
        journal: { ...prev.cms.journal, [key]: value },
      },
    }));
  };

  // Updates a nested page field inside cms.journal (about, privacy, contact)
  const updateJournalSectionField = (section, key, value) => {
    updateForm((prev) => ({
      ...prev,
      cms: {
        ...prev.cms,
        journal: {
          ...prev.cms.journal,
          [section]: { ...prev.cms.journal[section], [key]: value },
        },
      },
    }));
  };

  // Updates one field inside a trust item entry in cms.journal.trustItems
  const updateTrustItem = (idx, key, value) => {
    updateForm((prev) => ({
      ...prev,
      cms: {
        ...prev.cms,
        journal: {
          ...prev.cms.journal,
          trustItems: prev.cms.journal.trustItems.map((item, i) => (i === idx ? { ...item, [key]: value } : item)),
        },
      },
    }));
  };

  const handleUploadBranding = async (event, slotKey) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !currentSite?._id) return;
    setUploadingSlot(slotKey);
    try {
      const url = await uploadAsset(currentSite._id, file, slotKey);
      if (url) {
        updateForm((prev) => ({
          ...prev,
          branding: { ...prev.branding, [slotKey]: url },
        }));
      }
    } finally {
      setUploadingSlot('');
    }
  };

  const handleSave = async () => {
    if (!currentSite?._id) return;
    const cleanHeaderPromos = (form.cms.headerPromos || [])
      .map((item) => ({
        text: String(item?.text || '').trim(),
        link: String(item?.link || '').trim(),
      }))
      .filter((item) => item.text);
    const payload = {
      name: form.name.trim() || currentSite.name,
      domain: form.domain.trim().toLowerCase() || currentSite.domain,
      status: form.status,
      orderPrefix: form.orderPrefix.trim().toUpperCase(),
      catalogCollection: form.catalogCollection,
      branding: { ...form.branding },
      theme: {
        colors: { ...form.theme.colors },
        fontDisplay: form.theme.fontDisplay,
        fontSans: form.theme.fontSans,
        themeColor: form.theme.themeColor,
      },
      contact: { ...form.contact },
      cms: {
        copyright: form.cms.copyright,
        copyrightBn: form.cms.copyrightBn,
        about: form.cms.about,
        aboutBn: form.cms.aboutBn,
        journal: form.cms.journal,
        headerPromos: cleanHeaderPromos,
        promoMessages: cleanHeaderPromos.map((item) => item.text),
        announcement: cleanHeaderPromos.map((item) => item.text).join(' · '),
      },
      slides: form.slides.map(({ _key, ...rest }) => rest),
      seo: { ...form.seo },
      pixel: { ...form.pixel },
      instance: { ...form.instance },
    };
    try {
      await updateMutation.mutateAsync({ id: currentSite._id, payload });
      setDirty(false);
    } catch {
      return;
    }
  };

  const handleDiscard = () => {
    setForm(buildSiteForm(currentSite));
    setDirty(false);
    toast.info('Reverted unsaved form changes');
  };

  const handleTestCapi = async () => {
    const pixelId = form.pixel.pixelId.trim();
    const accessToken = form.pixel.accessToken.trim();
    const testCode = form.pixel.testEventCode.trim();
    if (!currentSite?._id) return;
    if (!pixelId || !accessToken) {
      toast.error('Both Meta Pixel ID and CAPI Access Token are required to test the connection');
      return;
    }

    setTestingCapi(true);
    try {
      const res = await testMetaPixelMutation.mutateAsync({
        id: currentSite._id,
        pixelId,
        accessToken,
        testEventCode: testCode,
      });
      setCapiTestOutput({
        ok: true,
        endpoint: `POST /api/v2/storefronts/${currentSite._id}/pixel/test`,
        statusLabel: 'HTTP 200 OK',
        payload: res?.data || res,
      });
      toast.success(res?.message || `Meta CAPI verified (${testCode ? 'Test Mode' : 'Live Production'})`);
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Meta CAPI connection test failed';
      setCapiTestOutput({
        ok: false,
        endpoint: `POST /api/v2/storefronts/${currentSite._id}/pixel/test`,
        statusLabel: `HTTP ${err.response?.status || 400} ERROR`,
        payload: err.response?.data || { message: errMsg },
      });
      toast.error(errMsg);
    } finally {
      setTestingCapi(false);
    }
  };

  if (isLoading) {
    return (
      <div className="page-container py-16 text-center text-sm text-muted-foreground">
        Loading storefront configuration...
      </div>
    );
  }

  if (!currentSite) {
    return (
      <div className="page-container py-12">
        <Card className="rounded-2xl border-border/70 bg-card shadow-xs max-w-md mx-auto">
          <CardContent className="p-8 text-center space-y-3">
            <div className="h-10 w-10 rounded-xl bg-destructive/10 border border-destructive/40 text-destructive flex items-center justify-center mx-auto">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Storefront not found</h2>
            <p className="text-xs text-muted-foreground">
              No site matching slug <code className="font-mono text-primary">{slug}</code> was found.
            </p>
            <Button type="button" variant="outline" onClick={() => navigate('/sites')} className="cursor-pointer">
              Back to Sites
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isLive = form.status !== 'inactive';
  const hasTestCode = Boolean(form.pixel.testEventCode.trim());

  return (
    <div className="flex flex-col -m-2 sm:-m-6">
      <div className="sticky top-0 z-20 bg-card/95 backdrop-blur-md border-b border-border/70">
        <div className="page-container px-2 sm:px-6 pt-2 sm:pt-4">
          <PageHeader
            back={handleBackToSites}
            title={form.name || currentSite.name}
            className="border-b-0 pb-4"
            description={
              <span className="font-mono text-xs">
                <span className="text-foreground font-sans font-medium">{activeSection.label}</span>
                {form.instance.dbName ? (
                  <>
                    {' · Instance DB: '}
                    <span className="text-primary">{form.instance.dbName}</span>
                  </>
                ) : null}
              </span>
            }
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDiscard}
                  disabled={!dirty || updateMutation.isPending}
                  className="h-9 text-xs font-medium border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive disabled:border-border disabled:bg-transparent disabled:text-muted-foreground transition-colors cursor-pointer"
                >
                  Discard
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSave}
                  disabled={updateMutation.isPending}
                  className="h-9 gap-1.5 px-4 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>Save Changes</span>
                </Button>
              </>
            }
          />
        </div>
      </div>

      <div className="page-container p-2 sm:p-6 space-y-4 sm:space-y-6 pb-8 sm:pb-12">
        <div className="md:hidden space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">Configuration Section</Label>
          <Select value={activeTab} onValueChange={handleSectionChange}>
            <SelectTrigger className="w-full text-sm font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SITE_SECTIONS.map((sec) => (
                <SelectItem key={sec.key} value={sec.key}>
                  {sec.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {activeTab === 'general' && (
          <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
            <CardContent className="p-6 space-y-5">
              <div className="border-b border-border/70 pb-4">
                <h2 className="text-lg font-bold text-foreground">General &amp; Domain Identity</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Core routing parameters resolved via{' '}
                  <code className="text-foreground font-mono">Host</code> / <code className="text-foreground font-mono">x-tenant-domain</code>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Storefront Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => updateForm({ name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Primary Domain</Label>
                  <Input
                    value={form.domain}
                    onChange={(e) => updateForm({ domain: e.target.value })}
                    className="font-mono text-primary"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Site Slug (Immutable Key)</Label>
                  <Input value={form.slug} readOnly className="font-mono bg-muted/50 text-muted-foreground cursor-not-allowed" />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Deployment Status</Label>
                  <Select value={form.status} onValueChange={(value) => updateForm({ status: value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active (Live Public Traffic)</SelectItem>
                      <SelectItem value="inactive">Draft (Maintenance / Staging)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Main Product Collection</Label>
                  <Select
                    value={form.catalogCollection}
                    onValueChange={(value) => updateForm({ catalogCollection: value })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATALOG_COLLECTION_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Order Number Prefix</Label>
                  <Input
                    maxLength={4}
                    value={form.orderPrefix}
                    onChange={(e) => updateForm({ orderPrefix: e.target.value.toUpperCase() })}
                    className="w-40 font-mono uppercase"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-muted/35 border border-border/70 px-4 py-2.5 text-xs text-muted-foreground">
                Prefix Hint: Use a unique 2–4 letter uppercase prefix for each storefront. System prefixes include{' '}
                <code className="text-foreground font-mono">D</code> (Direct),{' '}
                <code className="text-foreground font-mono">SU</code> (Sub-order),{' '}
                <code className="text-foreground font-mono">CO</code> (Custom Order), and{' '}
                <code className="text-foreground font-mono">IS</code> (In-Store).
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'branding' && (
          <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
            <CardContent className="p-6 space-y-6">
              <div className="border-b border-border/70 pb-4">
                <h2 className="text-lg font-bold text-foreground">Branding &amp; Design Tokens</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Visual identity, R2-hosted logos, favicons, and storefront CSS theme variables.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {BRANDING_SLOTS.map((slot) => {
                  const rawUrl = form.branding[slot.key];
                  const previewUrl = rawUrl ? resolveImageUrl(rawUrl) : '';
                  const isUploading = uploadingSlot === slot.key;

                  return (
                    <div
                      key={slot.key}
                      className="rounded-xl border border-dashed border-border/70 bg-muted/35 p-5 flex flex-col items-center justify-between text-center gap-3"
                    >
                      <input
                        type="file"
                        accept="image/*,.ico,.svg"
                        className="hidden"
                        ref={(el) => {
                          fileInputRefs.current[slot.key] = el;
                        }}
                        onChange={(e) => handleUploadBranding(e, slot.key)}
                      />

                      <div className="h-14 w-full flex items-center justify-center">
                        {isUploading ? (
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        ) : previewUrl ? (
                          <img src={previewUrl} alt={slot.label} className="max-h-14 max-w-full object-contain" />
                        ) : (
                          <div className="px-4 py-2 rounded-lg bg-card border border-border/70 font-mono font-bold text-xs text-primary">
                            {form.orderPrefix || getBrandInitials(form.name)} · {slot.key === 'favicon' ? 'ICO' : 'LOGO'}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-foreground">{slot.label}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{slot.hint}</div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isUploading}
                          onClick={() => fileInputRefs.current[slot.key]?.click()}
                          className="h-8 gap-1.5 text-xs cursor-pointer"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          <span>{rawUrl ? 'Replace' : 'Upload / R2'}</span>
                        </Button>
                        {rawUrl && (
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label={`Remove ${slot.label}`}
                            onClick={() =>
                              updateForm((prev) => ({
                                ...prev,
                                branding: { ...prev.branding, [slot.key]: '' },
                              }))
                            }
                            className="h-8 w-8 border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
                <div className="lg:col-span-2 rounded-xl bg-muted/35 border border-border/70 p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Theme Color Tokens
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {THEME_COLOR_FIELDS.map((swatch) => (
                      <div key={swatch.key} className="flex items-center gap-3 p-2.5 rounded-lg bg-card border border-border/70">
                        <input
                          type="color"
                          value={toSafePickerHex(form.theme.colors[swatch.key], swatch.fallback)}
                          onChange={(e) =>
                            updateForm((prev) => ({
                              ...prev,
                              theme: {
                                ...prev.theme,
                                colors: { ...prev.theme.colors, [swatch.key]: e.target.value },
                              },
                            }))
                          }
                          className="h-9 w-9 rounded bg-transparent border-0 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">{swatch.label}</div>
                          <div className="text-[11px] font-mono text-muted-foreground uppercase">
                            {form.theme.colors[swatch.key] || swatch.fallback}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-muted/35 border border-border/70 p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Typography Tokens
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Display Font</Label>
                      <Select
                        value={form.theme.fontDisplay}
                        onValueChange={(value) =>
                          updateForm((prev) => ({ ...prev, theme: { ...prev.theme, fontDisplay: value } }))
                        }
                      >
                        <SelectTrigger className="w-full h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {FONT_OPTIONS.map((font) => (
                            <SelectItem key={font} value={font}>
                              {font}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Body Sans Font</Label>
                      <Select
                        value={form.theme.fontSans}
                        onValueChange={(value) =>
                          updateForm((prev) => ({ ...prev, theme: { ...prev.theme, fontSans: value } }))
                        }
                      >
                        <SelectTrigger className="w-full h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {FONT_OPTIONS.map((font) => (
                            <SelectItem key={font} value={font}>
                              {font}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'contact' && (
          <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
            <CardContent className="p-6 space-y-5">
              <div className="border-b border-border/70 pb-4">
                <h2 className="text-lg font-bold text-foreground">Contact &amp; Social Channels</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Customer support endpoints displayed in storefront footer, order confirmation, and invoices.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Support Phone Number</Label>
                  <Input
                    value={form.contact.phone}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, contact: { ...prev.contact, phone: e.target.value } }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Support Email</Label>
                  <Input
                    type="email"
                    value={form.contact.email}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, contact: { ...prev.contact, email: e.target.value } }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Facebook Page URL</Label>
                  <Input
                    type="url"
                    value={form.contact.facebookUrl}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, contact: { ...prev.contact, facebookUrl: e.target.value } }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Instagram URL</Label>
                  <Input
                    type="url"
                    value={form.contact.instagramUrl}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, contact: { ...prev.contact, instagramUrl: e.target.value } }))
                    }
                    placeholder="https://instagram.com/..."
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">WhatsApp Number</Label>
                  <Input
                    value={form.contact.whatsappNumber}
                    onChange={(e) =>
                      updateForm((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, whatsappNumber: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">WhatsApp Default Message</Label>
                  <Input
                    value={form.contact.whatsappDefaultMessage}
                    onChange={(e) =>
                      updateForm((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, whatsappDefaultMessage: e.target.value },
                      }))
                    }
                    placeholder="Hello, I would like to know more..."
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Store / Office Address</Label>
                  <Input
                    value={form.contact.address}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, contact: { ...prev.contact, address: e.target.value } }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'cms' && (
          <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
            <CardContent className="p-6 space-y-6">
              <div className="border-b border-border/70 pb-4 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-bold text-foreground">CMS &amp; Hero Slider</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Announcement bar, footer copy, and storefront hero slides.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => updateForm((prev) => ({ ...prev, slides: [...prev.slides, createEmptySlide()] }))}
                  className="h-8 gap-1.5 text-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Hero Slide</span>
                </Button>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/35 p-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Header Promo (Announcement Bar)</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Scrolling notices at the very top of {form.domain || currentSite.domain} ({form.cms.headerPromos.length}/{MAX_HEADER_PROMOS}).
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (form.cms.headerPromos.length >= MAX_HEADER_PROMOS) return;
                      if (form.cms.headerPromos.some((item) => !item.text.trim())) {
                        toast.error('Please enter promo text before adding another line.');
                        return;
                      }
                      updateForm((prev) => ({
                        ...prev,
                        cms: {
                          ...prev.cms,
                          headerPromos: [...prev.cms.headerPromos, { ...EMPTY_PROMO_LINE }],
                        },
                      }));
                    }}
                    disabled={
                      form.cms.headerPromos.length >= MAX_HEADER_PROMOS ||
                      form.cms.headerPromos.some((item) => !item.text.trim())
                    }
                    className="h-8 gap-1.5 text-xs cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {form.cms.headerPromos.map((item, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <Input
                        value={item.text}
                        onChange={(e) =>
                          updateForm((prev) => ({
                            ...prev,
                            cms: {
                              ...prev.cms,
                              headerPromos: prev.cms.headerPromos.map((row, i) =>
                                i === idx ? { ...row, text: e.target.value } : row
                              ),
                            },
                          }))
                        }
                        placeholder={`Header promo #${idx + 1} (e.g. Free delivery on orders over ৳ 2,000)`}
                        className="flex-1 bg-card"
                      />
                      <Input
                        value={item.link}
                        onChange={(e) =>
                          updateForm((prev) => ({
                            ...prev,
                            cms: {
                              ...prev.cms,
                              headerPromos: prev.cms.headerPromos.map((row, i) =>
                                i === idx ? { ...row, link: e.target.value } : row
                              ),
                            },
                          }))
                        }
                        placeholder="Link (optional, e.g. /shop)"
                        className="sm:w-56 bg-card font-mono text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          updateForm((prev) => {
                            const next = prev.cms.headerPromos.filter((_, i) => i !== idx);
                            return {
                              ...prev,
                              cms: {
                                ...prev.cms,
                                headerPromos: next.length > 0 ? next : [{ ...EMPTY_PROMO_LINE }],
                              },
                            };
                          })
                        }
                        title="Remove"
                        className="shrink-0 cursor-pointer text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Footer Copyright</Label>
                  <Input
                    value={form.cms.copyright}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, cms: { ...prev.cms, copyright: e.target.value } }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Footer Copyright (বাংলা)</Label>
                  <Input
                    value={form.cms.copyrightBn}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, cms: { ...prev.cms, copyrightBn: e.target.value } }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Footer About Summary</Label>
                  <Input
                    value={form.cms.about}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, cms: { ...prev.cms, about: e.target.value } }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Footer About Summary (বাংলা)</Label>
                  <Input
                    value={form.cms.aboutBn}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, cms: { ...prev.cms, aboutBn: e.target.value } }))
                    }
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/35 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Journal &amp; Editorial Pages CMS (EN / বাংলা)</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Bilingual copy for the journal hero, trust promises, newsletter, and editorial pages.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 border-b border-border/70 pb-2">
                  {JOURNAL_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setJournalTab(tab.key)}
                      className={cn(
                        'rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                        journalTab === tab.key
                          ? 'bg-card text-foreground border border-border/70 shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {journalTab === 'hero' && (
                  <div className="space-y-3">
                    {JOURNAL_HERO_FIELDS.map((field) => (
                      <BilingualFieldRow
                        key={field.enKey}
                        label={field.label}
                        enValue={form.cms.journal[field.enKey]}
                        bnValue={form.cms.journal[field.bnKey]}
                        onEnChange={(val) => updateJournalField(field.enKey, val)}
                        onBnChange={(val) => updateJournalField(field.bnKey, val)}
                        multiline={field.multiline}
                      />
                    ))}
                  </div>
                )}

                {journalTab === 'trust' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {form.cms.journal.trustItems.length} trust promise cards
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateForm((prev) => ({
                            ...prev,
                            cms: {
                              ...prev.cms,
                              journal: {
                                ...prev.cms.journal,
                                trustItems: [...prev.cms.journal.trustItems, createEmptyTrustItem()],
                              },
                            },
                          }))
                        }
                        className="h-7 gap-1 text-xs cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Trust Item</span>
                      </Button>
                    </div>
                    {form.cms.journal.trustItems.map((item, idx) => (
                      <div key={idx} className="rounded-lg border border-border/70 bg-card/60 p-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary" className="font-mono text-[11px]">
                            Trust #{idx + 1}
                          </Badge>
                          {form.cms.journal.trustItems.length > 1 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateForm((prev) => ({
                                  ...prev,
                                  cms: {
                                    ...prev.cms,
                                    journal: {
                                      ...prev.cms.journal,
                                      trustItems: prev.cms.journal.trustItems.filter((_, i) => i !== idx),
                                    },
                                  },
                                }))
                              }
                              className="h-7 px-2 text-xs border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground gap-1 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Remove</span>
                            </Button>
                          )}
                        </div>
                        <BilingualFieldRow
                          label="Title"
                          enValue={item.titleEn}
                          bnValue={item.titleBn}
                          onEnChange={(val) => updateTrustItem(idx, 'titleEn', val)}
                          onBnChange={(val) => updateTrustItem(idx, 'titleBn', val)}
                        />
                        <BilingualFieldRow
                          label="Description"
                          enValue={item.descriptionEn}
                          bnValue={item.descriptionBn}
                          onEnChange={(val) => updateTrustItem(idx, 'descriptionEn', val)}
                          onBnChange={(val) => updateTrustItem(idx, 'descriptionBn', val)}
                          multiline
                        />
                      </div>
                    ))}
                  </div>
                )}

                {journalTab === 'sections' && (
                  <div className="space-y-3">
                    {JOURNAL_SECTION_FIELDS.map((field) => (
                      <BilingualFieldRow
                        key={field.enKey}
                        label={field.label}
                        enValue={form.cms.journal[field.enKey]}
                        bnValue={form.cms.journal[field.bnKey]}
                        onEnChange={(val) => updateJournalField(field.enKey, val)}
                        onBnChange={(val) => updateJournalField(field.bnKey, val)}
                        multiline={field.multiline}
                      />
                    ))}
                  </div>
                )}

                {journalTab === 'about' && (
                  <div className="space-y-3">
                    {JOURNAL_ABOUT_FIELDS.map((field) => (
                      <BilingualFieldRow
                        key={field.enKey}
                        label={field.label}
                        enValue={form.cms.journal.about[field.enKey]}
                        bnValue={form.cms.journal.about[field.bnKey]}
                        onEnChange={(val) => updateJournalSectionField('about', field.enKey, val)}
                        onBnChange={(val) => updateJournalSectionField('about', field.bnKey, val)}
                        multiline={field.multiline}
                      />
                    ))}
                  </div>
                )}

                {journalTab === 'privacy' && (
                  <div className="space-y-3">
                    {JOURNAL_PRIVACY_FIELDS.map((field) => (
                      <BilingualFieldRow
                        key={field.enKey}
                        label={field.label}
                        enValue={form.cms.journal.privacy[field.enKey]}
                        bnValue={form.cms.journal.privacy[field.bnKey]}
                        onEnChange={(val) => updateJournalSectionField('privacy', field.enKey, val)}
                        onBnChange={(val) => updateJournalSectionField('privacy', field.bnKey, val)}
                        multiline={field.multiline}
                      />
                    ))}
                    <div className="space-y-1 max-w-md">
                      <Label className="text-[11px] font-semibold text-muted-foreground">Privacy Contact Email</Label>
                      <Input
                        type="email"
                        value={form.cms.journal.privacy.email}
                        onChange={(e) => updateJournalSectionField('privacy', 'email', e.target.value)}
                        placeholder="privacy@surokkha.shop"
                        className="bg-card font-mono text-xs"
                      />
                    </div>
                  </div>
                )}

                {journalTab === 'contact' && (
                  <div className="space-y-3">
                    {JOURNAL_CONTACT_FIELDS.map((field) => (
                      <BilingualFieldRow
                        key={field.enKey}
                        label={field.label}
                        enValue={form.cms.journal.contact[field.enKey]}
                        bnValue={form.cms.journal.contact[field.bnKey]}
                        onEnChange={(val) => updateJournalSectionField('contact', field.enKey, val)}
                        onBnChange={(val) => updateJournalSectionField('contact', field.bnKey, val)}
                        multiline={field.multiline}
                      />
                    ))}
                    <div className="space-y-1 max-w-md">
                      <Label className="text-[11px] font-semibold text-muted-foreground">Editorial Contact Email</Label>
                      <Input
                        type="email"
                        value={form.cms.journal.contact.email}
                        onChange={(e) => updateJournalSectionField('contact', 'email', e.target.value)}
                        placeholder="hello@surokkha.shop"
                        className="bg-card font-mono text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {form.slides.map((slide, idx) => (
                  <div key={slide._key} className="rounded-xl border border-border/70 bg-muted/35 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="font-mono text-[11px]">
                        Slide #{idx + 1}
                      </Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateForm((prev) => ({
                            ...prev,
                            slides: prev.slides.filter((_, i) => i !== idx),
                          }))
                        }
                        className="h-7 px-2.5 text-xs border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive gap-1 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5 md:col-span-2">
                        <Label className="text-xs font-semibold">Hero Slide Headline</Label>
                        <Input
                          value={slide.title}
                          onChange={(e) =>
                            updateForm((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)),
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Slide Image URL (Cloudflare R2)</Label>
                        <Input
                          value={slide.image}
                          onChange={(e) =>
                            updateForm((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s, i) => (i === idx ? { ...s, image: e.target.value } : s)),
                            }))
                          }
                          className="font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">CTA Target Path</Label>
                        <Input
                          value={slide.ctaLink}
                          onChange={(e) =>
                            updateForm((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s, i) => (i === idx ? { ...s, ctaLink: e.target.value } : s)),
                            }))
                          }
                          className="font-mono text-xs text-primary"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'seo' && (
          <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
            <CardContent className="p-6 space-y-5">
              <div className="border-b border-border/70 pb-4">
                <h2 className="text-lg font-bold text-foreground">Search Engine Optimization (SEO)</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Meta tags, canonical URL enforcement, and crawler indexing directives.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Meta Title</Label>
                  <Input
                    value={form.seo.title}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, seo: { ...prev.seo, title: e.target.value } }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Meta Description (Meta-Compliant Copy)</Label>
                  <Textarea
                    rows={3}
                    value={form.seo.description}
                    onChange={(e) =>
                      updateForm((prev) => ({ ...prev, seo: { ...prev.seo, description: e.target.value } }))
                    }
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">OG Title</Label>
                    <Input
                      value={form.seo.ogTitle}
                      onChange={(e) =>
                        updateForm((prev) => ({ ...prev, seo: { ...prev.seo, ogTitle: e.target.value } }))
                      }
                      placeholder="Open Graph share title"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">OG Image URL</Label>
                    <Input
                      type="url"
                      value={form.seo.ogImage}
                      onChange={(e) =>
                        updateForm((prev) => ({ ...prev, seo: { ...prev.seo, ogImage: e.target.value } }))
                      }
                      placeholder="https://..."
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-semibold">OG Description</Label>
                    <Textarea
                      rows={2}
                      value={form.seo.ogDescription}
                      onChange={(e) =>
                        updateForm((prev) => ({ ...prev, seo: { ...prev.seo, ogDescription: e.target.value } }))
                      }
                      placeholder="Open Graph share description"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Canonical Base URL</Label>
                    <Input
                      type="url"
                      placeholder={form.domain ? `https://${form.domain}` : 'https://example.com'}
                      value={form.seo.canonicalBaseUrl}
                      onChange={(e) =>
                        updateForm((prev) => ({
                          ...prev,
                          seo: { ...prev.seo, canonicalBaseUrl: e.target.value },
                        }))
                      }
                      className="font-mono text-xs text-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Robots Directive</Label>
                    <Select
                      value={form.seo.robotsDirective}
                      onValueChange={(value) =>
                        updateForm((prev) => ({ ...prev, seo: { ...prev.seo, robotsDirective: value } }))
                      }
                    >
                      <SelectTrigger className="w-full font-mono text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="index, follow">index, follow</SelectItem>
                        <SelectItem value="noindex, nofollow">noindex, nofollow</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'pixels' && (
          <div className="space-y-5">
            <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
              <CardContent className="p-6 space-y-6">
                <div className="border-b border-border/70 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-foreground">
                      Meta Pixel, Conversions API (CAPI) &amp; TikTok
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Dynamic per-site tracking configuration with zero hardcoded fallback pixels.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={testingCapi}
                    onClick={handleTestCapi}
                    className="h-9 gap-1.5 text-xs font-semibold border-primary/50 text-primary hover:bg-primary/10 cursor-pointer shrink-0"
                  >
                    {testingCapi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
                    <span>{testingCapi ? 'Pinging Meta Graph API...' : 'Test Connection'}</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/35 p-3.5 cursor-pointer">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">Enable Meta Tracking</div>
                      <div className="text-[11px] text-muted-foreground">Master switch</div>
                    </div>
                    <Switch
                      checked={form.pixel.enabled}
                      onCheckedChange={(checked) =>
                        updateForm((prev) => ({ ...prev, pixel: { ...prev.pixel, enabled: checked } }))
                      }
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/35 p-3.5 cursor-pointer">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">Browser Pixel</div>
                      <div className="text-[11px] text-muted-foreground">Inject fbq script</div>
                    </div>
                    <Switch
                      checked={form.pixel.enableBrowserPixel}
                      disabled={!form.pixel.enabled}
                      onCheckedChange={(checked) =>
                        updateForm((prev) => ({
                          ...prev,
                          pixel: { ...prev.pixel, enableBrowserPixel: checked },
                        }))
                      }
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/35 p-3.5 cursor-pointer">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">Server-Side CAPI</div>
                      <div className="text-[11px] text-muted-foreground">Backend Graph API</div>
                    </div>
                    <Switch
                      checked={form.pixel.enableCapi}
                      disabled={!form.pixel.enabled}
                      onCheckedChange={(checked) =>
                        updateForm((prev) => ({
                          ...prev,
                          pixel: { ...prev.pixel, enableCapi: checked },
                        }))
                      }
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/35 p-3.5 cursor-pointer">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">Advanced Matching</div>
                      <div className="text-[11px] text-muted-foreground">Hashed customer data</div>
                    </div>
                    <Switch
                      checked={form.pixel.advancedMatching}
                      disabled={!form.pixel.enabled}
                      onCheckedChange={(checked) =>
                        updateForm((prev) => ({
                          ...prev,
                          pixel: { ...prev.pixel, advancedMatching: checked },
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Active Meta Pixel ID</Label>
                    <Input
                      value={form.pixel.pixelId}
                      onChange={(e) =>
                        updateForm((prev) => ({ ...prev, pixel: { ...prev.pixel, pixelId: e.target.value } }))
                      }
                      className="font-mono text-primary"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      {form.pixel.oldPixelId
                        ? `Previous Pixel ID archived: ${form.pixel.oldPixelId}`
                        : 'Primary active pixel for this storefront.'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        Test Event Code <span className="text-success font-normal">(Keep empty in Production)</span>
                      </Label>
                      {hasTestCode && (
                        <button
                          type="button"
                          onClick={() => updateForm((prev) => ({ ...prev, pixel: { ...prev.pixel, testEventCode: '' } }))}
                          className="text-[11px] font-semibold text-destructive hover:underline cursor-pointer"
                        >
                          Clear Code
                        </button>
                      )}
                    </div>
                    <Input
                      value={form.pixel.testEventCode}
                      onChange={(e) =>
                        updateForm((prev) => ({ ...prev, pixel: { ...prev.pixel, testEventCode: e.target.value } }))
                      }
                      placeholder="Leave empty for Live Production Events"
                      className="font-mono"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-semibold">Meta CAPI System User Access Token</Label>
                    <div className="relative">
                      <Input
                        type={showToken ? 'text' : 'password'}
                        value={form.pixel.accessToken}
                        onChange={(e) =>
                          updateForm((prev) => ({
                            ...prev,
                            pixel: { ...prev.pixel, accessToken: e.target.value },
                          }))
                        }
                        className="font-mono pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label={showToken ? 'Hide token' : 'Show token'}
                      >
                        {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">TikTok Pixel ID (Optional)</Label>
                    <Input
                      value={form.pixel.tiktokPixelId}
                      onChange={(e) =>
                        updateForm((prev) => ({
                          ...prev,
                          pixel: { ...prev.pixel, tiktokPixelId: e.target.value },
                        }))
                      }
                      placeholder="e.g. C9X876543210ABCD"
                      className="font-mono"
                    />
                  </div>

                  <div className="rounded-xl bg-muted/35 border border-border/70 p-3.5 flex flex-col justify-center">
                    <div className="text-xs font-semibold text-foreground">24h Telemetry Summary</div>
                    <div className="text-xs text-muted-foreground mt-1 font-mono">
                      <span className="text-success font-semibold">
                        {currentSite.telemetry?.capi24hSent ?? 0} events sent
                      </span>
                      {' · '}
                      <span
                        className={cn(
                          (currentSite.telemetry?.capi24hFailed ?? 0) > 0
                            ? 'text-destructive font-semibold'
                            : 'text-muted-foreground'
                        )}
                      >
                        {currentSite.telemetry?.capi24hFailed ?? 0} failed
                      </span>
                      {' · '}EMQ {currentSite.telemetry?.emq || '—'}
                    </div>
                  </div>
                </div>

                {capiTestOutput && (
                  <div className="dark v2-shell rounded-xl bg-sidebar text-sidebar-foreground border border-sidebar-border p-4 font-mono text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-muted-foreground flex-wrap gap-2">
                      <span>{capiTestOutput.endpoint}</span>
                      <span className={capiTestOutput.ok === false ? 'text-destructive font-semibold' : 'text-success font-semibold'}>
                        {capiTestOutput.statusLabel || 'HTTP 200 OK'}
                      </span>
                    </div>
                    <pre className="text-primary overflow-x-auto pt-1">
                      {JSON.stringify(capiTestOutput.payload, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'meta-catalog' && (
          <Card className="border-border/70 bg-card/85 shadow-sm">
            <CardContent className="p-4 sm:p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-foreground">Meta Catalog</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Scheduled product feed and catalog mapping for {form.name || currentSite.name} ({form.domain || currentSite.domain}).
                </p>
              </div>

              {(() => {
                const domainClean = String(form.domain || currentSite.domain || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
                const explicitApi = String(form.instance?.apiBaseUrl || '').trim().replace(/\/$/, '');
                const base = (explicitApi || (domainClean ? `https://api.${domainClean}` : getStorefrontApiBaseUrl()) || '').replace(/\/$/, '');
                const collection = form.catalogCollection || 'products';
                const feedPath = collection === 'items' ? '/api/v1/items/feed/meta-catalog.csv' : '/api/v1/products/feed/meta-catalog.csv';
                const feedParams = new URLSearchParams({
                  collection,
                  ...(domainClean ? { domain: domainClean } : {}),
                  ...(currentSite.slug ? { site: currentSite.slug } : {}),
                });
                const feedUrl = `${base}${feedPath}?${feedParams.toString()}`;
                const collectionLabel =
                  CATALOG_COLLECTION_OPTIONS.find((opt) => opt.value === collection)?.label ||
                  collection;
                return (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Scheduled Feed URL (CSV)</Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input readOnly value={feedUrl} className="font-mono text-xs min-w-0" />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard?.writeText(feedUrl);
                            toast.success('Meta Catalog Feed URL copied');
                          }}
                          className="shrink-0"
                        >
                          <Copy className="size-4 mr-1.5" />
                          Copy URL
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => window.open(feedUrl, '_blank', 'noopener,noreferrer')}
                          className="shrink-0"
                        >
                          <Download className="size-4 mr-1.5" />
                          Download CSV
                        </Button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Paste this URL in Meta Commerce Manager → Catalog → Data Sources → Scheduled Feed.
                      </p>
                    </div>

                    <div className="rounded-xl bg-muted/35 border border-border/70 p-4 space-y-1">
                      <div className="text-xs font-semibold text-foreground">Mapped Product Collection</div>
                      <p className="text-xs text-muted-foreground break-words">{collectionLabel}</p>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}

        {activeTab === 'instance' && (
          <Card className="rounded-2xl border-border/70 bg-card shadow-xs">
            <CardContent className="p-4 sm:p-6 space-y-5">
              <div className="border-b border-border/70 pb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Database-per-Site Instance Configuration
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Isolated MongoDB database, surface API endpoint, and Central HQ Accounting Sync bridge.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold flex flex-wrap items-center gap-1">
                    Isolated Database Name (<code className="text-primary font-mono">dbName</code>)
                  </Label>
                  <Input
                    value={form.instance.dbName}
                    placeholder="Leave empty unless using a dedicated DB"
                    onChange={(e) =>
                      updateForm((prev) => ({
                        ...prev,
                        instance: { ...prev.instance, dbName: e.target.value },
                      }))
                    }
                    className="font-mono text-primary"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold flex flex-wrap items-center gap-1">
                    Storefront Surface API (<code className="text-primary font-mono">apiBaseUrl</code>)
                  </Label>
                  <Input
                    type="url"
                    value={form.instance.apiBaseUrl}
                    placeholder="e.g. https://api.example.com"
                    onChange={(e) =>
                      updateForm((prev) => ({
                        ...prev,
                        instance: { ...prev.instance, apiBaseUrl: e.target.value },
                      }))
                    }
                    className="font-mono"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Central Accounting Sync Mode</Label>
                  <Select
                    value={form.instance.accountingSync}
                    onValueChange={(value) =>
                      updateForm((prev) => ({
                        ...prev,
                        instance: { ...prev.instance, accountingSync: value },
                      }))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="realtime">Real-Time Webhook Bridge (Orders, Courier Settlement &amp; COGS)</SelectItem>
                      <SelectItem value="hourly">Hourly Batch Ledger Sync</SelectItem>
                      <SelectItem value="manual">Manual Reconciliation Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="rounded-xl bg-muted/35 border border-border/70 p-4 min-w-0">
                  <div className="text-xs font-semibold text-foreground">
                    Catalog Match &amp; Inventory Isolation
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed break-words">
                    {form.instance.catalogRef || 'No custom catalog isolation note configured.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SiteDetailPage;
