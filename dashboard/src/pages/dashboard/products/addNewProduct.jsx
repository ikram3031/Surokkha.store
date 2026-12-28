import { toExtraStockForm } from "@/components/dashboard/inventory/StockItemPicker";
import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate, Link, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronLeft, X, FileJson } from "lucide-react";
import { apiClient, baseURL } from "@/lib/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCategories, useBrands } from "@/lib/category-cache";
import { getApiErrorMessage } from "@/lib/error-handler";
import { clientConfig } from "@/clientConfig";
import { RichTextEditor } from "@/components/dashboard/rich-text-editor";
import { useDashboardStore } from "@/store/use-dashboard-store";
import {
  ProductDetailsCard,
  ProductDataCard,
  LinkToInventoryCard,
  SEOOverviewCard,
  SidebarCards,
  BanglaContentCard,
  ImportJsonDialog,
  bnFormFromProduct,
  bnPayloadFromForm,
  ProductContentCard,
  normalizeBenefits,
  normalizeSections,
  benefitsPayload,
  sectionsPayload,
} from "@/components/dashboard/products";
import { PageHeader } from '@/components/ui/page-header';
import { MobileActionBar } from '@/components/common/MobileActionBar';
import { getProductCollection, useProductCollections } from '@/config/productCollections';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB limit

const emptyVariant = () => ({
  size: "",
  price: "",
  offerPrice: "",
  sku: "",
  imageUrl: "",
  imageFile: null,
  imagePreview: "",
  imageError: "",
  stockStatus: "instock",
});

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const API_BASE = (baseURL || "").replace(/\/$/, "");

// Renders the reusable Add Product form parameterized by storefront site/collection API props
const AddNewProduct = ({
  collectionKey = 'shop',
  apiEndpoint: apiEndpointProp = null,
  queryKey: queryKeyProp = null,
  listRoute: listRouteProp = null,
} = {}) => {
  const navigate = useNavigate();
  const { category: paramCategory, siteKey } = useParams();
  const { collections } = useProductCollections();
  const activeCollection = getProductCollection(siteKey || collectionKey, collections);
  const apiEndpoint = apiEndpointProp || activeCollection.apiEndpoint || "/api/v1/products";
  const queryKey = queryKeyProp || activeCollection.queryKey || "products";
  const listRoute = listRouteProp || activeCollection.route || "/dashboard/products";
  const [searchParams] = useSearchParams();
  const queryCategory = searchParams.get("category");
  const [isCreating, setIsCreating] = useState(false);

  // Draft source info (duplicate banner)
  const [draftSourceName, setDraftSourceName] = useState("");

  const { duplicateDraft, clearDuplicateDraft } = useDashboardStore();

  // 1. Basic details
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [longDescription, setLongDescription] = useState("");
  const [bnContent, setBnContent] = useState(() => bnFormFromProduct({}));
  const [benefits, setBenefits] = useState([]);
  const [sections, setSections] = useState([]);

  // 2. SEO details
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  // 3. Product data & type
  const [productType, setProductType] = useState("");
  const [price, setPrice] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [chargeTax, setChargeTax] = useState(false);
  const [taxRate, setTaxRate] = useState("");
  const [stockStatus, setStockStatus] = useState("instock");
  const [stockItem, setStockItem] = useState(null);
  const [stockQty, setStockQty] = useState(1);
  const [extraStock, setExtraStock] = useState([]);

  // 4. Variant product fields
  const [variants, setVariants] = useState([emptyVariant()]);
  const [attributeGroups, setAttributeGroups] = useState([]);
  const [selectedAttributeGroup, setSelectedAttributeGroup] = useState("");

  // 5. Sidebar & Organization (isActive boolean & Tags)
  const [isActive, setIsActive] = useState(true);
  const [tags, setTags] = useState([]);
  const [categorySlugs, setCategorySlugs] = useState([]);
  const [brandSlugs, setBrandSlugs] = useState([]);
  const [parentBrandSlug, setParentBrandSlug] = useState("");
  const [brandSlug, setBrandSlug] = useState("");
  const [season, setSeason] = useState(["All-Season"]);

  // 6. Media / Upload states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [mainImageFile, setMainImageFile] = useState(null);
  const [mainImageError, setMainImageError] = useState("");
  const fileInputRef = useRef(null);

  const [galleryImages, setGalleryImages] = useState([]);
  const galleryInputRef = useRef(null);

  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  const parentBrands = brands.filter((b) => !b.parent);
  const selectedParentObj = parentBrands.find(
    (pb) =>
      (pb.did && pb.did === parentBrandSlug) ||
      (pb.slug && pb.slug.toLowerCase() === parentBrandSlug?.toLowerCase()) ||
      (pb._id && String(pb._id) === parentBrandSlug)
  );

  const childBrands = selectedParentObj
    ? brands.filter((b) => {
        if (!b.parent) return false;
        const parentVal =
          typeof b.parent === "object"
            ? b.parent?.did || b.parent?.slug || b.parent?._id
            : String(b.parent);
        return (
          parentVal === selectedParentObj.did ||
          parentVal === selectedParentObj.slug ||
          parentVal === selectedParentObj._id ||
          (selectedParentObj.id && parentVal === String(selectedParentObj.id))
        );
      })
    : [];

  // Fills the form from a product object: a duplicated product, or JSON pasted into "Import JSON"
  const applyProductData = (p, { asCopy = false } = {}) => {
    if (asCopy) {
      // The copy gets its own name and slug (slug follows the name until edited) and no SKU, so it saves without clashing
      if (p.name) {
        const copyName = `${p.name} (Copy)`;
        setName(copyName);
        setSlug(slugify(copyName));
        setSlugManual(false);
        setDraftSourceName(p.name);
      }
      setSku("");
    } else {
      if (p.name) setName(p.name);
      if (p.slug) {
        setSlug(p.slug);
        setSlugManual(true);
      } else if (p.name) {
        setSlug(slugify(p.name));
        setSlugManual(false);
      }
      setSku(p.sku || "");
      if (p.metaData?.metaTitle) setMetaTitle(p.metaData.metaTitle);
      if (p.metaData?.metaDescription) setMetaDescription(p.metaData.metaDescription);
    }
    if (p.description) setDescription(p.description);
    if (p.longDescription) setLongDescription(p.longDescription);
    if (p.bn) setBnContent(bnFormFromProduct(p.bn));
    if (Array.isArray(p.benefits)) setBenefits(normalizeBenefits(p.benefits));
    if (Array.isArray(p.sections)) setSections(normalizeSections(p.sections));
    if (p.type) setProductType(p.type);
    if (p.season) {
      setSeason(
        Array.isArray(p.season)
          ? p.season
          : typeof p.season === "string"
          ? p.season.split(",").map((s) => s.trim()).filter(Boolean)
          : ["All-Season"]
      );
    }
    if (typeof p.isActive === "boolean") setIsActive(p.isActive);
    if (p.stockStatus) setStockStatus(p.stockStatus);
    if (p.stockItem) setStockItem(String(p.stockItem._id || p.stockItem));
    if (p.stockQty) setStockQty(Number(p.stockQty) || 1);
    setExtraStock(toExtraStockForm(p.extraStock));

    // Tags
    if (Array.isArray(p.tags) && p.tags.length > 0) {
      setTags(p.tags);
    }

    // Main Image
    const mainImg = p.imageUrl || p.thumbnailUrl;
    if (mainImg) {
      setImagePreview(mainImg);
      setUploadedImageUrl(mainImg);
    }

    // Gallery images
    if (Array.isArray(p.images) && p.images.length > 0) {
      setGalleryImages(
        p.images.map((img, index) => ({
          id: `dup-${index}-${Date.now()}`,
          file: null,
          preview: typeof img === "string" ? img : img?.url || img?.imageUrl || "",
          altText: "",
          isLoaded: true,
        }))
      );
    }

    // Categories (all)
    if (Array.isArray(p.categories) && p.categories.length > 0) {
      setCategorySlugs(
        p.categories
          .map((c) =>
            typeof c === "object" && c !== null ? c.slug || c.did || c._id : String(c)
          )
          .filter(Boolean)
      );
    } else if (p.category) {
      setCategorySlugs([
        typeof p.category === "object"
          ? p.category.slug || p.category.did || p.category._id
          : String(p.category),
      ]);
    }

    // Brands (all)
    if (Array.isArray(p.brand) && p.brand.length > 0) {
      setBrandSlugs(
        p.brand
          .map((b) =>
            typeof b === "object" && b !== null ? b.slug || b.did || b._id : String(b)
          )
          .filter(Boolean)
      );
    } else if (p.brand && typeof p.brand === "string") {
      setBrandSlugs([p.brand]);
    }

    // Simple product fields
    if (p.type === "simple") {
      setPrice(p.price ? String(p.price) : "");
      setOfferPrice(p.offerPrice ? String(p.offerPrice) : "");
    }

    // Variant fields
    if (p.type === "variant" && Array.isArray(p.variants) && p.variants.length > 0) {
      setVariants(
        p.variants.map((v) => ({
          size: v.size || "",
          price: v.price ? String(v.price) : "",
          offerPrice: v.offerPrice ? String(v.offerPrice) : "",
          sku: v.sku || "",
          imageUrl: v.imageUrl || "",
          imagePreview: v.imageUrl || "",
          imageFile: null,
          imageError: "",
          stockStatus: v.stockStatus || "instock",
          stockItem: v.stockItem ? String(v.stockItem) : null,
          stockQty: Number(v.stockQty) || 1,
          extraStock: toExtraStockForm(v.extraStock),
        }))
      );
    }
  };

  // Draft pre-fill: mount-এ একবার চেক করে সব field set করা হয়
  useEffect(() => {
    if (duplicateDraft) applyProductData(duplicateDraft, { asCopy: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [isJsonImportOpen, setIsJsonImportOpen] = useState(false);
  const [importedFromJson, setImportedFromJson] = useState(false);

  useEffect(() => {
    const rawCategory = paramCategory || queryCategory;
    if (!rawCategory || categories.length === 0) return;

    const cleanCategory = decodeURIComponent(rawCategory)
      .replace(/^\/+|\/+$/g, "")
      .trim()
      .toLowerCase();

    if (!cleanCategory) return;

    const matchedCat = categories.find(
      (c) =>
        c.slug?.toLowerCase() === cleanCategory ||
        c.name?.toLowerCase() === cleanCategory ||
        c.slug?.toLowerCase().includes(cleanCategory) ||
        c.name?.toLowerCase().includes(cleanCategory) ||
        c.did?.toLowerCase() === cleanCategory ||
        String(c._id).toLowerCase() === cleanCategory
    );

    if (matchedCat) {
      const catVal = matchedCat.did || matchedCat.slug || String(matchedCat._id);
      setCategorySlugs((prev) => (prev.includes(catVal) ? prev : [...prev, catVal]));
    }
  }, [paramCategory, queryCategory, categories]);

  useEffect(() => {
    const hasAttribute =
      clientConfig?.features?.attribute !== false &&
      clientConfig?.features?.attributes !== false;
    if (!hasAttribute) return;

    const fetchAttributes = async () => {
      try {
        const res = await apiClient.get("/api/v1/dashboard/attributes");
        const rawGroups = res.data?.data || [];
        const sortedGroups = rawGroups.map((g) => ({
          ...g,
          values: Array.isArray(g.values)
            ? [...g.values].sort((a, b) => {
                const nameA = String(a.name || a.size || a || "");
                const nameB = String(b.name || b.size || b || "");
                return nameA.localeCompare(nameB, undefined, {
                  numeric: true,
                  sensitivity: "base",
                });
              })
            : [],
        }));
        setAttributeGroups(sortedGroups);
      } catch (err) {
        console.error("Failed to fetch attributes", err);
      }
    };
    fetchAttributes();
  }, []);

  const handleNameChange = useCallback(
    (value) => {
      setName(value);
      if (!slugManual) {
        setSlug(slugify(value));
      }
    },
    [slugManual]
  );

  // Variant operations
  const addVariant = () => {
    setVariants((prev) => [...prev, emptyVariant()]);
  };

  const addAllPresets = () => {
    const activeGroup = attributeGroups.find(
      (g) => g.slug === selectedAttributeGroup
    );
    if (!activeGroup) {
      toast.error("Please select a Variation Type first.");
      return;
    }

    const newVariants = activeGroup.values.map((val) => ({
      size: val.name,
      price: "",
      offerPrice: "",
      sku: "",
      imageUrl: "",
      imageFile: null,
      imagePreview: "",
    }));

    setVariants(newVariants);
    toast.success(
      `Loaded all ${newVariants.length} presets from "${activeGroup.name}".`
    );
  };

  const removeVariant = (index) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v))
    );
  };

  // Image operations
  const handleImageSelect = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (file.size > MAX_IMAGE_SIZE) {
      setMainImageError(
        "Maximum size exceeded. Please upload an image under 10MB."
      );
      setImagePreview("");
      setMainImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setMainImageError("");
    setImagePreview(URL.createObjectURL(file));
    setMainImageFile(file);
  };

  const removeUploadedImage = () => {
    setImagePreview("");
    setUploadedImageUrl("");
    setMainImageFile(null);
    setMainImageError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSelectExistingFeaturedImage = (url) => {
    if (!url) return;
    setUploadedImageUrl(url);
    setImagePreview(url);
    setMainImageFile(null);
    setMainImageError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSelectExistingGalleryImages = (urls) => {
    const urlList = Array.isArray(urls) ? urls : [urls];
    if (urlList.length === 0) return;

    const remainingSlots = Math.max(0, 5 - galleryImages.length);
    const toAdd = urlList.slice(0, remainingSlots);

    if (urlList.length > remainingSlots) {
      toast.error(`Maximum 5 gallery images allowed. Only ${remainingSlots} were added.`);
    }

    const newImages = toAdd.map((url, idx) => ({
      id: `media-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 6)}`,
      file: null,
      preview: url,
      url,
      altText: "",
      isLoaded: true,
    }));

    setGalleryImages((prev) => [...prev, ...newImages]);
  };

  const handleSelectExistingVariantImage = (index, url) => {
    updateVariant(index, "imageUrl", url || "");
    updateVariant(index, "imagePreview", url || "");
    updateVariant(index, "imageFile", null);
    updateVariant(index, "imageError", "");
  };

  const handleGalleryImageSelect = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    const oversizedFiles = fileList.filter((file) => file.size > MAX_IMAGE_SIZE);

    if (oversizedFiles.length > 0) {
      toast.error(
        oversizedFiles.length === 1
          ? `"${oversizedFiles[0].name}" exceeds 10MB limit. Please upload images under 10MB.`
          : `${oversizedFiles.length} images exceed the 10MB limit and were skipped.`
      );
    }

    const validFiles = fileList.filter((file) => file.size <= MAX_IMAGE_SIZE);
    if (validFiles.length === 0) {
      if (galleryInputRef.current) galleryInputRef.current.value = "";
      return;
    }

    if (galleryImages.length + validFiles.length > 5) {
      toast.error("Maximum 5 gallery images allowed.");
    }

    const remainingSlots = Math.max(0, 5 - galleryImages.length);
    const filesToAdd = validFiles.slice(0, remainingSlots);

    const newImages = filesToAdd.map((file) => ({
      id: `new-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file,
      preview: URL.createObjectURL(file),
      altText: "",
    }));

    setGalleryImages((prev) => [...prev, ...newImages]);
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const removeGalleryImage = (id) => {
    setGalleryImages((prev) => prev.filter((img) => img.id !== id));
  };

  const updateGalleryAltText = (id, altText) => {
    setGalleryImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, altText } : img))
    );
  };

  const handleVariantImageSelect = (index, e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (file.size > MAX_IMAGE_SIZE) {
      updateVariant(
        index,
        "imageError",
        "Maximum size exceeded. Image must be under 10MB."
      );
      updateVariant(index, "imageFile", null);
      updateVariant(index, "imagePreview", "");
      e.target.value = "";
      return;
    }

    updateVariant(index, "imageError", "");
    updateVariant(index, "imageFile", file);
    updateVariant(index, "imagePreview", URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    if (!name.trim()) {
      toast.error("Product name is required.");
      return;
    }
    if (!slug.trim()) {
      toast.error("Product slug is required.");
      return;
    }
    if (!description.trim()) {
      toast.error("Product description is required.");
      return;
    }

    if (!productType) {
      toast.error("Please select a Product Type (Simple or Variable).");
      return;
    }

    if (productType === "simple") {
      if (!price || Number(price) <= 0) {
        toast.error("Base price must be greater than 0.");
        return;
      }
    } else {
      const validVariants = variants.filter((v) => v.size.trim() && v.price);
      if (validVariants.length === 0) {
        toast.error("At least one variant with size and price is required.");
        return;
      }
    }

    if (!mainImageFile && !uploadedImageUrl) {
      toast.error(
        "Product featured image is required. Please upload an image."
      );
      return;
    }

    setIsCreating(true);
    let uploadToastId = null;
    try {
      const hasFilesToUpload = Boolean(
        mainImageFile ||
        variants.some((v) => v.imageFile) ||
        galleryImages.some((img) => img.file)
      );

      if (hasFilesToUpload) {
        uploadToastId = toast.loading("Uploading product images...");
      }

      let finalMainImageUrl = uploadedImageUrl || "";
      let finalThumbnailUrl = "";
      if (mainImageFile) {
        const formData = new FormData();
        formData.append("image", mainImageFile);
        formData.append("type", "product");
        formData.append("productSlug", slug.trim());
        const uploadRes = await apiClient.post(`/api/v1/images/upload`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        finalMainImageUrl =
          uploadRes.data?.data?.imageUrl || uploadRes.data?.imageUrl || "";
        finalThumbnailUrl =
          uploadRes.data?.data?.thumbnailUrl ||
          uploadRes.data?.thumbnailUrl ||
          "";
      }

      const uploadedVariants = [];
      const validVariants = variants.filter((v) => v.size.trim() && v.price);

      for (let i = 0; i < validVariants.length; i++) {
        const v = validVariants[i];
        let varImageUrl = v.imageUrl || "";

        if (v.imageFile) {
          const formData = new FormData();
          formData.append("image", v.imageFile);
          formData.append("type", "product");
          formData.append("productSlug", slug.trim());
          if (v.size.trim()) {
            formData.append("variantName", v.size.trim());
          }
          const uploadRes = await apiClient.post(
            `/api/v1/images/upload`,
            formData,
            { headers: { "Content-Type": "multipart/form-data" } }
          );
          varImageUrl = uploadRes.data?.data?.imageUrl || "";
        }

        uploadedVariants.push({
          size: v.size.trim(),
          price: parseFloat(v.price),
          offerPrice: v.offerPrice ? parseFloat(v.offerPrice) : null,
          sku: v.sku.trim(),
          sortOrder: i,
          imageUrl: varImageUrl || null,
          stockStatus: v.stockStatus || "instock",
          stockItem: v.stockItem ? String(v.stockItem) : null,
          stockQty: Number(v.stockQty) || 1,
          extraStock: toExtraStockForm(v.extraStock),
        });
      }

      const uploadedGalleryImages = [];
      for (let i = 0; i < galleryImages.length; i++) {
        const item = galleryImages[i];
        if (item.file) {
          const formData = new FormData();
          formData.append("image", item.file);
          formData.append("type", "product");
          formData.append("productSlug", slug.trim());
          const uploadRes = await apiClient.post(`/api/v1/images/upload`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          const uploadedUrl =
            uploadRes.data?.data?.imageUrl || uploadRes.data?.imageUrl || "";
          if (uploadedUrl) {
            uploadedGalleryImages.push(uploadedUrl);
          }
        } else if (item.url || item.preview) {
          const existingUrl = item.url || item.preview;
          if (typeof existingUrl === "string" && existingUrl.trim()) {
            uploadedGalleryImages.push(existingUrl.trim());
          }
        }
      }

      if (uploadToastId) {
        toast.dismiss(uploadToastId);
        uploadToastId = null;
      }

      const body = {
        name: name.trim(),
        slug: slug.trim(),
        sku: sku.trim(),
        description: description.trim(),
        longDescription: longDescription.trim(),
        bn: bnPayloadFromForm(bnContent),
        benefits: benefitsPayload(benefits),
        sections: sectionsPayload(sections),
        type: productType,
        imageUrl: finalMainImageUrl || "",
        thumbnailUrl: finalThumbnailUrl || finalMainImageUrl || "",
        season,
        chargeTax,
        taxRate: chargeTax && taxRate ? parseFloat(taxRate) : null,
        isActive: Boolean(isActive),
        stockStatus: stockStatus || "instock",
        stockItem: productType === "simple" ? stockItem : null,
        stockQty: productType === "simple" ? stockQty : 1,
        extraStock: productType === "simple" ? toExtraStockForm(extraStock) : [],
        tags: Array.isArray(tags) ? tags : [],
        images: uploadedGalleryImages,
        metaData: {
          metaTitle: metaTitle.trim(),
          metaDescription: metaDescription.trim(),
        },
      };

      if (categorySlugs.length > 0) {
        body.categories = categorySlugs;
        body.category = categorySlugs[0];
      } else {
        body.categories = [];
      }

      if (brandSlugs.length > 0) {
        body.brand = brandSlugs;
        body.brands = brandSlugs;
      } else {
        body.brand = [];
      }

      if (productType === "simple") {
        body.price = parseFloat(price);
        body.offerPrice = offerPrice ? parseFloat(offerPrice) : null;
      } else {
        body.variants = uploadedVariants;
      }

      await apiClient.post(apiEndpoint, body);
      toast.success("Product published successfully!");
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      clearDuplicateDraft();
      navigate(listRoute);
    } catch (err) {
      if (uploadToastId) {
        toast.dismiss(uploadToastId);
      }
      toast.error(getApiErrorMessage(err, "Failed to create product."));
    } finally {
      setIsCreating(false);
    }
  };

  const getFullPreviewUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  // Scrolls smoothly to a form section by element id
  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 pb-24 md:p-4 md:pb-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <PageHeader
          back={listRoute}
          title={draftSourceName ? 'Duplicate Product' : `Add New Product (${activeCollection.prefix})`}
          actions={
            <>
              <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => setIsJsonImportOpen(true)}
              className="text-xs font-semibold cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 mr-1.5" /> Import JSON
            </Button>
            <Button
              variant="cancel"
              type="button"
              onClick={() => {
                clearDuplicateDraft();
                navigate(listRoute);
              }}
              className="text-xs font-semibold cursor-pointer"
            >
              Discard
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setIsActive(false);
                toast.success("Draft status set (Inactive). Click Publish to save.");
              }}
              className="text-xs font-semibold"
            >
              Save Draft
            </Button>
            <Button
              type="submit"
              disabled={isCreating || isUploading}
              className="text-xs font-semibold"
            >
              {isCreating ? "Publishing..." : "Publish"}
            </Button>
          </div>
            </>
          }
        />

        <nav aria-label="Product form sections" className="sticky top-0 z-20 -mx-1 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-border/80 bg-card/95 px-2.5 py-2 backdrop-blur-md">
          {[
            { id: "sec-details", label: "Basic Info" },
            { id: "sec-pricing", label: "Pricing & Variants" },
            { id: "sec-inventory", label: "Inventory" },
            { id: "sec-description", label: "Description" },
            { id: "sec-bangla", label: "Content & Bangla" },
            { id: "sec-sidebar", label: "Media & Taxonomies" },
            { id: "sec-seo", label: "SEO" },
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="shrink-0 cursor-pointer rounded-lg border border-border/70 bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {sec.label}
            </button>
          ))}
        </nav>

        {importedFromJson && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-4 py-2.5 text-sm">
            <span className="text-emerald-700 dark:text-emerald-400">
              <span className="font-semibold">JSON থেকে ফর্ম ভরা হয়েছে।</span> ছবি দিন, সব দেখে নিয়ে Publish করুন।
            </span>
            <button
              type="button"
              onClick={() => setImportedFromJson(false)}
              className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors flex-shrink-0"
              title="Hide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <ImportJsonDialog
          open={isJsonImportOpen}
          onOpenChange={setIsJsonImportOpen}
          categories={categories}
          onApply={(data) => {
            applyProductData(data);
            setImportedFromJson(true);
            toast.success("JSON থেকে ফর্ম ভরা হয়েছে");
          }}
        />

        {/* Content Layout Grid */}
        {draftSourceName && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/8 px-4 py-2.5 text-sm">
            <span className="text-amber-700 dark:text-amber-400">
              <span className="font-semibold">Duplicated from:</span>{' '}
              <span className="opacity-80">&ldquo;{draftSourceName}&rdquo;</span>
              {' '}— Review and update before publishing.
            </span>
            <button
              type="button"
              onClick={clearDuplicateDraft}
              className="text-amber-600 hover:text-amber-800 dark:hover:text-amber-300 transition-colors flex-shrink-0"
              title="Clear draft"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Content Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          {/* Left Column: Form Details */}
          <div className="contents lg:block lg:space-y-6">
            <div id="sec-details" className="order-2 scroll-mt-16">
              <ProductDetailsCard
                name={name}
                handleNameChange={handleNameChange}
                slug={slug}
                setSlug={setSlug}
                slugManual={slugManual}
                setSlugManual={setSlugManual}
                sku={sku}
                setSku={setSku}
                description={description}
                setDescription={setDescription}
              />
            </div>

            <div id="sec-pricing" className="order-4 scroll-mt-16">
              <ProductDataCard
                productType={productType}
                setProductType={setProductType}
                price={price}
                setPrice={setPrice}
                offerPrice={offerPrice}
                setOfferPrice={setOfferPrice}
                chargeTax={chargeTax}
                setChargeTax={setChargeTax}
                taxRate={taxRate}
                setTaxRate={setTaxRate}
                stockItem={stockItem}
                setStockItem={setStockItem}
                stockQty={stockQty}
                setStockQty={setStockQty}
                extraStock={extraStock}
                setExtraStock={setExtraStock}
                onPickStockItem={(piece) => { if (!name.trim()) handleNameChange(piece.name || piece.shortName); }}
                variants={variants}
                attributeGroups={attributeGroups}
                selectedAttributeGroup={selectedAttributeGroup}
                setSelectedAttributeGroup={setSelectedAttributeGroup}
                addAllPresets={addAllPresets}
                addVariant={addVariant}
                removeVariant={removeVariant}
                updateVariant={updateVariant}
                handleVariantImageSelect={handleVariantImageSelect}
                onSelectVariantMedia={handleSelectExistingVariantImage}
                getFullPreviewUrl={getFullPreviewUrl}
                clientConfig={clientConfig}
              />
            </div>

            <div id="sec-inventory" className="order-5 scroll-mt-16">
              <LinkToInventoryCard
                productType={productType}
                stockItem={stockItem}
                setStockItem={setStockItem}
                stockQty={stockQty}
                setStockQty={setStockQty}
                extraStock={extraStock}
                setExtraStock={setExtraStock}
                onPickStockItem={(piece) => { if (!name.trim()) handleNameChange(piece.name || piece.shortName); }}
                variants={variants}
                updateVariant={updateVariant}
              />
            </div>

            {/* Long Description Card */}
            <div id="sec-description" className="order-6 scroll-mt-16 rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-foreground block">
                  Long Description (Optional)
                </label>
                <RichTextEditor
                  placeholder="Write a detailed long description for this product..."
                  value={longDescription}
                  onChange={(val) => setLongDescription(val)}
                />
              </div>
            </div>

            <div id="sec-bangla" className="order-8 space-y-6 scroll-mt-16">
              <ProductContentCard
                benefits={benefits}
                setBenefits={setBenefits}
                sections={sections}
                setSections={setSections}
              />
              <BanglaContentCard bn={bnContent} setBn={setBnContent} />
            </div>
          </div>

          <div className="contents lg:block lg:space-y-6">
            <div id="sec-sidebar" className="order-1 lg:order-none scroll-mt-16" />
            <SidebarCards
              splitMobileOrder
              productSlug={slug}
              isActive={isActive}
              setIsActive={setIsActive}
              imagePreview={imagePreview}
              mainImageError={mainImageError}
              fileInputRef={fileInputRef}
              handleImageSelect={handleImageSelect}
              removeUploadedImage={removeUploadedImage}
              onSelectFeaturedMedia={handleSelectExistingFeaturedImage}
              galleryImages={galleryImages}
              galleryInputRef={galleryInputRef}
              handleGalleryImageSelect={handleGalleryImageSelect}
              removeGalleryImage={removeGalleryImage}
              onSelectGalleryMedia={handleSelectExistingGalleryImages}
              categorySlugs={categorySlugs}
              setCategorySlugs={setCategorySlugs}
              categories={categories}
              brandSlugs={brandSlugs}
              setBrandSlugs={setBrandSlugs}
              parentBrands={parentBrands}
              childBrands={childBrands}
              brands={brands}
              season={season}
              setSeason={setSeason}
              tags={tags}
              setTags={setTags}
              clientConfig={clientConfig}
              getFullPreviewUrl={getFullPreviewUrl}
            />

            <div id="sec-seo" className="order-9 lg:order-none scroll-mt-16">
              <SEOOverviewCard
                metaTitle={metaTitle}
                setMetaTitle={setMetaTitle}
                metaDescription={metaDescription}
                setMetaDescription={setMetaDescription}
              />
            </div>
          </div>
        </div>

        <MobileActionBar>
          <Button
            variant="cancel"
            type="button"
            onClick={() => {
              clearDuplicateDraft();
              navigate(listRoute);
            }}
            className="text-xs font-semibold cursor-pointer"
          >
            Discard
          </Button>
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              setIsActive(false);
              toast.success("Draft status set (Inactive). Click Publish to save.");
            }}
            className="flex-1 text-xs font-semibold"
          >
            Save Draft
          </Button>
          <Button
            type="submit"
            disabled={isCreating || isUploading}
            className="flex-1 text-xs font-semibold"
          >
            {isCreating ? "Publishing..." : "Publish"}
          </Button>
        </MobileActionBar>
      </form>
    </div>
  );
};

export default AddNewProduct;
