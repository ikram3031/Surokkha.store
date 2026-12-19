import { BRAND, SANS, SERIF, esc, emailLayout, resolveSite } from "./surokkhaBrand.js";

// Confirmation sent after a password is reset (by the member via OTP, or by an admin for staff)
export const buildPasswordChangedEmailHtml = ({ name, byAdmin = false, logoUrl, siteKey, clientDomain, site: providedSite } = {}) => {
  const site = providedSite || resolveSite({ site: siteKey, clientDomain });
  const b = site.brand || BRAND;
  const when = new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

  const body = `
    <div style="font-family:${SERIF};font-size:22px;font-weight:600;color:${b.maroon};line-height:1.25">Your password was changed</div>
    <div style="font-family:${SANS};font-size:13.5px;color:${b.muted};margin-top:6px">Hello ${esc(name || "there")}, ${byAdmin ? "an administrator reset the password for your account" : "the password for your account was just reset"}.</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 4px;border-collapse:separate">
      <tr><td bgcolor="${b.blush}" style="background:${b.blush};border-radius:10px;padding:14px 16px;font-family:${SANS};font-size:13px;color:${b.ink}">
        <div style="font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${b.crimson};font-weight:700;margin-bottom:6px">Changed on</div>
        <div style="font-weight:600">${esc(when)} (Bangladesh time)</div>
      </td></tr>
    </table>

    <div style="font-family:${SANS};font-size:13px;color:${b.ink};margin-top:16px">${byAdmin ? "Use the new password your administrator shared with you to sign in, then change it to one only you know." : "You can now sign in with your new password."}</div>
    <div style="font-family:${SANS};font-size:12px;color:${b.crimson};margin-top:12px">Didn't do this? Contact us right away${site.helpline ? " on WhatsApp" : ""} so we can secure your account.</div>`;

  return emailLayout({
    title: `Password changed · ${site.name}`,
    preheader: `The password for your ${site.name} account was changed.`,
    logoUrl,
    site,
    body,
  });
};

export default { buildPasswordChangedEmailHtml };
