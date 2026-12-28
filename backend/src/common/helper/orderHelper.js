// Generic order domain utilities: validation and number generation.
import mongoose from 'mongoose';
import { OrderModel } from '../models/order.model.js';
import { StorefrontModel, normalizeDomain } from '../models/storefront.model.js';
import { config, getClientPolicy } from '../config/index.js';
import { nextFormattedId } from '../services/idFormat.service.js';

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// Pushes address detail errors (minimum address length, mandatory thana/area) per client checkout policy
const validateAddressDetail = (info, prefix, errors, { areaOptional = false } = {}) => {
  const minAddressLength = Number(getClientPolicy('checkout.minAddressLength', 0)) || 0;
  const requireArea = getClientPolicy('checkout.requireArea', false) === true;
  const address = typeof info?.address === 'string' ? info.address.trim() : '';
  const thana = typeof info?.thana === 'string' ? info.thana.trim() : '';
  if (address && minAddressLength > 0 && address.length < minAddressLength) {
    errors.push(`${prefix}.address must be at least ${minAddressLength} characters (house, road, area)`);
  }
  if (requireArea && !areaOptional && !thana) {
    errors.push(`${prefix}.thana (area) is required`);
  }
};

// Validates incoming checkout and manual order payloads against tenant policies
export const validateOrderPayload = (body) => {
  const errors = [];

  if (!body || typeof body !== 'object') {
    return ['Request body must be a valid JSON object'];
  }

  const isInstore = body.orderType === 'instore';
  const isCustom = body.orderType === 'custom';
  const isLead = body.isLead === true;
  const orderPrefix = String(body.orderPrefix || '').trim().toUpperCase();
  const siteKeyLower = String(body.siteKey || '').trim().toLowerCase();
  const isStoreSite = Boolean(siteKeyLower) || Boolean(String(body.clientDomain || '').trim());
  const isEmailOptional = isLead || Boolean(orderPrefix) || isStoreSite;
  const addressOpts = { areaOptional: isLead || Boolean(orderPrefix) || isStoreSite };

  const billing = body.billingInfo || {};
  const hasBillingInfo = !!body.billingInfo;
  const fullName = hasBillingInfo ? billing.fullName : body.fullName;
  const phone = hasBillingInfo ? billing.phone : body.phone;
  const email = hasBillingInfo ? billing.email : body.email;
  const address = hasBillingInfo ? billing.address : body.address;
  const district = hasBillingInfo ? billing.district : body.district;

  if (typeof fullName !== 'string' || fullName.trim() === '') {
    errors.push('billingInfo.fullName is required');
  }
  if (typeof phone !== 'string' || phone.trim() === '') {
    errors.push('billingInfo.phone is required');
  }

  if (!isInstore && !isCustom) {
    if (typeof email !== 'string' || email.trim() === '') {
      if (!isEmailOptional) errors.push('billingInfo.email is required');
    } else if (!isValidEmail(email)) {
      errors.push('billingInfo.email must be a valid email address');
    }

    if (typeof address !== 'string' || address.trim() === '') {
      errors.push('billingInfo.address is required');
    }
    if (!isLead && (typeof district !== 'string' || district.trim() === '')) {
      errors.push('billingInfo.district is required');
    }
    validateAddressDetail(hasBillingInfo ? billing : body, 'billingInfo', errors, addressOpts);
  } else if (isCustom) {
    if (typeof address !== 'string' || address.trim() === '') {
      errors.push('billingInfo.address is required');
    }
    if (!isLead && (typeof district !== 'string' || district.trim() === '')) {
      errors.push('billingInfo.district is required');
    }
    if (email && typeof email === 'string' && email.trim() !== '') {
      if (!isValidEmail(email)) {
        errors.push('billingInfo.email must be a valid email address');
      }
    }
  } else if (email && typeof email === 'string' && email.trim() !== '') {
    if (!isValidEmail(email)) {
      errors.push('billingInfo.email must be a valid email address');
    }
  }

  const shipToDifferent = body.shipToDifferentAddress === true || (body.shippingInfo && typeof body.shippingInfo === 'object' && Object.keys(body.shippingInfo).length > 0);

  if (shipToDifferent && !isInstore) {
    const shipping = body.shippingInfo || {};
    if (typeof shipping.fullName !== 'string' || shipping.fullName.trim() === '') {
      errors.push('shippingInfo.fullName is required when shipping to a different address');
    }
    if (typeof shipping.phone !== 'string' || shipping.phone.trim() === '') {
      errors.push('shippingInfo.phone is required when shipping to a different address');
    }
    if (typeof shipping.address !== 'string' || shipping.address.trim() === '') {
      errors.push('shippingInfo.address is required when shipping to a different address');
    }
    if (typeof shipping.district !== 'string' || shipping.district.trim() === '') {
      errors.push('shippingInfo.district is required when shipping to a different address');
    }
    if (!isCustom) {
      validateAddressDetail(shipping, 'shippingInfo', errors, addressOpts);
    }
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push('items must be a non-empty array');
  }

  if (typeof body.paymentMethod !== 'string' || body.paymentMethod.trim() === '') {
    errors.push('paymentMethod is required');
  }

  return errors;
};

// Custom order numbers: AC001…AC999, BC001…BC999, …, ZC999, AAC001… (letters count like spreadsheet columns).
const lettersToIndex = (letters) => [...letters].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0);
const indexToLetters = (index) => {
  let out = '';
  for (let n = index; n > 0; n = Math.floor((n - 1) / 26)) out = String.fromCharCode(65 + ((n - 1) % 26)) + out;
  return out;
};

export const buildCustomOrderNumber = async () => {
  const existing = await OrderModel.find({ orderNumber: { $regex: '^[A-Z]+C\\d{3}$' } })
    .select('orderNumber')
    .lean();

  let last = 0; // position in the overall sequence: (letterIndex - 1) * 999 + serial
  for (const { orderNumber } of existing) {
    const letters = orderNumber.slice(0, -4);
    const serial = parseInt(orderNumber.slice(-3), 10);
    if (!serial) continue;
    const position = (lettersToIndex(letters) - 1) * 999 + serial;
    if (position > last) last = position;
  }

  const next = last + 1;
  const letterIndex = Math.floor((next - 1) / 999) + 1;
  const serial = ((next - 1) % 999) + 1;
  return `${indexToLetters(letterIndex)}C${String(serial).padStart(3, '0')}`;
};

const STORE_SERIALS_PER_BATCH = 99;

// Generates batched yearly store order numbers using the resolved storefront prefix
const buildStoreOrderNumber = async (storePrefix) => {
  const cleanPrefix = String(storePrefix || '').trim().toUpperCase();
  const yy = String(new Date().getFullYear()).slice(-2);
  const escaped = cleanPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^(\\d+)${escaped}${yy}(\\d{2})$`);
  const existing = await OrderModel.find({ orderNumber: { $regex: `^\\d+${escaped}${yy}\\d{2}$` } })
    .select('orderNumber')
    .lean();

  let last = 0;
  for (const { orderNumber } of existing) {
    const m = pattern.exec(orderNumber);
    if (!m) continue;
    const position = Number(m[1]) * STORE_SERIALS_PER_BATCH + Number(m[2]);
    if (position > last) last = position;
  }

  const next = last + 1;
  const batch = Math.floor((next - 1) / STORE_SERIALS_PER_BATCH);
  const serial = ((next - 1) % STORE_SERIALS_PER_BATCH) + 1;
  return `${batch}${cleanPrefix}${yy}${String(serial).padStart(2, '0')}`;
};

// Loads active storefronts from DB when connected for dynamic prefix and ID type resolution
const loadActiveStorefronts = async () => {
  if (mongoose.connection?.readyState !== 1) return [];
  return StorefrontModel.find({ status: 'active' })
    .sort({ createdAt: 1 })
    .select('slug domain orderPrefix catalogCollection')
    .lean()
    .catch(() => []);
};

// Resolves which Business Settings ID format an order uses from StorefrontModel and config.sites
const orderIdType = (orderTypeParam, customPrefix, siteOrDomain, context = {}) => {
  const prefix = String(customPrefix || '').trim().toUpperCase();
  const site = String(siteOrDomain || '').trim().toLowerCase();
  const {
    shopSiteConfig = null,
    storeSiteConfig = null,
    shopStorefront = null,
    storeStorefront = null,
    matchedStorefront = null,
  } = context;
  if (orderTypeParam === 'custom' || orderTypeParam === 'co') return 'orderCustom';
  if (orderTypeParam === true || orderTypeParam === 'instore' || orderTypeParam === 'is') return 'orderInstore';

  const storePrefix = String(storeStorefront?.orderPrefix || storeSiteConfig?.orderPrefix || '').trim().toUpperCase();
  const shopPrefix = String(shopStorefront?.orderPrefix || shopSiteConfig?.orderPrefix || config.orderPrefix || '').trim().toUpperCase();
  const storeSlug = String(storeStorefront?.slug || storeSiteConfig?.key || '').trim().toLowerCase();
  const shopSlug = String(shopStorefront?.slug || shopSiteConfig?.key || '').trim().toLowerCase();
  const effectivePrefix = prefix || String(matchedStorefront?.orderPrefix || '').trim().toUpperCase();

  if (
    (storePrefix && effectivePrefix === storePrefix) ||
    (storeSlug && site === storeSlug) ||
    site === 'store'
  ) {
    return 'orderStore';
  }
  if (
    !effectivePrefix ||
    (shopPrefix && effectivePrefix === shopPrefix) ||
    (shopSlug && site === shopSlug) ||
    site === 'shop'
  ) {
    return 'orderShop';
  }
  return null;
};

// Generates the next unique order number using Business Settings ID format or dynamic storefront prefix
export const buildOrderNumber = async (orderTypeParam = false, siteOrDomain = null, customPrefix = null) => {
  const activeStorefronts = await loadActiveStorefronts();
  const rawSite = String(siteOrDomain || '').trim().toLowerCase();
  const normalizedSiteDomain = normalizeDomain(rawSite);
  const siteValues = Object.values(config.sites || {});
  const shopSiteConfig = config.sites?.ssh || config.sites?.shop || siteValues[0] || null;
  const storeSiteConfig = config.sites?.sst || config.sites?.store || null;
  const shopStorefront =
    activeStorefronts.find((s) => s.catalogCollection === 'products') ||
    activeStorefronts.find((s) => shopSiteConfig?.key && s.slug === String(shopSiteConfig.key).toLowerCase()) ||
    activeStorefronts[0] ||
    null;
  const storeStorefront =
    activeStorefronts.find((s) => s.catalogCollection === 'store_products') ||
    activeStorefronts.find((s) => storeSiteConfig?.key && s.slug === String(storeSiteConfig.key).toLowerCase()) ||
    null;
  const matchedStorefront = rawSite
    ? activeStorefronts.find(
        (s) =>
          String(s.slug || '').trim().toLowerCase() === rawSite ||
          (normalizedSiteDomain && normalizeDomain(s.domain) === normalizedSiteDomain)
      ) || null
    : null;
  const matchedConfigSite =
    (rawSite && config.sites?.[rawSite]) ||
    siteValues.find(
      (s) =>
        String(s?.key || '').trim().toLowerCase() === rawSite ||
        (normalizedSiteDomain && normalizeDomain(s?.domain) === normalizedSiteDomain)
    ) ||
    null;

  const resolvedPrefix = String(
    (customPrefix && typeof customPrefix === 'string' ? customPrefix.trim() : '') ||
    matchedStorefront?.orderPrefix ||
    matchedConfigSite?.orderPrefix ||
    (!rawSite ? (shopStorefront?.orderPrefix || shopSiteConfig?.orderPrefix) : '') ||
    config.orderPrefix ||
    String(siteOrDomain || config.clientKey || 'OR').slice(0, 2)
  ).trim().toUpperCase();

  const idType = orderIdType(orderTypeParam, customPrefix, siteOrDomain, {
    shopSiteConfig,
    storeSiteConfig,
    shopStorefront,
    storeStorefront,
    matchedStorefront,
  });
  if (idType) {
    const formatted = await nextFormattedId(idType, (id) => OrderModel.exists({ orderNumber: id }));
    if (formatted) return formatted;
  }

  if (orderTypeParam === 'custom' || orderTypeParam === 'co') return buildCustomOrderNumber();
  if (idType === 'orderStore' && orderTypeParam !== 'instore' && orderTypeParam !== true) {
    return buildStoreOrderNumber(resolvedPrefix);
  }

  const now = new Date();
  const shortYear = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');

  let prefixType = '';

  if (orderTypeParam === 'custom' || orderTypeParam === 'co') {
    prefixType = 'CO';
  } else if (orderTypeParam === true || orderTypeParam === 'instore' || orderTypeParam === 'is') {
    prefixType = 'IS';
  } else {
    prefixType = resolvedPrefix;
  }

  prefixType = prefixType.toUpperCase().trim();
  const prefix = `${prefixType}${shortYear}${month}`;

  const matchingOrders = await OrderModel.find({
    orderNumber: { $regex: `^${prefix}\\d+$` }
  })
    .select('orderNumber')
    .lean();

  let nextSequence = 1;
  for (const { orderNumber } of matchingOrders) {
    const parsed = parseInt(orderNumber.slice(prefix.length), 10);
    if (!Number.isNaN(parsed) && parsed + 1 > nextSequence) {
      nextSequence = parsed + 1;
    }
  }

  const paddedSequence = String(nextSequence).padStart(3, '0');
  return `${prefix}${paddedSequence}`;
};
