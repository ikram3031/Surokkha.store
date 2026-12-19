import { config } from "../config/index.js";
import { resolveAlertRecipients } from "./notificationRecipients.js";
import { getSmtpTransport, getWebmailAddress, copyToWebmailInbox } from "../services/smtpConfig.service.js";
import { resolveStorefrontForEmail } from "../templates/surokkhaBrand.js";

const lightThemeHtml = (title, body, brandName) => `
<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #0f172a; }
  .container { max-width: 600px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 8px; border: 1px solid #e2e8f0; }
  .header { border-bottom: 1px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
  .title { font-size: 20px; font-weight: bold; margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
  .content { font-size: 15px; line-height: 1.6; color: #334155; }
  .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="title">${title}</h1>
    </div>
    <div class="content">
      ${body}
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} ${brandName || config.brandName || "Our Store"}. All rights reserved.
    </div>
  </div>
</body>
</html>
`;

// Sends acknowledgment email to the customer who submitted the contact form
export const sendContactAcknowledgment = async ({ name, email, message, siteKey, clientDomain }) => {
  try {
    if (!email) return;

    const [{ transport, config: smtpConfig }, webmailAddress] = await Promise.all([
      getSmtpTransport(),
      getWebmailAddress(),
    ]);
    if (!smtpConfig.isConfigured || !transport) return;

    const site = (siteKey || clientDomain)
      ? await resolveStorefrontForEmail({ siteKey, clientDomain })
      : null;
    const fromName = site?.name || smtpConfig.fromName || config.brandName || "Store Contact";
    const smtpEmail = smtpConfig.fromEmail || smtpConfig.user || webmailAddress || `no-reply@${config.domain || "plexivia.online"}`;
    const fromAddress = { name: fromName, address: smtpEmail };
    const replyEmail = site?.email || webmailAddress;

    const customerHtml = lightThemeHtml(
      "Thank you for contacting us!",
      `<p>Hi ${name || "Valued Customer"},</p>
       <p>We have received your message and our support team will get back to you as soon as possible.</p>
       <p><strong>Your Message:</strong></p>
       <div style="background: #f1f5f9; padding: 15px; border-radius: 6px; color: #475569; border-left: 4px solid #0284c7;">
         ${(message || "").replace(/\n/g, "<br>")}
       </div>
       <p style="margin-top: 20px;">Best regards,<br>The ${fromName} Team</p>`,
      fromName
    );

    await transport.sendMail({
      from: fromAddress,
      to: email,
      replyTo: replyEmail ? { name: fromName, address: replyEmail } : fromAddress,
      subject: `Thank you for contacting ${fromName}`,
      html: customerHtml,
    });
  } catch (error) {
    console.error("Error sending contact acknowledgment email:", error);
  }
};

export const sendContactAcknowledgementEmail = sendContactAcknowledgment;

// Sends an email reply from the dashboard admin to the customer and copies to Webmail Inbox
export const sendContactReplyEmail = async ({
  toEmail,
  customerName,
  originalMessage,
  replyMessage,
  adminName,
  siteKey,
  clientDomain,
}) => {
  try {
    if (!toEmail) {
      throw new Error("Recipient email missing");
    }

    const [{ transport, config: smtpConfig }, webmailAddress] = await Promise.all([
      getSmtpTransport(),
      getWebmailAddress(),
    ]);
    if (!smtpConfig.isConfigured || !transport) {
      throw new Error("SMTP credentials missing or unconfigured");
    }

    const site = (siteKey || clientDomain)
      ? await resolveStorefrontForEmail({ siteKey, clientDomain })
      : null;
    const fromName = site?.name || smtpConfig.fromName || config.brandName || "Customer Support";
    const smtpEmail = smtpConfig.fromEmail || smtpConfig.user || webmailAddress || `no-reply@${config.domain || "plexivia.online"}`;
    const fromAddress = { name: fromName, address: smtpEmail };
    const replyEmail = site?.email || webmailAddress;
    const replyToAddress = replyEmail ? { name: fromName, address: replyEmail } : fromAddress;
    const replySubject = `Re: Your inquiry on ${fromName}`;

    const replyHtml = lightThemeHtml(
      `Response to your inquiry`,
      `<p>Hi ${customerName || "there"},</p>
       <div style="font-size: 15px; line-height: 1.6; color: #0f172a; margin: 15px 0;">
         ${(replyMessage || "").replace(/\n/g, "<br>")}
       </div>
       <p style="color: #64748b; font-size: 13px; margin-top: 25px;">— ${adminName || "Support Team"}, ${fromName}</p>
       <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 25px 0 15px 0;" />
       <p style="font-size: 12px; color: #94a3b8; margin-bottom: 5px;"><strong>Your Original Message:</strong></p>
       <blockquote style="font-size: 13px; color: #64748b; margin: 0; padding: 10px 15px; background: #f8fafc; border-left: 3px solid #cbd5e1; border-radius: 4px;">
         ${(originalMessage || "").replace(/\n/g, "<br>")}
       </blockquote>`,
      fromName
    );

    const info = await transport.sendMail({
      from: fromAddress,
      to: toEmail,
      replyTo: replyToAddress,
      subject: replySubject,
      html: replyHtml,
    });

    await copyToWebmailInbox({
      from: fromAddress,
      to: toEmail,
      replyTo: toEmail,
      subject: `[Support Reply to ${customerName || toEmail}] ${replySubject}`,
      html: replyHtml,
    });

    return info;
  } catch (error) {
    console.error("Error sending contact reply email:", error);
    throw error;
  }
};

// Forwards incoming contact inquiry to active alert recipients and copies to Webmail Inbox
export const forwardContactInquiryToAdmin = async ({ name, email, phone, subject, message }) => {
  try {
    const [{ transport, config: smtpConfig }, webmailAddress] = await Promise.all([
      getSmtpTransport(),
      getWebmailAddress(),
    ]);

    const fromName = smtpConfig.fromName || config.brandName || "Surokkha";
    const fallbackEmail = smtpConfig.fromEmail || smtpConfig.user || webmailAddress || `no-reply@${config.domain || "plexivia.online"}`;
    const fromAddress = smtpConfig.fromAddress || { name: fromName, address: fallbackEmail };

    let recipients = [];
    try {
      recipients = await resolveAlertRecipients();
    } catch (dbErr) {
      console.error("[Contact Email] Loading alert email recipients failed:", dbErr.message);
    }

    const forwardSubject = `📩 [New Inquiry for ${config.brandName || "Store"}] ${subject || "Contact Form"}`;
    const forwardHtml = lightThemeHtml(
      "New Customer Inquiry Received",
      `<p>A new customer inquiry has been received on <strong>${webmailAddress || config.supportEmail || config.brandName || "Store Support"}</strong>:</p>
       <table style="width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 14px;">
         <tr><td style="padding: 8px; font-weight: bold; color: #64748b; width: 120px;">Name:</td><td style="padding: 8px; color: #0f172a;">${name || "Anonymous"}</td></tr>
         <tr><td style="padding: 8px; font-weight: bold; color: #64748b;">Email:</td><td style="padding: 8px; color: #0f172a;"><a href="mailto:${email}">${email}</a></td></tr>
         <tr><td style="padding: 8px; font-weight: bold; color: #64748b;">Phone:</td><td style="padding: 8px; color: #0f172a;">${phone || "N/A"}</td></tr>
         <tr><td style="padding: 8px; font-weight: bold; color: #64748b;">Subject:</td><td style="padding: 8px; color: #0f172a;">${subject || "General Inquiry"}</td></tr>
       </table>
       <p><strong>Message:</strong></p>
       <div style="background: #f8fafc; padding: 15px; border-radius: 6px; color: #334155; border-left: 4px solid #e11d48;">
         ${(message || "").replace(/\n/g, "<br>")}
       </div>
       <p style="margin-top: 20px; font-size: 12px; color: #94a3b8;">You can reply directly to this email to respond to the customer.</p>`
    );

    if (smtpConfig.isConfigured && transport && recipients.length > 0) {
      try {
        await transport.sendMail({
          from: fromAddress,
          to: recipients,
          replyTo: email,
          subject: forwardSubject,
          html: forwardHtml,
        });
      } catch (smtpErr) {
        console.error("Error forwarding contact inquiry via SMTP:", smtpErr);
      }
    }

    await copyToWebmailInbox({
      from: fromAddress,
      to: webmailAddress || fallbackEmail,
      replyTo: email,
      subject: forwardSubject,
      html: forwardHtml,
    });
  } catch (error) {
    console.error("Error forwarding contact inquiry to admin:", error);
  }
};
