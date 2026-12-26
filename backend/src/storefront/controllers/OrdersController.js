import { customerFromRequest } from "../../storeWeb/controllers/CustomerAuthController.js";
import { checkNewUserFreeDelivery } from "../../common/utils/promo.js";
import mongoose from 'mongoose';
import { validateOrderPayload } from '../../common/helper/orderHelper.js';
import { buildOrderTracking } from '../../common/helper/visitorTracking.js';
import { OrderModel } from '../../common/models/order.model.js';
import { syncOrderStock } from '../../common/services/stock.service.js';
import { CouponModel } from '../../common/models/coupon.model.js';
import { PaymentModel } from '../../common/models/payment.model.js';
import { FakeOrderModel } from '../../common/models/fakeOrder.model.js';
import { findSpamEntry, notifySpamCheckout } from '../../common/utils/spamCheckoutAlert.js';
import { seenRecently } from '../../common/utils/recentEvents.js';
import { StoreSettingsModel } from '../../common/models/storeSettings.model.js';
import {
  buildOrderDocument,
  syncPaymentDocument,
} from '../../common/helper/orderControllerHelper.js';
import { getClientInvoiceHtml } from '../../common/templates/invoices/index.js';
import { config } from '../../common/config/index.js';
import { sendOrderEmailsAsynchronously } from '../../common/utils/orderDelivery.js';
import { sendOrderWhatsAppAlert } from '../../common/services/whatsappAlert.service.js';
import { offerMemberBonus } from '../../common/services/memberBonus.service.js';
import { sendServerOrderPlacedEvent, sendServerPurchaseEvent, extractClientIp } from '../../common/services/facebookCapi.service.js';
import { sendTikTokServerPurchaseEvent } from '../../common/services/tiktokEventsApi.service.js';
import { markCheckoutLeadConverted } from './CheckoutLeadController.js';
import { LogModel } from '../../common/models/log.model.js';
import { broadcastLiveNotification } from '../../common/websocket.js';
import { sendPushToAdmins } from '../../common/services/webPush.service.js';
import { upsertCustomerFromOrder } from '../../common/services/customer.service.js';
import { resolveStorefrontSiteKey } from '../../common/utils/storefrontPublicPayload.js';

const { Types } = mongoose;

const ORDER_DEDUP_WINDOW_MS = 60 * 1000;
const recentSessionOrders = new Map();
const inflightOrderCreations = new Map();

// Resolve the expected order total from the checkout payload before building the order document
const resolveExpectedOrderTotal = (payload = {}) => {
  const explicitTotal = payload.total ?? payload.totalAmount ?? payload.totals?.total;
  if (explicitTotal !== undefined && explicitTotal !== null && explicitTotal !== '') {
    return Number(explicitTotal);
  }
  const subtotal = Number(payload.subtotal || payload.subTotal || 0);
  const shippingFee = Number(payload.shippingFee || payload.shippingTotalAmount || payload.shipping || 0);
  const discount = Number(payload.discountTotalAmount || 0);
  return subtotal + shippingFee - discount;
};

// Builds a deterministic sorted signature of cart items, variants, and quantities for duplicate order comparison
const buildItemsSignature = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items
    .map((item) => {
      const id = String(item?.productDid || item?.itemId || item?.productId || item?.slug || item?.name || '').trim().toLowerCase();
      const variant = String(item?.size || item?.variant || '').trim().toLowerCase();
      const qty = Number(item?.quantity || item?.qty || 1);
      return `${id}@${variant}:${qty}`;
    })
    .filter(Boolean)
    .sort()
    .join('|');
};

// Look up a recently created non-cancelled, non-fake order matching the session or site, phone, total, and items
const findRecentDuplicateOrder = async ({ checkoutSessionId, normalizedPhone, expectedTotal, siteKey, itemsSignature }) => {
  const now = Date.now();
  for (const [key, entry] of recentSessionOrders.entries()) {
    if (entry.expiresAt <= now) {
      recentSessionOrders.delete(key);
    }
  }
  const scopedSessionKey = checkoutSessionId ? `${siteKey || 'default'}:${checkoutSessionId}:${itemsSignature}` : '';
  if (scopedSessionKey) {
    const cached = recentSessionOrders.get(scopedSessionKey);
    if (cached && cached.expiresAt > now) {
      return cached.order;
    }
  }
  const dedupSince = new Date(now - ORDER_DEDUP_WINDOW_MS);
  const baseFilter = {
    createdAt: { $gte: dedupSince },
    status: { $nin: ['cancelled', 'fake'] },
    ...(siteKey ? { siteKey } : {}),
  };
  if (checkoutSessionId) {
    const bySession = await OrderModel.findOne({
      ...baseFilter,
      $or: [{ checkoutSessionId }, { 'tracking.checkoutSessionId': checkoutSessionId }],
    }).sort({ createdAt: -1 });
    if (bySession && (!itemsSignature || buildItemsSignature(bySession.items) === itemsSignature)) {
      return bySession;
    }
  }
  if (normalizedPhone && Number.isFinite(expectedTotal)) {
    const candidates = await OrderModel.find({
      ...baseFilter,
      'billingInfo.phone': { $in: [normalizedPhone, `+88${normalizedPhone}`, `88${normalizedPhone}`] },
      'totals.total': expectedTotal,
    })
      .sort({ createdAt: -1 })
      .limit(5);
    if (!itemsSignature) return candidates[0] || null;
    return candidates.find((doc) => buildItemsSignature(doc.items) === itemsSignature) || null;
  }
  return null;
};

// Create a new order from checkout payload and sync related payment/member data
export const createOrder = async (req, res, next) => {
  let dedupKey = '';
  let rejectInflight = null;
  try {
    const payload = req.body ?? {};

    // New customer free delivery (dashboard Promo preset): only for an eligible, logged-in customer
    if (payload.promo) {
      const promoError = await checkNewUserFreeDelivery(payload, await customerFromRequest(req));
      if (promoError) return res.status(400).json({ status: "error", message: promoError });
    }
    
    const clientIp = extractClientIp(req) || 'unknown';
    const clientEmail = payload.billingInfo?.email || payload.email || payload.customerInfo?.email || null;
    const clientPhone = payload.billingInfo?.phone || payload.phone || payload.customerInfo?.phone || null;

    // Spam list is matched on phone / email only. Mobile operators put many customers behind one
    // shared IP, so an IP match would block genuine buyers.
    const isSpammer = await findSpamEntry({ phone: clientPhone, email: clientEmail });
    if (isSpammer) {
      const alertKey = String(clientPhone || clientEmail || '').replace(/\s/g, '').toLowerCase();
      if (!seenRecently(`spam-order:${alertKey}`, 60 * 60 * 1000)) {
        const info = payload.shippingInfo || payload.billingInfo || payload.customerInfo || {};
        notifySpamCheckout({
          entry: isSpammer,
          stage: 'order',
          info: {
            name: info.fullName || info.name || payload.billingInfo?.fullName || '',
            phone: clientPhone || '',
            email: clientEmail || '',
            address: [info.address, info.thana, info.district].filter(Boolean).join(', '),
            items: (payload.items || payload.cart || []).map((i) => ({ name: i.name || i.title, slug: i.slug, quantity: i.quantity, unitPrice: i.price || i.unitPrice })),
            total: payload.total || payload.grandTotal || 0,
            sourceUrl: req.headers?.referer || '',
            ip: clientIp,
          },
        });
      }
      return res.status(403).json({
        success: false,
        code: 'CONTACT_REQUIRED',
        reason: 'spam',
        message: 'Sorry, you cannot place this order. Please contact us.',
      });
    }

    const validationErrors = validateOrderPayload(payload);

    // Backend validation: Ensure single valid coupon
    const rawCoupon = payload.couponCode;
    if (rawCoupon && typeof rawCoupon === 'string' && rawCoupon.trim() !== '' && rawCoupon.trim().toLowerCase() !== 'null' && rawCoupon.trim().toLowerCase() !== 'undefined') {
      const code = rawCoupon.trim().toUpperCase();
      if (code.includes(',') || code.includes(' ') || code.includes(';')) {
        validationErrors.push('Only one coupon can be applied to an order');
      } else {
        let coupon = await CouponModel.findOne({ code });
        if (!coupon) {
          validationErrors.push('Coupon code is invalid or has expired');
        } else if (!coupon.active) {
          validationErrors.push('Coupon is currently inactive');
        } else {
          const now = new Date();
          if (coupon.validFrom && now < new Date(coupon.validFrom)) {
            validationErrors.push('Coupon promotion has not started yet');
          }
          if (coupon.validTo && now > new Date(coupon.validTo)) {
            validationErrors.push('Coupon code has expired');
          }
          const subtotal = Number(payload.subtotal || 0);
          if (subtotal < Number(coupon.minOrderAmount || 0)) {
            validationErrors.push(`Coupon requires a minimum purchase of ৳${coupon.minOrderAmount}`);
          }
        }
      }
    }

    // Order items
    const items = Array.isArray(payload.items) ? payload.items : [];
    const hasInvalidItem = items.some((item) => {
      const qty = Number(item?.quantity ?? 1);
      const price = Number(item?.unitPrice ?? item?.price ?? 0);
      return !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0;
    });
    if (hasInvalidItem) {
      validationErrors.push('Order contains invalid item quantity or price');
    }

    // Block bulk/troll orders: cap total quantity per order
    const MAX_QTY_PER_ORDER = 20;
    const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);

    if (totalQty > MAX_QTY_PER_ORDER) {
      return res.status(400).json({
        status: 'error',
        message: `এক অর্ডারে মোট সর্বোচ্চ ${MAX_QTY_PER_ORDER}টি অর্ডার করা যাবে। বেশি পরিমাণে কিনতে আমাদের সাথে যোগাযোগ করুন।`,
        errors: ['Order quantity exceeds the allowed limit.'],
      });
    }

    // Strict Bangladeshi 11-digit mobile validation + Fake Order Prevention
    const rawBillingPhone = String(payload.billingInfo?.phone || payload.phone || '').trim();
    const rawBillingEmail = String(payload.billingInfo?.email || payload.email || '').trim().toLowerCase();
    const cleanDigits = rawBillingPhone.replace(/\D/g, '');
    const normalizedBdPhone =
      cleanDigits.length === 13 && cleanDigits.startsWith('8801')
        ? cleanDigits.slice(2)
        : cleanDigits;
    if (!/^01[3-9]\d{8}$/.test(normalizedBdPhone)) {
      return res.status(400).json({
        status: 'error',
        message: 'আপনার ১১ ডিজিটের ভ্যালিড নাম্বারটি ইনপুট করুন। (Please enter a valid 11-digit mobile number.)',
        errors: ['Please enter a valid 11-digit mobile number.'],
      });
    }
    if (payload.billingInfo?.phone) payload.billingInfo.phone = normalizedBdPhone;
    if (payload.phone) payload.phone = normalizedBdPhone;
    const corePhone = normalizedBdPhone.slice(-10);

    if (corePhone || rawBillingEmail) {
      const fakeQueryConditions = [];
      if (corePhone) {
        fakeQueryConditions.push({ 'customer.phone': { $regex: corePhone } });
      }
      if (rawBillingEmail && !rawBillingEmail.startsWith('instore@')) {
        fakeQueryConditions.push({ 'customer.email': rawBillingEmail });
      }

      const matchingFake = await FakeOrderModel.findOne({ $or: fakeQueryConditions }).lean();
      if (matchingFake) {
        // Exemption: trusted customers (totalOrders > 1) bypass fake-order block
        let isTrustedCustomer = false;
        if (corePhone) {
          const { CustomerModel } = await import('../../common/models/customer.model.js');
          const { resolveStorefrontSiteKey, buildSiteKeyFilter } = await import('../../common/utils/storefrontPublicPayload.js');
          const siteKey = await resolveStorefrontSiteKey(req);
          const verifiedCustomer = await CustomerModel.findOne({
            phone: { $regex: corePhone },
            isActive: true,
            ...buildSiteKeyFilter(siteKey),
          }).lean();
          if (verifiedCustomer && verifiedCustomer.totalOrders > 1) {
            isTrustedCustomer = true;
          }
        }

        if (!isTrustedCustomer) {
          return res.status(400).json({
            status: 'error',
            message: 'অনুগ্রহ করে অন্য একটি বৈধ ফোন নম্বর ব্যবহার করুন। (Please use a different valid phone number)',
            errors: ['Please provide a different valid phone number.'],
          });
        }
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: validationErrors.join(', '),
        errors: validationErrors,
      });
    }

    const siteKey = (await resolveStorefrontSiteKey(req, payload.siteKey)) || '';
    const checkoutSessionId = String(payload.checkoutSessionId || payload.tracking?.checkoutSessionId || '').trim();
    const expectedTotal = resolveExpectedOrderTotal(payload);
    const itemsSignature = buildItemsSignature(payload.items);
    const existingDuplicate = await findRecentDuplicateOrder({
      checkoutSessionId,
      normalizedPhone: normalizedBdPhone,
      expectedTotal,
      siteKey,
      itemsSignature,
    });
    if (existingDuplicate) {
      return res.status(200).json({
        status: 'success',
        duplicate: true,
        data: existingDuplicate,
      });
    }

    dedupKey = checkoutSessionId
      ? `session:${siteKey || 'default'}:${checkoutSessionId}:${itemsSignature}`
      : `phone:${siteKey || 'default'}:${normalizedBdPhone}:${expectedTotal}:${itemsSignature}`;
    if (inflightOrderCreations.has(dedupKey)) {
      const inflightOrder = await inflightOrderCreations.get(dedupKey).catch(() => null);
      if (inflightOrder) {
        return res.status(200).json({
          status: 'success',
          duplicate: true,
          data: inflightOrder,
        });
      }
    }

    let resolveInflight;
    const inflightPromise = new Promise((resolve, reject) => {
      resolveInflight = resolve;
      rejectInflight = reject;
    });
    inflightPromise.catch(() => {});
    inflightOrderCreations.set(dedupKey, inflightPromise);

    const orderData = await buildOrderDocument(payload, req);
    // Keep the customer's IP so marking the order fake later blocks the customer, not the admin
    orderData.ipAddress = clientIp;
    orderData.tracking = buildOrderTracking(req, payload);
    const createdOrder = await OrderModel.create(orderData);
    if (checkoutSessionId) {
      recentSessionOrders.set(`${siteKey || 'default'}:${checkoutSessionId}:${itemsSignature}`, {
        order: createdOrder,
        expiresAt: Date.now() + ORDER_DEDUP_WINDOW_MS,
      });
    }
    resolveInflight(createdOrder);
    inflightOrderCreations.delete(dedupKey);

    if (!createdOrder.isLead) {
      await syncOrderStock(createdOrder, { init: true, actor: "storefront_checkout" });
    }
    await syncPaymentDocument(createdOrder, payload);
    await upsertCustomerFromOrder({
      order: createdOrder,
      payload,
      updatedBy: "storefront_checkout",
    });

    markCheckoutLeadConverted({
      sessionId: payload.checkoutSessionId,
      phone: rawBillingPhone,
      orderNumber: createdOrder.orderNumber,
    });

    // Non-blocking email notifications for Customer and Admin
    // Email given: account + membership bonus waiting for verification (shown on the confirmation page)
    const memberBonus = await offerMemberBonus(createdOrder);
    if (memberBonus) createdOrder.memberBonus = memberBonus;

    sendOrderEmailsAsynchronously(createdOrder);
    sendOrderWhatsAppAlert(createdOrder);

    const isInstoreOrder =
      payload.orderType === "instore" ||
      createdOrder.orderType === "instore" ||
      String(createdOrder.orderNumber || "").startsWith("IS") ||
      String(createdOrder.billingInfo?.email || "").includes("instore@");

    const isCustomOrder =
      payload.orderType === "custom" ||
      createdOrder.orderType === "custom" ||
      String(createdOrder.orderNumber || "").startsWith("CO");

    if (!isInstoreOrder && !isCustomOrder) {
      sendServerOrderPlacedEvent(createdOrder, req);
      sendTikTokServerPurchaseEvent(createdOrder, req);
    }

    // Automatically record newOrder activity log and broadcast live notification
    try {
      const customerName =
        createdOrder.shippingInfo?.fullName ||
        createdOrder.billingInfo?.fullName ||
        "Customer";
      const actorDid = "customer";
      const orderTypeLabel = isCustomOrder ? "custom order" : isInstoreOrder ? "in-store order" : "order";
      const description = createdOrder.isLead
        ? `New Lead Order Submitted: ${customerName} (#${createdOrder.orderNumber})`
        : `${customerName} placed a new ${orderTypeLabel} #${createdOrder.orderNumber}`;
      const log = await LogModel.create({
        type: "newOrder",
        typeDid: "111",
        description,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });

      broadcastLiveNotification(log).catch((err) => {
        console.error("Non-blocking WS live notification error on storefront order:", err);
      });

      sendPushToAdmins({
        title: `New Order #${createdOrder.orderNumber}`,
        body: `${customerName} · ৳${createdOrder.totals?.total ?? 0}`,
        url: `/dashboard/orders/${createdOrder._id}`,
        tag: `order-${createdOrder.orderNumber}`,
      }).catch(() => {});
    } catch (logErr) {
      console.error("Non-blocking storefront order log creation error:", logErr);
    }

    return res.status(201).json({
      status: 'success',
      data: createdOrder,
    });
  } catch (error) {
    if (rejectInflight) rejectInflight(error);
    if (dedupKey) inflightOrderCreations.delete(dedupKey);
    next(error);
  }
};

// Fetch a single order by ID or orderNumber for customer order status / tracking
export const getOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    let query = {};
    if (Types.ObjectId.isValid(orderId)) {
      query = { $or: [{ _id: orderId }, { did: orderId }, { orderNumber: orderId }] };
    } else {
      query = { $or: [{ did: orderId }, { orderNumber: orderId }] };
    }

    const order = await OrderModel.findOne(query).lean();
    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    const payment = await PaymentModel.findOne({ orderId: order._id }).lean();
    const fallbackPaid = ['completed', 'shipped'].includes(order.status);
    const effectivePaymentStatus = payment?.status || order.paymentStatus || (fallbackPaid ? 'paid' : 'pending');
    const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? (order.totals?.total ?? 0) : 0);

    const orderWithCustomer = {
      ...order,
      id: order._id.toString(),
      customer: order.billingInfo,
      paymentStatus: effectivePaymentStatus,
      paidAmount: effectivePaid,
      paymentPhone: payment?.paymentPhone ?? order.paymentPhone ?? '',
      paymentDetails: payment || null,
    };

    return res.json({ status: 'success', data: orderWithCustomer });
  } catch (error) {
    next(error);
  }
};

// Render printable HTML / PDF invoice view for customer order email link
export const getOrderInvoiceView = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    let query = {};
    if (Types.ObjectId.isValid(orderId)) {
      query = { _id: orderId };
    } else {
      query = { $or: [{ did: orderId }, { orderNumber: orderId }] };
    }

    const order = await OrderModel.findOne(query).lean();
    if (!order) {
      return res.status(404).send("<h1 style='font-family:sans-serif;text-align:center;padding:50px;'>Order Invoice Not Found</h1>");
    }

    const subtotal = Number(order.totals?.subtotal || order.subtotal || 0);
    const shippingFee = Number(order.totals?.shippingFee || order.shippingFee || order.shippingTotalAmount || 0);
    const discountAmount = Number(order.discountTotalAmount || order.totals?.discount || 0);
    const calculatedTotal = subtotal + shippingFee - discountAmount;
    const totalAmount = Number(order.totals?.total !== undefined ? order.totals.total : (order.totalAmount !== undefined ? order.totalAmount : calculatedTotal));
    const couponCode = order.couponCode ? String(order.couponCode).trim().toUpperCase() : null;

    const formattedOrderData = {
      orderId: order.orderNumber || order.did || order._id?.toString()?.slice(-6),
      status: order.status || 'processing',
      orderType: order.orderType || 'online',
      createdAt: order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      customerName: order.billingInfo?.fullName || "Valued Customer",
      customerEmail: order.billingInfo?.email || "",
      customerPhone: order.billingInfo?.phone || "",
      billingAddress: order.billingInfo || {},
      shippingAddress: order.shippingInfo || order.billingInfo || {},
      items: Array.isArray(order.items) ? order.items.map(item => {
        const qty = Number(item.quantity || 1);
        const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
        const itemSubtotal = Number(item.subtotal ?? (unitPrice * qty) ?? 0);
        const variantParts = [item.size, item.concentration, item.variant, item.variantName].filter(Boolean);
        const variantName = [...new Set(variantParts)].join(' • ');

        return {
          productName: item.name || item.productName || "Product",
          variantName,
          size: item.size || "",
          concentration: item.concentration || "",
          quantity: qty,
          price: unitPrice,
          unitPrice,
          subtotal: itemSubtotal
        };
      }) : [],
      subtotal,
      shippingFee,
      discountAmount,
      couponCode,
      totalAmount,
      paymentMethod: order.paymentMethod || "Cash on Delivery",
    };

    const clientKey = order.client || config.clientKey || 'surokkha';

    let templateConfig = null;
    try {
      const storeSettings = await StoreSettingsModel.findOne({ key: "default" }).lean();
      if (storeSettings?.templates?.isActive) {
        templateConfig = storeSettings.templates;
      }
    } catch (_) {}

    const invoiceHtml = getClientInvoiceHtml({
      order: formattedOrderData,
      isPrintView: true,
      client: clientKey,
      logoUrl: config.logoUrl || undefined,
      templateConfig,
    });
    res.setHeader("Content-Type", "text/html");
    res.setHeader("Content-Disposition", `inline; filename="Invoice-${formattedOrderData.orderId}.pdf"`);
    return res.send(invoiceHtml);
  } catch (error) {
    next(error);
  }
};

// Check if a phone number or email is flagged in fake_orders
export const checkPhoneStatus = async (req, res, next) => {
  try {
    const rawPhone = String(req.query.phone || req.body?.phone || '').trim();
    const rawEmail = String(req.query.email || req.body?.email || '').trim().toLowerCase();

    const cleanDigits = rawPhone.replace(/\D/g, '');
    const corePhone = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;

    if (!corePhone && !rawEmail) {
      return res.json({ status: 'success', isFake: false });
    }

    if (await findSpamEntry({ phone: corePhone, email: rawEmail })) {
      return res.json({
        status: 'success',
        isFake: true,
        isSpam: true,
        message: 'দুঃখিত, এই নম্বর/ইমেইল দিয়ে অর্ডার করা যাবে না। আমাদের সাথে যোগাযোগ করুন।',
      });
    }

    const fakeQueryConditions = [];
    if (corePhone) {
      fakeQueryConditions.push({ 'customer.phone': { $regex: corePhone } });
    }
    if (rawEmail && !rawEmail.startsWith('instore@')) {
      fakeQueryConditions.push({ 'customer.email': rawEmail });
    }

    const fakeRecord = await FakeOrderModel.findOne({ $or: fakeQueryConditions }).lean();
    if (!fakeRecord) {
      return res.json({ status: 'success', isFake: false });
    }

    // Exemption check for trusted existing customer
    if (corePhone) {
      const { CustomerModel } = await import('../../common/models/customer.model.js');
      const { resolveStorefrontSiteKey, buildSiteKeyFilter } = await import('../../common/utils/storefrontPublicPayload.js');
      const siteKey = await resolveStorefrontSiteKey(req);
      const verifiedCustomer = await CustomerModel.findOne({
        phone: { $regex: corePhone },
        isActive: true,
        ...buildSiteKeyFilter(siteKey),
      }).lean();
      if (verifiedCustomer && verifiedCustomer.totalOrders > 1) {
        return res.json({ status: 'success', isFake: false, isTrustedCustomer: true });
      }
    }

    return res.json({
      status: 'success',
      isFake: true,
      message: 'অনুগ্রহ করে অন্য একটি ফোন নম্বর ব্যবহার করুন। (Please use a different phone number)',
    });
  } catch (error) {
    next(error);
  }
};
