import {
  BRAND, SANS, resolveSite, SERIF, esc, fmtPhone, waLink, addressLines, emailLayout, label, card,
  itemsTable, totalsTable, paymentBox, button, invoiceUrl, tk,
} from "./surokkhaBrand.js";

// Admin "new order received" notification, styled dynamically for the resolved storefront
export const buildAdminOrderEmailHtml = ({ order = {}, logoUrl, site: providedSite } = {}) => {
  const {
    orderId = "",
    createdAt = "",
    orderType = "online",
    addedBy = "",
    customerName = "Customer",
    customerEmail = "",
    customerPhone = "",
    billingAddress = {},
    shippingAddress = null,
    items = [],
    totalAmount = 0,
    paymentMethod = "Cash on Delivery",
  } = order;

  const site = providedSite || resolveSite({ orderId, clientDomain: order.clientDomain, siteKey: order.siteKey, storefront: order.storefront });
  const b = site.brand || BRAND;
  const deliverTo = shippingAddress && Object.keys(shippingAddress).length ? shippingAddress : billingAddress;
  const phone = deliverTo?.phone || customerPhone;
  const address = addressLines(deliverTo);
  const method = /^cod$/i.test(paymentMethod) ? "Cash on Delivery" : paymentMethod;

  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td valign="top">
        <div style="font-family:${SERIF};font-size:22px;font-weight:600;color:${b.maroon};line-height:1.25">${addedBy ? "New custom order added" : "New order received"}</div>
        <div style="font-family:${SANS};font-size:13.5px;color:${b.muted};margin-top:6px">${addedBy
          ? `<b style="color:${b.ink}">${esc(addedBy)}</b> added a custom order in the dashboard for ${esc(customerName)}, worth <b style="color:${b.ink}">${tk(totalAmount)}</b>.`
          : `${esc(customerName)} placed a ${esc(orderType)} order on <b style="color:${b.ink}">${esc(site.name)}</b> worth <b style="color:${b.ink}">${tk(totalAmount)}</b>.`}</div>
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
        ${card(`${label("Customer", site)}
          <div style="font-size:14px;font-weight:700">${esc(deliverTo?.fullName || deliverTo?.name || customerName)}</div>
          ${phone ? `<div><a href="tel:${esc(phone)}" style="color:${b.maroon2};text-decoration:none">${esc(fmtPhone(phone))}</a> &middot; <a href="${waLink(phone)}" style="color:${b.maroon2};text-decoration:none">WhatsApp</a></div>` : ""}
          ${customerEmail ? `<div><a href="mailto:${esc(customerEmail)}" style="color:${b.maroon2};text-decoration:none">${esc(customerEmail)}</a></div>` : ""}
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

    ${orderId ? button(invoiceUrl(orderId, site), "Open invoice", site) : ""}`;

  return emailLayout({
    title: `New order #${orderId} · ${site.name}`,
    preheader: `${customerName} · ${tk(totalAmount)}`,
    logoUrl,
    site,
    body,
    footerNote: "You're receiving this because you're on the store's order notification list.",
  });
};

export default { buildAdminOrderEmailHtml };
