import { env } from '../config/env.js';
import { EmailLog } from '../models/saasEntities.js';

function wrapTemplate(title, bodyHtml, ctaText = null, ctaUrl = null) {
  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#FAF5ED;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1E130D;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:560px;background:#FFFDF9;border:1px solid #E8D9C3;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="background:#1E130D;padding:28px 32px;text-align:center;">
              <div style="font-size:22px;font-weight:700;letter-spacing:0.22em;color:#FAF5ED;">NEXORA</div>
              <div style="font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:#D9B94E;margin-top:4px;">Cafe SaaS Platform</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="font-size:22px;margin:0 0 12px;color:#1E130D;">${title}</h1>
              <div style="font-size:14px;line-height:1.65;color:#3E271A;">${bodyHtml}</div>
              ${
                ctaText && ctaUrl
                  ? `<div style="margin:26px 0 8px;text-align:center;">
                      <a href="${ctaUrl}" style="display:inline-block;padding:13px 28px;border-radius:999px;background:#1E130D;color:#F2E5B7;text-decoration:none;font-weight:600;font-size:14px;">${ctaText}</a>
                     </div>
                     <p style="font-size:11px;color:#7B6150;word-break:break-all;margin-top:12px;">Or copy link: ${ctaUrl}</p>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="background:#F3E9DA;padding:16px 32px;text-align:center;font-size:11px;color:#6E5544;">
              © ${new Date().getFullYear()} NEXORA Platform • Never share your account tokens or links.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail({ tenantId = null, to, type, subject, html, text = '' }) {
  const cleanTo = String(to || '').trim().toLowerCase();
  if (!cleanTo) return { ok: false, status: 'FAILED', error: 'Missing recipient email.' };

  if (!env.RESEND_API_KEY) {
    await EmailLog.create({
      tenantId,
      recipientEmail: cleanTo,
      type,
      subject,
      provider: 'resend',
      status: 'NOT_CONFIGURED',
      error: 'RESEND_API_KEY is not configured in server environment.',
    });
    return { ok: false, status: 'NOT_CONFIGURED' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [cleanTo],
        subject,
        html,
        ...(text ? { text } : {}),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.message || `Resend returned HTTP ${res.status}`;
      await EmailLog.create({
        tenantId,
        recipientEmail: cleanTo,
        type,
        subject,
        provider: 'resend',
        status: 'FAILED',
        error: errMsg,
      });
      return { ok: false, status: 'FAILED', error: errMsg };
    }

    await EmailLog.create({
      tenantId,
      recipientEmail: cleanTo,
      type,
      subject,
      provider: 'resend',
      providerMessageId: data?.id || null,
      status: 'SENT',
    });

    return { ok: true, status: 'SENT', id: data?.id };
  } catch (err) {
    await EmailLog.create({
      tenantId,
      recipientEmail: cleanTo,
      type,
      subject,
      provider: 'resend',
      status: 'FAILED',
      error: err.message,
    });
    return { ok: false, status: 'FAILED', error: err.message };
  }
}

export async function sendOwnerInviteEmail({ tenant, ownerName, email, setupUrl }) {
  return sendTransactionalEmail({
    tenantId: tenant._id,
    to: email,
    type: 'OWNER_INVITE',
    subject: `Welcome to NEXORA — Activate ${tenant.name}`,
    html: wrapTemplate(
      `Welcome aboard, ${ownerName}! ☕`,
      `<p>Your cafe <strong>${tenant.name}</strong> (ID: <strong>${tenant.cafeId}</strong>) has been registered on the NEXORA SaaS Platform.</p>
       <p>Click the button below to securely set up your password and activate your cafe dashboard. For your security, we never send passwords over email.</p>
       <p><em>This single-use link expires in 48 hours.</em></p>`,
      'Set Up Password & Activate',
      setupUrl
    ),
  });
}

export async function sendPasswordResetEmail({ tenantId = null, name, email, resetUrl }) {
  return sendTransactionalEmail({
    tenantId,
    to: email,
    type: 'PASSWORD_RESET',
    subject: 'Reset your NEXORA password',
    html: wrapTemplate(
      'Password Reset Request',
      `<p>Hi ${name || 'there'},</p>
       <p>We received a request to reset your NEXORA account password. Click below to choose a new password. If you didn't request this, you can safely ignore this email.</p>
       <p><em>This link expires in 1 hour.</em></p>`,
      'Reset Password',
      resetUrl
    ),
  });
}

export async function sendSubscriptionEmail({ tenant, email, type, subject, title, bodyHtml, ctaUrl = null }) {
  return sendTransactionalEmail({
    tenantId: tenant._id,
    to: email,
    type,
    subject,
    html: wrapTemplate(title, bodyHtml, ctaUrl ? 'Open Billing Dashboard' : null, ctaUrl),
  });
}
