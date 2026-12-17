import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Info, Loader2, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { useSitesData } from './useSitesData';
import { CATALOG_COLLECTION_OPTIONS } from './siteUtils';
import { toast } from 'sonner';

// Generates a URL-safe slug from a storefront name
const toCleanSlug = (raw) =>
  String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Renders the Add New Storefront dialog synced with SitesSidebar and SiteConfigModel
export const AddSiteModal = () => {
  const navigate = useNavigate();
  const open = useDashboardStore((state) => state.isAddSiteModalOpen);
  const setOpen = useDashboardStore((state) => state.setAddSiteModalOpen);
  const { createMutation } = useSitesData();

  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [slug, setSlug] = useState('');
  const [prefix, setPrefix] = useState('');
  const [prefixTouched, setPrefixTouched] = useState(false);
  const [status, setStatus] = useState('active');
  const [catalogCollection, setCatalogCollection] = useState('items');
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [apiTouched, setApiTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setDomain('');
      setSlug('');
      setPrefix('');
      setPrefixTouched(false);
      setStatus('active');
      setCatalogCollection('items');
      setApiBaseUrl('');
      setApiTouched(false);
    }
  }, [open]);

  const handleDomainChange = (value) => {
    setDomain(value);
    const cleaned = String(value || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/[/?#].*$/, '')
      .replace(/^www\./, '');
    if (!apiTouched) {
      setApiBaseUrl(cleaned ? `https://api.${cleaned}` : '');
    }
  };

  const handleNameChange = (value) => {
    setName(value);
    const nextSlug = toCleanSlug(value);
    setSlug(nextSlug);
    if (!prefixTouched && nextSlug.length >= 2) {
      setPrefix(nextSlug.slice(0, 2).toUpperCase());
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Site Name is required');
      return;
    }
    if (!domain.trim()) {
      toast.error('Domain is required');
      return;
    }
    const cleanSlug = toCleanSlug(slug || name);
    if (!cleanSlug) {
      toast.error('A valid Site Slug is required');
      return;
    }

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/[/?#].*$/, '')
      .replace(/^www\./, '');
    const resolvedDbName = `surokkha_${cleanSlug.replace(/-/g, '_')}`;
    const resolvedApiUrl = apiBaseUrl.trim() || (cleanDomain ? `https://api.${cleanDomain}` : '');

    try {
      const created = await createMutation.mutateAsync({
        name: name.trim(),
        domain: cleanDomain,
        slug: cleanSlug,
        orderPrefix: prefix.trim().toUpperCase() || cleanSlug.slice(0, 2).toUpperCase(),
        status,
        catalogCollection,
        sourceType: 'White Label',
        instance: {
          apiBaseUrl: resolvedApiUrl,
          dbName: resolvedDbName,
          accountingSync: 'realtime',
          catalogRef: `Isolated storefront (${resolvedDbName}) connected to Central HQ Accounting.`,
        },
      });
      setOpen(false);
      if (created?.slug) {
        navigate(`/sites/${created.slug}`);
      }
    } catch {
      return;
    }
  };

  const dbPreview = slug ? `surokkha_${slug.replace(/-/g, '_')}` : 'surokkha_<slug>';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg rounded-2xl border border-border/70 bg-card p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <Globe className="h-4 w-4 text-primary" />
            <span>Add New Storefront</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Creates a new entry in the <code className="font-mono text-primary">storefronts</code> collection and appends it to Sites Workspace.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-site-name" className="text-xs font-semibold">
                Site Name <span className="text-primary">*</span>
              </Label>
              <Input
                id="new-site-name"
                required
                placeholder="e.g. Cares BD"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                disabled={createMutation.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-site-domain" className="text-xs font-semibold">
                Domain <span className="text-primary">*</span>
              </Label>
              <Input
                id="new-site-domain"
                required
                placeholder="e.g. cares.com.bd"
                value={domain}
                onChange={(e) => handleDomainChange(e.target.value)}
                disabled={createMutation.isPending}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-site-slug" className="text-xs font-semibold">
                Site Slug <span className="text-primary">*</span>
              </Label>
              <Input
                id="new-site-slug"
                required
                placeholder="cares"
                value={slug}
                onChange={(e) => setSlug(toCleanSlug(e.target.value))}
                disabled={createMutation.isPending}
                className="font-mono text-xs text-primary"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-site-prefix" className="text-xs font-semibold">
                Order Prefix <span className="text-primary">*</span>
              </Label>
              <Input
                id="new-site-prefix"
                required
                maxLength={4}
                placeholder="CR"
                value={prefix}
                onChange={(e) => {
                  setPrefixTouched(true);
                  setPrefix(e.target.value.toUpperCase());
                }}
                disabled={createMutation.isPending}
                className="font-mono text-xs uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select value={status} onValueChange={setStatus} disabled={createMutation.isPending}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-site-api-url" className="text-xs font-semibold">
              Storefront Public Backend API URL
            </Label>
            <Input
              id="new-site-api-url"
              type="url"
              placeholder="e.g. https://api.cares.com.bd"
              value={apiBaseUrl}
              onChange={(e) => {
                setApiTouched(true);
                setApiBaseUrl(e.target.value);
              }}
              disabled={createMutation.isPending}
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Catalog Collection</Label>
            <Select
              value={catalogCollection}
              onValueChange={setCatalogCollection}
              disabled={createMutation.isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select catalog collection" />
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

          <div className="rounded-xl bg-muted/35 border border-border/70 p-3 text-xs text-muted-foreground flex items-start gap-2.5">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              Each storefront maps to an isolated database instance (
              <code className="font-mono text-foreground">{dbPreview}</code>) while sharing the Central HQ Accounting &amp; Site Registry.
            </span>
          </div>

          <DialogFooter className="-mx-5 -mb-5 mt-2 rounded-b-2xl border-t border-border/70 bg-muted/35 px-5 py-3.5 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={createMutation.isPending}
              className="border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="gap-1.5 cursor-pointer font-semibold"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Create Storefront</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddSiteModal;
