import { useRef, useState } from 'react';
import {
  FileText,
  GalleryHorizontal,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Share2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { resolveImageUrl } from '@/lib/api-client';
import { createEmptySlide } from './whiteLabelUtils';

const MODULE_TABS = [
  { id: 'cms', label: 'CMS Content', icon: FileText },
  { id: 'slider', label: 'Hero Slider', icon: GalleryHorizontal },
  { id: 'seo', label: 'General SEO', icon: Search },
  { id: 'pixel', label: 'Meta Pixel', icon: Share2 },
];

// Renders Section 4: Per-White-Label Dynamic Modules (CMS Content, Hero Slider, General SEO, Meta Pixel)
const WhiteLabelModulesSection = ({ form, onChangeForm, onUploadFile, uploadingField }) => {
  const [activeTab, setActiveTab] = useState('cms');
  const slideInputRefs = useRef({});
  const ogInputRef = useRef(null);

  const updateCms = (patch) => {
    onChangeForm((prev) => ({ ...prev, cms: { ...prev.cms, ...patch } }));
  };

  const updateSeo = (patch) => {
    onChangeForm((prev) => ({ ...prev, seo: { ...prev.seo, ...patch } }));
  };

  const updatePixel = (patch) => {
    onChangeForm((prev) => ({ ...prev, pixel: { ...prev.pixel, ...patch } }));
  };

  const addSlide = () => {
    onChangeForm((prev) => ({ ...prev, slides: [...prev.slides, createEmptySlide()] }));
  };

  const updateSlide = (index, patch) => {
    onChangeForm((prev) => ({
      ...prev,
      slides: prev.slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)),
    }));
  };

  const removeSlide = (index) => {
    onChangeForm((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, i) => i !== index),
    }));
  };

  const handleSlideImageUpload = async (e, index) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await onUploadFile(file, `slide-${index}`);
    if (url) updateSlide(index, { image: url });
  };

  const handleOgImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await onUploadFile(file, 'ogImage');
    if (url) updateSeo({ ogImage: url });
  };

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader className="pb-4 border-b border-border/50 space-y-4">
        <div>
          <CardTitle className="text-base font-bold">Per-White-Label Dynamic Modules</CardTitle>
          <CardDescription className="text-xs">
            Override CMS copy, homepage hero slides, SEO metadata, and Meta Pixel credentials exclusively for this domain.
          </CardDescription>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {MODULE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted/40 text-muted-foreground border-border/60 hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {activeTab === 'cms' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Announcement Bar Text</Label>
              <Input
                placeholder="e.g. Free discreet shipping nationwide on orders over ৳1,500"
                value={form.cms.announcement}
                onChange={(e) => updateCms({ announcement: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Footer Copyright Text</Label>
              <Input
                placeholder="e.g. © 2026 Your Brand. All rights reserved."
                value={form.cms.copyright}
                onChange={(e) => updateCms({ copyright: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Footer About Summary</Label>
              <Textarea
                rows={3}
                placeholder="Short brand story displayed in the storefront footer."
                value={form.cms.about}
                onChange={(e) => updateCms({ about: e.target.value })}
              />
            </div>
          </div>
        )}

        {activeTab === 'slider' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-muted-foreground">
                Configure homepage hero slides ({form.slides.length} total).
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addSlide}
                className="h-8 gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Add Slide</span>
              </Button>
            </div>

            {form.slides.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-2">
                <p className="text-xs font-semibold text-foreground">No custom hero slides yet</p>
                <p className="text-[11px] text-muted-foreground">
                  Add slides here to override the default storefront hero slider for this domain.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {form.slides.map((slide, index) => {
                  const isUploadingSlide = uploadingField === `slide-${index}`;
                  const previewUrl = slide.image ? resolveImageUrl(slide.image) : '';

                  return (
                    <div
                      key={slide._key}
                      className="rounded-xl border border-border/70 bg-muted/15 p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary" className="font-mono text-[11px] whitespace-nowrap shrink-0">
                          Slide #{index + 1}
                        </Badge>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => removeSlide(index)}
                          className="h-7 px-2 text-xs text-destructive hover:text-destructive gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Remove</span>
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-[1fr_14rem] gap-4">
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-xs font-semibold">Title</Label>
                              <Input
                                placeholder="e.g. Premium Wellness Essentials"
                                value={slide.title}
                                onChange={(e) => updateSlide(index, { title: e.target.value })}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs font-semibold">Badge</Label>
                              <Input
                                placeholder="e.g. New Arrival"
                                value={slide.badge}
                                onChange={(e) => updateSlide(index, { badge: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Subtitle</Label>
                            <Textarea
                              rows={2}
                              placeholder="Short supporting headline for this slide"
                              value={slide.subtitle}
                              onChange={(e) => updateSlide(index, { subtitle: e.target.value })}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-xs font-semibold">CTA Label</Label>
                              <Input
                                placeholder="e.g. Shop Now"
                                value={slide.ctaText}
                                onChange={(e) => updateSlide(index, { ctaText: e.target.value })}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs font-semibold">CTA Link</Label>
                              <Input
                                placeholder="e.g. /shop"
                                value={slide.ctaLink}
                                onChange={(e) => updateSlide(index, { ctaLink: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Image URL</Label>
                            <Input
                              placeholder="https://... or /uploads/..."
                              value={slide.image}
                              onChange={(e) => updateSlide(index, { image: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-semibold">Slide Image</Label>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            ref={(el) => {
                              slideInputRefs.current[slide._key] = el;
                            }}
                            onChange={(e) => handleSlideImageUpload(e, index)}
                          />
                          <div
                            onClick={() => slideInputRefs.current[slide._key]?.click()}
                            className="aspect-16/10 rounded-lg border border-dashed border-border bg-background flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/50 transition-colors"
                          >
                            {isUploadingSlide ? (
                              <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            ) : previewUrl ? (
                              <img src={previewUrl} alt={slide.title || 'Slide'} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex flex-col items-center gap-1 text-muted-foreground p-3 text-center">
                                <UploadCloud className="h-6 w-6" />
                                <span className="text-[11px] font-medium">Upload Slide Image</span>
                              </div>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isUploadingSlide}
                            onClick={() => slideInputRefs.current[slide._key]?.click()}
                            className="w-full h-8 text-xs gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                            <span>{slide.image ? 'Replace Image' : 'Upload Image'}</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'seo' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Meta Title</Label>
                <Input
                  placeholder="e.g. Brand Name | Online Store"
                  value={form.seo.title}
                  onChange={(e) => updateSeo({ title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Meta Keywords</Label>
                <Input
                  placeholder="comma, separated, keywords"
                  value={form.seo.keywords}
                  onChange={(e) => updateSeo({ keywords: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Meta Description</Label>
              <Textarea
                rows={3}
                placeholder="Search engine description snippet (140-160 characters recommended)."
                value={form.seo.description}
                onChange={(e) => updateSeo({ description: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold">OG Image</Label>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={ogInputRef}
                onChange={handleOgImageUpload}
              />
              <div className="grid grid-cols-1 sm:grid-cols-[12rem_1fr] gap-4 items-start">
                <div
                  onClick={() => ogInputRef.current?.click()}
                  className="aspect-16/9 rounded-lg border border-dashed border-border bg-muted/30 flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/50"
                >
                  {uploadingField === 'ogImage' ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : form.seo.ogImage ? (
                    <img
                      src={resolveImageUrl(form.seo.ogImage)}
                      alt="OG Preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-muted-foreground p-2 text-center">
                      <ImageIcon className="h-5 w-5" />
                      <span className="text-[10px]">1200x630</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Input
                    placeholder="https://... or /uploads/..."
                    value={form.seo.ogImage}
                    onChange={(e) => updateSeo({ ogImage: e.target.value })}
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploadingField === 'ogImage'}
                      onClick={() => ogInputRef.current?.click()}
                      className="h-8 gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                      <span>Upload OG Image</span>
                    </Button>
                    {form.seo.ogImage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => updateSeo({ ogImage: '' })}
                        className="h-8 text-xs text-destructive hover:text-destructive whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'pixel' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Meta Pixel ID</Label>
                <Input
                  placeholder="e.g. 123456789012345"
                  value={form.pixel.pixelId}
                  onChange={(e) => updatePixel({ pixelId: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Test Event Code (Optional)</Label>
                <Input
                  placeholder="e.g. TEST12345"
                  value={form.pixel.testEventCode}
                  onChange={(e) => updatePixel({ testEventCode: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Conversions API Token</Label>
              <Input
                type="password"
                placeholder="EAAB..."
                value={form.pixel.accessToken}
                onChange={(e) => updatePixel({ accessToken: e.target.value })}
              />
            </div>

            <label className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/20 p-3 cursor-pointer">
              <Checkbox
                checked={Boolean(form.pixel.enabled)}
                onCheckedChange={(checked) => updatePixel({ enabled: Boolean(checked) })}
              />
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-foreground block">Enable Meta Pixel</span>
                <span className="text-[11px] text-muted-foreground block">
                  Inject browser pixel and server-side Conversions API events for this White Label domain.
                </span>
              </div>
            </label>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WhiteLabelModulesSection;
