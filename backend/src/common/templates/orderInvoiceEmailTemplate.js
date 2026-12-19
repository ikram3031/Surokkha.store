import {
  BRAND, SANS, resolveSite, SERIF, esc, fmtPhone, addressLines, emailLayout, label, card,
  itemsTable, totalsTable, paymentBox, discreetNote, button, invoiceUrl,
} from "./surokkhaBrand.js";

// Customer order confirmation email, styled dynamically for the resolved storefront
export const buildOrderInvoiceEmailHtml = ({ order = {}, logoUrl, site: providedSite } = {}) => {
  const {
    orderId = "",
    createdAt = "",
    customerName = "Valued Customer",
    customerPhone = "",
    billingAddress = {},
    shippingAddress = null,
    items = [],
    paymentMethod = "Cash on Delivery",
  } = order;

  const site = providedSite || resolveSite({ orderId, clientDomain: order.clientDomain, siteKey: order.siteKey, storefront: order.storefront });
  const b = site.brand || BRAND;
  const deliverTo = shippingAddress && Object.keys(shippingAddress).length ? shippingAddress : billingAddress;
  const method = /^cod$/i.test(paymentMethod) ? "Cash on Delivery" : paymentMethod;
  const address = addressLines(deliverTo);

  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td valign="top">
        <div style="font-family:${SERIF};font-size:22px;font-weight:600;color:${b.maroon};line-height:1.25">Thank you for your order</div>
        <div style="font-family:${SANS};font-size:13.5px;color:${b.muted};margin-top:6px">Hello ${esc(customerName)}, we've received your order and it's now being processed.</div>
      </td>
      <td valign="top" align="right" style="text-align:right;white-space:nowrap;padding-left:12px">
        <div style="font-family:${SANS};font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:${b.crimson};font-weight:700">Order</div>
        <div style="font-family:${SANS};font-size:18px;font-weight:700;color:${b.maroon}">#${esc(orderId)}</div>
        <div style="font-family:${SANS};font-size:11.5px;color:${b.muted}">${esc(createdAt)}</div>
      </td>
    </tr></table>

    <div style="height:20px;line-height:20px;font-size:0">&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="sk-col" width="56%" valign="top" style="padding-right:7px">
        ${card(`${label("Deliver to", site)}
          <div style="font-size:14px;font-weight:700">${esc(deliverTo?.fullName || deliverTo?.name || customerName)}</div>
          ${deliverTo?.phone || customerPhone ? `<div style="color:${b.muted}">${esc(fmtPhone(deliverTo?.phone || customerPhone))}</div>` : ""}
          ${address.length ? `<div style="margin-top:6px">${address.map(esc).join("<br>")}</div>` : ""}`, site)}
      </td>
      <td class="sk-col" width="44%" valign="top" style="padding-left:7px">
        ${card(`${label("Payment", site)}
          <div style="font-weight:600">${esc(method)}</div>
          <div style="color:${b.muted};margin-top:4px">${items.reduce((s, i) => s + Number(i.quantity || 1), 0)} item(s)</div>`, site)}
      </td>
    </tr></table>

    ${itemsTable(items, site)}

    <div style="height:18px;line-height:18px;font-size:0">&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="sk-col" width="50%" valign="top" style="padding-right:10px">${paymentBox(order, site)}</td>
      <td class="sk-col" width="50%" valign="top" style="padding-left:10px">${totalsTable(order, site)}</td>
    </tr></table>

    ${discreetNote(site)}
    ${orderId ? button(invoiceUrl(orderId, site), "View / download invoice", site) : ""}`;

  return emailLayout({
    title: `Order #${orderId} confirmed · ${site.name}`,
    preheader: `We've received your order #${orderId}.`,
    logoUrl,
    site,
    body,
  });
};

export default { buildOrderInvoiceEmailHtml };
