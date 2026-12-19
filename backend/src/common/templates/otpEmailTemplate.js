import { BRAND, SANS, SERIF, esc, emailLayout, resolveSite } from "./surokkhaBrand.js";

// What each OTP email says, by purpose; unknown types fall back to registration
export const OTP_EMAIL_COPY = {
  registration: { subject: (b) => `Your ${b} OTP verification code`, heading: "Verify your email", action: "finish verifying your account" },
  "forgot-password": { subject: (b) => `Your ${b} Password Reset Code`, heading: "Reset your password", action: "reset your password" },
  membership: { subject: (b) => `Your ${b} membership verification code`, heading: "Confirm your membership", action: "confirm your membership and unlock your member discount" },
};
export const otpEmailCopy = (type) => OTP_EMAIL_COPY[type] || OTP_EMAIL_COPY.registration;

// One-time password email for any OTP purpose, styled dynamically for the storefront
export const buildOtpEmailHtml = ({ name, otp, type = "registration", logoUrl, siteKey, clientDomain, site: providedSite } = {}) => {
  const site = providedSite || resolveSite({ site: siteKey, clientDomain });
  const b = site.brand || BRAND;
  const { heading, action } = otpEmailCopy(type);

  const body = `
    <div style="font-family:${SERIF};font-size:22px;font-weight:600;color:${b.maroon};line-height:1.25">${heading}</div>
    <div style="font-family:${SANS};font-size:13.5px;color:${b.muted};margin-top:6px">Hello ${esc(name || "there")}, use this one-time code to ${action}.</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px;border-collapse:separate">
      <tr><td align="center" bgcolor="${b.blush}" style="background:${b.blush};border:1px solid ${b.line};border-radius:12px;padding:22px 16px">
        <div style="font-family:${SANS};font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${b.crimson};font-weight:700">Your code</div>
        <div style="font-family:${SANS};font-size:34px;font-weight:700;letter-spacing:10px;color:${b.maroon};margin-top:6px">${esc(otp)}</div>
        <div style="font-family:${SANS};font-size:11.5px;color:${b.muted};margin-top:6px">Expires in 10 minutes</div>
      </td></tr>
    </table>

    <div style="font-family:${SANS};font-size:12px;color:${b.muted};margin-top:14px">If you didn't request this code, you can ignore this email. Never share it with anyone, including our team.</div>`;

  return emailLayout({
    title: `${heading} · ${site.name}`,
    preheader: `Your ${site.name} code is ${otp}`,
    logoUrl,
    site,
    body,
  });
};

export default { buildOtpEmailHtml, otpEmailCopy };
