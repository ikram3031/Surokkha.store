import { Product } from '../types';

// Normalizes a category name for case-insensitive trimmed comparisons
const normalizeCategory = (category: string): string => category.trim().toLowerCase();

// Computes discount percentage, discount amount, and featured flag for offer-first sorting
const getOfferMetrics = (
  product: Product
): { discountPct: number; discountAmount: number; featured: number } => {
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountAmount =
    hasDiscount && product.originalPrice ? product.originalPrice - product.price : 0;
  const discountPct =
    hasDiscount && product.originalPrice ? (discountAmount / product.originalPrice) * 100 : 0;
  return {
    discountPct,
    discountAmount,
    featured: product.featured ? 1 : 0,
  };
};

// Compares two products by discount percentage, discount amount, then featured status
const compareByBestOffer = (a: Product, b: Product): number => {
  const scoreA = getOfferMetrics(a);
  const scoreB = getOfferMetrics(b);
  if (scoreB.discountPct !== scoreA.discountPct) return scoreB.discountPct - scoreA.discountPct;
  if (scoreB.discountAmount !== scoreA.discountAmount) {
    return scoreB.discountAmount - scoreA.discountAmount;
  }
  return scoreB.featured - scoreA.featured;
};

// Maps recently viewed product IDs to matching products excluding the current product
export const getRecentlyViewedProducts = (
  currentProductId: string,
  recentlyViewedIds: string[],
  allProducts: Product[],
  maxCount = 4
): Product[] => {
  if (!Array.isArray(recentlyViewedIds) || maxCount <= 0) return [];
  const productById = new Map(allProducts.map((product) => [product.id, product]));
  const result: Product[] = [];
  for (const id of recentlyViewedIds) {
    if (id === currentProductId) continue;
    const matched = productById.get(id);
    if (!matched || !matched.inStock) continue;
    result.push(matched);
    if (result.length >= maxCount) break;
  }
  return result;
};

// Returns recommended products prioritized by same category and best offer score
export const getMoreProducts = (
  currentProduct: Product,
  allProducts: Product[],
  maxCount = 8
): Product[] => {
  if (!Array.isArray(allProducts) || maxCount <= 0) return [];
  const targetCategory = normalizeCategory(currentProduct.category || '');
  const candidates = allProducts.filter(
    (product) => product.inStock && product.id !== currentProduct.id
  );
  const sameCategory = candidates
    .filter((product) => normalizeCategory(product.category || '') === targetCategory)
    .sort(compareByBestOffer);
  if (sameCategory.length >= maxCount) {
    return sameCategory.slice(0, maxCount);
  }
  const otherCategories = candidates
    .filter((product) => normalizeCategory(product.category || '') !== targetCategory)
    .sort(compareByBestOffer);
  return [...sameCategory, ...otherCategories].slice(0, maxCount);
};
