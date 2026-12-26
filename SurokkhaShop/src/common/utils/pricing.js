// Returns true when a product is a variant product or has non-empty variants
export const hasProductVariants = (prod) =>
  Boolean(prod && (prod.type === 'variant' || prod.type === 'variable' || (Array.isArray(prod.variants) && prod.variants.length > 0)));

// Resolves the effective unit selling price for a product or variant without double-discounting
export const getEffectiveUnitPrice = (entity, fallback = 0) => {
  if (!entity || typeof entity !== 'object') return Number(fallback) || 0;
  const base = Number(entity.regularPrice || entity.price || 0);
  const offer = Number(entity.offerPrice);
  if (Number.isFinite(offer) && offer > 0 && (!base || offer < base)) {
    return offer;
  }
  const direct = Number(entity.price || entity.regularPrice || 0);
  return Number.isFinite(direct) && direct > 0 ? direct : (Number(fallback) || 0);
};

// Finds a matching variant in prod.variants by size, _id, id, or name
export const resolveVariant = (prod, variantKey) => {
  if (!prod || !Array.isArray(prod.variants) || variantKey == null || variantKey === '') return null;
  const key = String(variantKey);
  return prod.variants.find((v) => v && (String(v.size || '') === key || String(v._id || v.id || v.name || '') === key)) || null;
};

// Returns true when a variant is marked out of stock or has zero stockAmount
export const isVariantOutOfStock = (variant) =>
  Boolean(variant && (variant.isOutOfStock || variant.stockStatus === 'outofstock' || variant.stockStatus === 'out_of_stock' || variant.stockAmount === 0));

// Computes the minimum and maximum effective selling prices across a product or its variants
export const getProductMinMaxEffectivePrice = (prod) => {
  const eff = getEffectiveUnitPrice(prod);
  if (!hasProductVariants(prod) || !Array.isArray(prod.variants) || prod.variants.length === 0) {
    return { min: eff, max: eff };
  }
  const prices = prod.variants.map((v) => getEffectiveUnitPrice(v)).filter((p) => p > 0);
  if (prices.length === 0) return { min: eff, max: eff };
  return { min: Math.min(...prices), max: Math.max(...prices) };
};
