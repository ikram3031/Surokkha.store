import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { BRAND, resolveSite } from '../templates/surokkhaBrand.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '../assets');
const SOURCE_LABELS = { online: 'Online order', custom: 'Custom order', instore: 'In-store order' };

const BLACK_90 = '#1a1a1a';
const SANS_FONT = 'Noto Sans, Noto Sans Bengali, DejaVu Sans, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif';

// Escapes XML special characters for safe SVG text rendering
const escapeXml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

// Formats currency values with Taka symbol for the Surokkha invoice image
const fmtTk = (num) => `৳${Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

// Formats dates as "27 Dec 2026" matching surokkhaOrderInvoice.js
const fmtDate = (value) => {
  const d = value ? new Date(value) : new Date();
  return Number.isNaN(d.getTime())
    ? String(value || '')
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Truncates text to fit within fixed SVG column widths
const clip = (text, max = 42) => {
  const s = String(text || '').trim();
  return s.length > max ? `${s.slice(0, max - 1)}...` : s;
};

// Resolves the light-background logo buffer for the order's storefront
const loadSiteLogoBuffer = async (order) => {
  const slugOrPrefix = String(order.siteSlug || order.orderId || '').toLowerCase();
  let filename = 'surokkha_logo.png';
  if (slugOrPrefix.startsWith('str')) {
    filename = 'surokkha_logo.png';
  } else if (slugOrPrefix.startsWith('sst') || String(order.siteName || '').toLowerCase().includes('store')) {
    filename = 'surokkha_store_logo.png';
  } else if (slugOrPrefix.startsWith('px') || slugOrPrefix.startsWith('plx') || String(order.siteName || '').toLowerCase().includes('plexivia')) {
    filename = 'PlexiviaStore.png';
  }
  const logoPath = path.join(ASSETS_DIR, filename);
  if (!fs.existsSync(logoPath)) return null;
  return sharp(logoPath).resize({ height: 54, fit: 'inside' }).png().toBuffer();
};

// Generates a 900x1200+ PNG invoice matching surokkhaOrderInvoice.js with store address/contact under logo
export const generateInvoicePngBuffer = async (order) => {
  const width = 900;
  const site = resolveSite({ orderId: order.orderId, clientDomain: order.clientDomain });
  const items = Array.isArray(order.items) ? order.items.slice(0, 12) : [];
  const isPaid = String(order.paymentStatus || '').toLowerCase() === 'paid';
  const subtotal = Number(order.subtotal || 0);
  const shippingFee = Number(order.shippingFee || 0);
  const discountAmount = Number(order.discountAmount || 0);
  const totalAmount = Number(order.totalAmount || 0);
  const itemCount = items.reduce((s, i) => s + Number(i.quantity || 1), 0);
  const method = /^cod$/i.test(order.paymentMethod || '') ? 'Cash on Delivery' : (order.paymentMethod || 'Cash on Delivery');
  const sourceLabel = SOURCE_LABELS[String(order.orderType || 'online').toLowerCase()] || 'Online order';

  const contactPhone = order.siteContact?.phone || site.helpline || '01600905774';
  const contactEmail = order.siteContact?.email || site.email || 'support@surokkha.shop';

  const addrParts = [
    order.shippingAddress?.address || order.billingAddress?.address || '',
    [
      order.shippingAddress?.area || order.shippingAddress?.thana || order.billingAddress?.area || order.billingAddress?.thana || '',
      order.shippingAddress?.district || order.shippingAddress?.city || order.billingAddress?.district || order.billingAddress?.city || '',
    ].filter(Boolean).join(', '),
  ].filter(Boolean);

  const tableHeaderY = 414;
  const itemsStartY = tableHeaderY + 38;
  const rowHeight = 50;

  const itemRowsSvg = (items.length > 0 ? items : [{ productName: 'Order Item', quantity: 1, unitPrice: totalAmount, subtotal: totalAmount }])
    .map((item, idx) => {
      const y = itemsStartY + idx * rowHeight;
      const name = clip(item.productName || item.name || item.title || 'Product', 40);
      const qty = Number(item.quantity || 1);
      const unit = Number(item.unitPrice ?? item.price ?? 0);
      const sub = Number(item.subtotal ?? item.total ?? unit * qty);
      return `
        <text x="56" y="${y + 22}" font-family="${SANS_FONT}" font-size="16" font-weight="600" fill="${BLACK_90}">${escapeXml(name)}</text>
        <text x="530" y="${y + 22}" font-family="${SANS_FONT}" font-size="16" fill="${BLACK_90}" text-anchor="middle">${qty}</text>
        <text x="685" y="${y + 22}" font-family="${SANS_FONT}" font-size="16" fill="${BLACK_90}" text-anchor="end">${escapeXml(fmtTk(unit))}</text>
        <text x="844" y="${y + 22}" font-family="${SANS_FONT}" font-size="16" font-weight="700" fill="${BLACK_90}" text-anchor="end">${escapeXml(fmtTk(sub))}</text>
        <line x1="56" y1="${y + 42}" x2="844" y2="${y + 42}" stroke="${BRAND.line}" stroke-width="1.2" />
      `;
    })
    .join('');

  const bottomY = itemsStartY + Math.max(1, items.length) * rowHeight + 28;
  const noteY = bottomY + 174;
  const footerY = Math.max(1048, noteY + 94);
  const height = footerY + 152;
  const summaryLineY = bottomY + (discountAmount > 0 ? 106 : 92);
  const grandTotalY = bottomY + (discountAmount > 0 ? 138 : 126);

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="topBar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${BRAND.maroon}" />
        <stop offset="100%" stop-color="${BRAND.crimson}" />
      </linearGradient>
      <linearGradient id="payBox" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${BRAND.maroon}" />
        <stop offset="100%" stop-color="${BRAND.maroon2}" />
      </linearGradient>
    </defs>

    <rect width="${width}" height="${height}" fill="#ffffff" />
    <rect x="0" y="0" width="${width}" height="8" fill="url(#topBar)" />

    <text x="56" y="114" font-family="${SANS_FONT}" font-size="13" fill="${BLACK_90}">North Mugda Para</text>
    <text x="56" y="133" font-family="${SANS_FONT}" font-size="13" fill="${BLACK_90}">Dhaka 1214</text>
    <text x="56" y="152" font-family="${SANS_FONT}" font-size="13" font-weight="600" fill="${BLACK_90}">${escapeXml(contactPhone)}</text>
    <text x="56" y="171" font-family="${SANS_FONT}" font-size="13" fill="${BLACK_90}">${escapeXml(contactEmail)}</text>

    <text x="844" y="60" font-family="${SANS_FONT}" font-size="13" font-weight="700" letter-spacing="3" fill="${BRAND.crimson}" text-anchor="end">INVOICE</text>
    <text x="844" y="94" font-family="${SANS_FONT}" font-size="28" font-weight="700" fill="${BRAND.maroon}" text-anchor="end">#${escapeXml(order.orderId)}</text>
    <text x="844" y="122" font-family="${SANS_FONT}" font-size="14" fill="${BLACK_90}" text-anchor="end">Issued <tspan font-weight="600">${escapeXml(fmtDate())}</tspan></text>
    <text x="844" y="144" font-family="${SANS_FONT}" font-size="14" fill="${BLACK_90}" text-anchor="end">Ordered <tspan font-weight="600">${escapeXml(fmtDate(order.createdAt))}</tspan></text>

    <rect x="56" y="204" width="436" height="162" rx="14" fill="${BRAND.blush}" />
    <text x="78" y="232" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2.2" fill="${BRAND.crimson}">DELIVER TO</text>
    <text x="78" y="262" font-family="${SANS_FONT}" font-size="20" font-weight="700" fill="${BLACK_90}">${escapeXml(clip(order.customerName, 32))}</text>
    <text x="78" y="288" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">${escapeXml(order.customerPhone || 'N/A')}</text>
    <text x="78" y="320" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">${escapeXml(clip(addrParts[0] || '', 42))}</text>
    ${addrParts[1] ? `<text x="78" y="342" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">${escapeXml(clip(addrParts[1], 42))}</text>` : ''}

    <rect x="512" y="204" width="332" height="162" rx="14" fill="${BRAND.blush}" />
    <text x="534" y="232" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2.2" fill="${BRAND.crimson}">ORDER DETAILS</text>
    <text x="534" y="266" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">Payment</text>
    <text x="822" y="266" font-family="${SANS_FONT}" font-size="15" font-weight="600" fill="${BLACK_90}" text-anchor="end">${escapeXml(clip(method, 18))}</text>
    <text x="534" y="298" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">Items</text>
    <text x="822" y="298" font-family="${SANS_FONT}" font-size="15" font-weight="600" fill="${BLACK_90}" text-anchor="end">${itemCount} ${itemCount === 1 ? 'item' : 'items'}</text>
    <text x="534" y="330" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">Source</text>
    <text x="822" y="330" font-family="${SANS_FONT}" font-size="15" font-weight="600" fill="${BLACK_90}" text-anchor="end">${escapeXml(sourceLabel)}</text>

    <text x="56" y="${tableHeaderY}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2" fill="${BLACK_90}">PRODUCT</text>
    <text x="530" y="${tableHeaderY}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2" fill="${BLACK_90}" text-anchor="middle">QTY</text>
    <text x="685" y="${tableHeaderY}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2" fill="${BLACK_90}" text-anchor="end">UNIT PRICE</text>
    <text x="844" y="${tableHeaderY}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2" fill="${BLACK_90}" text-anchor="end">TOTAL</text>
    <line x1="56" y1="${tableHeaderY + 14}" x2="844" y2="${tableHeaderY + 14}" stroke="${BRAND.maroon}" stroke-width="2" />

    ${itemRowsSvg}

    <rect x="56" y="${bottomY}" width="380" height="144" rx="14" fill="url(#payBox)" />
    <text x="80" y="${bottomY + 36}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="2" fill="#ffffff" opacity="0.85">${isPaid ? 'PAYMENT RECEIVED' : 'COLLECT ON DELIVERY'}</text>
    <text x="80" y="${bottomY + 82}" font-family="${SANS_FONT}" font-size="34" font-weight="700" fill="#ffffff">${isPaid ? 'Paid' : escapeXml(fmtTk(totalAmount))}</text>
    <text x="80" y="${bottomY + 114}" font-family="${SANS_FONT}" font-size="14" fill="#ffffff" opacity="0.9">${isPaid ? `${escapeXml(method)} · nothing to collect` : 'Courier: collect this exact amount in cash'}</text>

    <text x="466" y="${bottomY + 28}" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">Subtotal</text>
    <text x="844" y="${bottomY + 28}" font-family="${SANS_FONT}" font-size="15" font-weight="500" fill="${BLACK_90}" text-anchor="end">${escapeXml(fmtTk(subtotal))}</text>
    <text x="466" y="${bottomY + 58}" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">Delivery fee</text>
    <text x="844" y="${bottomY + 58}" font-family="${SANS_FONT}" font-size="15" font-weight="500" fill="${BLACK_90}" text-anchor="end">${escapeXml(fmtTk(shippingFee))}</text>
    ${discountAmount > 0 ? `
      <text x="466" y="${bottomY + 86}" font-family="${SANS_FONT}" font-size="15" fill="${BLACK_90}">Discount</text>
      <text x="844" y="${bottomY + 86}" font-family="${SANS_FONT}" font-size="15" font-weight="600" fill="${BRAND.maroon}" text-anchor="end">-${escapeXml(fmtTk(discountAmount))}</text>
    ` : ''}
    <line x1="466" y1="${summaryLineY}" x2="844" y2="${summaryLineY}" stroke="${BRAND.maroon}" stroke-width="2" />
    <text x="466" y="${grandTotalY}" font-family="${SANS_FONT}" font-size="18" font-weight="700" fill="${BRAND.maroon}">Grand total</text>
    <text x="844" y="${grandTotalY + 2}" font-family="${SANS_FONT}" font-size="26" font-weight="700" fill="${BRAND.maroon}" text-anchor="end">${escapeXml(fmtTk(totalAmount))}</text>

    <rect x="56" y="${noteY}" width="788" height="54" rx="12" fill="none" stroke="${BRAND.line}" stroke-width="1.5" stroke-dasharray="6,5" />
    <text x="80" y="${noteY + 32}" font-family="${SANS_FONT}" font-size="14" fill="${BLACK_90}"><tspan font-weight="700">Packed with care.</tspan> Sturdy sealed packaging so your order arrives intact.</text>

    <rect x="0" y="${footerY}" width="${width}" height="${height - footerY}" fill="${BRAND.blush}" />
    <line x1="0" y1="${footerY}" x2="${width}" y2="${footerY}" stroke="${BRAND.line}" stroke-width="1.5" />
    <text x="56" y="${footerY + 60}" font-family="${SANS_FONT}" font-size="21" font-weight="700" fill="${BRAND.maroon}">Thank you for choosing ${escapeXml(site.name || 'Surokkha')}</text>
    <text x="56" y="${footerY + 92}" font-family="${SANS_FONT}" font-size="14" fill="${BLACK_90}">WhatsApp ${escapeXml(contactPhone)} · ${escapeXml(contactEmail)} · ${escapeXml(site.domain || '')}</text>
    <text x="802" y="${footerY + 130}" font-family="${SANS_FONT}" font-size="11" fill="${BLACK_90}" text-anchor="middle">Chat with us</text>
  </svg>`;

  const composites = [];
  const logoBuffer = await loadSiteLogoBuffer(order).catch(() => null);
  if (logoBuffer) composites.push({ input: logoBuffer, top: 38, left: 56 });

  const waUrl = contactPhone ? `https://wa.me/${String(contactPhone).replace(/\D/g, '')}` : `https://${site.domain || 'surokkha.shop'}`;
  const qrBuffer = await QRCode.toBuffer(waUrl, {
    width: 84,
    margin: 0,
    color: { dark: BRAND.maroon, light: BRAND.blush },
  }).catch(() => null);
  if (qrBuffer) composites.push({ input: qrBuffer, top: footerY + 26, left: 760 });

  const basePng = sharp(Buffer.from(svg)).png();
  return composites.length > 0 ? basePng.composite(composites).toBuffer() : basePng.toBuffer();
};
