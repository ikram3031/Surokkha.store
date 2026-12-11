import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  Loader2,
  Palette,
  Save,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { apiClient, resolveImageUrl } from '@/lib/api-client';
import { toast } from 'sonner';
import WhiteLabelModulesSection from './WhiteLabelModulesSection';
import {
  BRANDING_SLOTS,
  CATALOG_COLLECTION_OPTIONS,
  FONT_OPTIONS,
  SITE_CONFIGS_API,
  THEME_COLOR_FIELDS,
  extractUploadedUrl,
  getBrandInitials,
  toEditableConfig,
  toSafePickerHex,
  toSavePayload,
} from './whiteLabelUtils';

// Renders View B: full configuration workspace for the selected White Label instance
const WhiteLabelConfigView = ({
  configs,
  selectedConfig,
  onSelectConfig,
  onBackToList,
  onSaved,
}) => {
  const [form, setForm] = useState(() => toEditableConfig(selectedConfig));
  const [dirty, setDirty] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);
  const brandingRefs = useRef({});

  useEffect(() => {
    setForm(toEditableConfig(selectedConfig));
    setDirty(false);
  }, [selectedConfig]);

  const updateForm = (updater) => {
    setDirty(true);
    setForm((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  const updateContact = (patch) => {
    updateForm((prev) => ({ ...prev, contact: { ...prev.contact, ...patch } }));
  };

  const updateThemeColor = (field, value) => {
    if (field.group === 'root') {
      updateForm((prev) => ({ ...prev, theme: { ...prev.theme, [field.key]: value } }));
      return;
    }
    updateForm((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        colors: { ...prev.theme.colors, [field.key]: value },
      },
    }));
  };

  const handleUploadFile = async (file, fieldKey) => {
    if (!selectedConfig?._id) return '';
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File must be under 10MB');
      return '';
    }
    setUploadingField(fieldKey);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('field', fieldKey);
      const res = await apiClient.post(`${SITE_CONFIGS_API}/${selectedConfig._id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = extractUploadedUrl(res);
      if (url) {
        toast.success('Asset uploaded successfully');
      } else {
        toast.error('Upload succeeded but no file URL was returned');
      }
      return url;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload asset');
      return '';
    } finally {
      setUploadingField(null);
    }
  };

  const handleBrandingFileChange = async (e, slotKey) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await handleUploadFile(file, slotKey);
    if (url) {
      updateForm((prev) => ({
        ...prev,
        branding: { ...prev.branding, [slotKey]: url },
      }));
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = toSavePayload(form);
      const res = await apiClient.put(`${SITE_CONFIGS_API}/${selectedConfig._id}`, payload);
      return res.data?.data || res.data;
    },
    onSuccess: (updated) => {
      toast.success('White Label configuration saved');
      setDirty(false);
      if (onSaved) onSaved(updated);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save configuration');
    },
  });

  const handleCancel = () => {
    setForm(toEditableConfig(selectedConfig));
    setDirty(false);
    toast.info('Unsaved changes discarded');
  };

  const handleCopyEndpoint = () => {
    const endpoint = `GET /api/v1/site-config?domain=${form.domain || selectedConfig?.domain || ''}`;
    navigator.clipboard.writeText(endpoint);
    toast.success('API endpoint copied');
  };

  if (!selectedConfig) {
    return (
      <Card className="border-border/60 shadow-xs">
        <CardContent className="py-14 text-center space-y-3">
          <p className="text-sm font-semibold text-foreground">No White Label Selected</p>
          <p className="text-xs text-muted-foreground">
            Select an instance from the White Labels list to configure its branding, theme, and modules.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBackToList}
            className="whitespace-nowrap shrink-0 cursor-pointer"
          >
            All White Labels
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isActive = selectedConfig.status !== 'inactive';
  const activeLogoUrl = form.branding.primaryLogo ? resolveImageUrl(form.branding.primaryLogo) : '';

  return (
    <div className="space-y-6">
      <Card className="border-border/60 shadow-xs">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap min-w-0">
            <div className="h-10 w-10 rounded-lg border border-border/60 bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
              {activeLogoUrl ? (
                <img src={activeLogoUrl} alt={form.name} className="h-full w-full object-contain p-1" />
              ) : (
                <span className="text-xs font-bold text-primary">{getBrandInitials(form.name)}</span>
              )}
            </div>

            <div className="min-w-0 w-full sm:w-56">
              <Select value={selectedConfig._id} onValueChange={onSelectConfig}>
                <SelectTrigger className="h-9 text-xs font-semibold">
                  <SelectValue placeholder="Switch White Label" />
                </SelectTrigger>
                <SelectContent>
                  {configs.map((cfg) => (
                    <SelectItem key={cfg._id} value={cfg._id}>
                      {cfg.name} ({cfg.domain})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-mono text-muted-foreground truncate">{selectedConfig.domain}</span>
              <Badge
                variant="outline"
                className={`text-[11px] font-semibold gap-1 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-muted text-muted-foreground border-border'
                }`}
              >
                {isActive ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <XCircle className="h-3 w-3 shrink-0" />}
                <span>{isActive ? 'Active' : 'Inactive'}</span>
              </Badge>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBackToList}
            className="h-9 gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>All White Labels</span>
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="pb-4 border-b border-border/50">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-primary shrink-0" />
            <span>Brand Identity &amp; Logos</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Served via <code className="font-mono text-[11px] text-primary">site-config.branding</code> for headers, footers, and browser tabs.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {BRANDING_SLOTS.map((slot) => {
              const rawUrl = form.branding[slot.key];
              const previewUrl = rawUrl ? resolveImageUrl(rawUrl) : '';
              const isUploading = uploadingField === slot.key;

              return (
                <div
                  key={slot.key}
                  className="rounded-xl border border-border/70 bg-card overflow-hidden flex flex-col"
                >
                  <input
                    type="file"
                    accept="image/*,.ico,.svg"
                    className="hidden"
                    ref={(el) => {
                      brandingRefs.current[slot.key] = el;
                    }}
                    onChange={(e) => handleBrandingFileChange(e, slot.key)}
                  />

                  <div className="px-3.5 py-2.5 border-b border-border/50 bg-muted/30">
                    <p className="text-xs font-bold text-foreground">{slot.label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{slot.hint}</p>
                  </div>

                  <div
                    onClick={() => brandingRefs.current[slot.key]?.click()}
                    className={`aspect-16/9 flex items-center justify-center p-4 cursor-pointer transition-colors ${
                      slot.key === 'darkLogo' ? 'bg-zinc-900/90 hover:bg-zinc-900' : 'bg-muted/25 hover:bg-muted/45'
                    }`}
                  >
                    {isUploading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    ) : previewUrl ? (
                      <img src={previewUrl} alt={slot.label} className="max-h-20 max-w-full object-contain" />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-muted-foreground text-center">
                        <UploadCloud className="h-6 w-6" />
                        <span className="text-[11px] font-medium">Click to upload</span>
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 border-t border-border/50 flex items-center gap-2 mt-auto">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isUploading}
                      onClick={() => brandingRefs.current[slot.key]?.click()}
                      className="h-8 flex-1 text-xs gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                      <span>{rawUrl ? 'Replace' : 'Upload'}</span>
                    </Button>
                    {rawUrl && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          updateForm((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, [slot.key]: '' },
                          }))
                        }
                        className="h-8 w-8 text-destructive hover:text-destructive shrink-0 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="pb-4 border-b border-border/50">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary shrink-0" />
            <span>Business &amp; Contact Info</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Served via <code className="font-mono text-[11px] text-primary">site-config.contact</code> and root storefront metadata.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">White Label Name</Label>
              <Input
                value={form.name}
                onChange={(e) => updateForm({ name: e.target.value })}
                placeholder="e.g. Surokkha Store"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Custom Domain</Label>
              <Input
                value={form.domain}
                onChange={(e) => updateForm({ domain: e.target.value })}
                placeholder="e.g. surokkhastore.shop"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Order Prefix</Label>
              <Input
                value={form.orderPrefix}
                onChange={(e) => updateForm({ orderPrefix: e.target.value })}
                placeholder="e.g. ST"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs font-semibold">Main Product Collection</Label>
              <Select
                value={form.catalogCollection || 'items'}
                onValueChange={(value) => updateForm({ catalogCollection: value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select product collection" />
                </SelectTrigger>
                <SelectContent>
                  {CATALOG_COLLECTION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Support Email</Label>
              <Input
                type="email"
                value={form.contact.email}
                onChange={(e) => updateContact({ email: e.target.value })}
                placeholder="support@yourdomain.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Phone / Hotline</Label>
              <Input
                value={form.contact.phone}
                onChange={(e) => updateContact({ phone: e.target.value })}
                placeholder="+880 1XXX-XXXXXX"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">WhatsApp Number</Label>
              <Input
                value={form.contact.whatsappNumber}
                onChange={(e) => updateContact({ whatsappNumber: e.target.value })}
                placeholder="8801XXXXXXXXX"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs font-semibold">Store / Office Address</Label>
              <Input
                value={form.contact.address}
                onChange={(e) => updateContact({ address: e.target.value })}
                placeholder="Full street address displayed in footer and invoices"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1 lg:col-span-1">
              <Label className="text-xs font-semibold">Facebook URL</Label>
              <Input
                value={form.contact.facebookUrl}
                onChange={(e) => updateContact({ facebookUrl: e.target.value })}
                placeholder="https://facebook.com/yourpage"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1 lg:col-span-2">
              <Label className="text-xs font-semibold">Instagram URL</Label>
              <Input
                value={form.contact.instagramUrl}
                onChange={(e) => updateContact({ instagramUrl: e.target.value })}
                placeholder="https://instagram.com/yourhandle"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="pb-4 border-b border-border/50">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary shrink-0" />
            <span>Theme &amp; Styling</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Served via <code className="font-mono text-[11px] text-primary">site-config.theme</code> and injected into storefront CSS variables at runtime.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {THEME_COLOR_FIELDS.map((field) => {
              const currentValue =
                field.group === 'root' ? form.theme[field.key] : form.theme.colors[field.key];

              return (
                <div
                  key={field.key}
                  className="rounded-lg border border-border/60 bg-muted/15 p-2.5 space-y-1.5"
                >
                  <Label className="text-[11px] font-semibold text-foreground block truncate">
                    {field.label}
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={toSafePickerHex(currentValue, field.fallback)}
                      onChange={(e) => updateThemeColor(field, e.target.value)}
                      className="h-8 w-9 shrink-0 rounded border border-input bg-transparent p-0.5 cursor-pointer"
                      title={field.label}
                    />
                    <Input
                      value={currentValue}
                      onChange={(e) => updateThemeColor(field, e.target.value)}
                      placeholder={field.fallback}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/50">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Body / Sans Font (fontSans)</Label>
              <Select
                value={form.theme.fontSans || 'Plus Jakarta Sans'}
                onValueChange={(value) =>
                  updateForm((prev) => ({ ...prev, theme: { ...prev.theme, fontSans: value } }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select body font" />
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

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Display / Heading Font (fontDisplay)</Label>
              <Select
                value={form.theme.fontDisplay || 'Space Grotesk'}
                onValueChange={(value) =>
                  updateForm((prev) => ({ ...prev, theme: { ...prev.theme, fontDisplay: value } }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select display font" />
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
        </CardContent>
      </Card>

      <WhiteLabelModulesSection
        form={form}
        onChangeForm={updateForm}
        onUploadFile={handleUploadFile}
        uploadingField={uploadingField}
      />

      <div className="sticky bottom-3 z-20 rounded-xl border border-border bg-card/95 backdrop-blur-sm p-3.5 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={handleCopyEndpoint}
          className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground bg-muted/60 px-3 py-1.5 rounded-lg border border-border/60 min-w-0 cursor-pointer"
          title="Copy public site-config API endpoint"
        >
          <span className="truncate">GET /api/v1/site-config?domain={form.domain || selectedConfig.domain}</span>
          <Copy className="h-3.5 w-3.5 shrink-0" />
        </button>

        <div className="flex items-center gap-2 shrink-0 justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancel}
            disabled={!dirty || saveMutation.isPending}
            className="h-9 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="h-9 gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            ) : (
              <Save className="h-4 w-4 shrink-0" />
            )}
            <span>{saveMutation.isPending ? 'Saving...' : 'Save Changes'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WhiteLabelConfigView;
