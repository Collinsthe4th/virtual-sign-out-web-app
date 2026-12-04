import nodemailer from "nodemailer";

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function emailConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendNewSignatureEmail(opts: {
  to: string;
  ownerName: string;
  signerName: string;
  message: string | null;
  total: number;
  dashboardUrl: string;
}): Promise<void> {
  if (!emailConfigured()) return;
  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const first = opts.ownerName.trim().split(/\s+/)[0] || "there";
  const subject = `✍️ ${opts.signerName} just signed your shirt`;
  const messageBlock = opts.message
    ? `<p style="margin:16px 0;padding:12px 16px;background:#fff4ec;border-left:4px solid #ff6b00;border-radius:6px;color:#111">“${esc(opts.message)}”</p>`
    : "";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;padding:24px;color:#111">
  <div style="font-size:20px;font-weight:700;margin-bottom:8px"><span style="color:#ff6b00">Sign</span> My Shirt</div>
  <p>Hi ${esc(first)},</p>
  <p><strong>${esc(opts.signerName)}</strong> just signed your sign-out shirt 🎓</p>
  ${messageBlock}
  <p>Your shirt now has <strong>${opts.total}</strong> signature${opts.total === 1 ? "" : "s"}.</p>
  <p><a href="${esc(opts.dashboardUrl)}" style="display:inline-block;background:#ff6b00;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:700">See your shirt</a></p>
  <p style="color:#777;font-size:12px">You can turn these emails off in your shirt settings.</p>
</div>`;
  const text = `${opts.signerName} just signed your sign-out shirt.${opts.message ? `\n\n"${opts.message}"` : ""}\n\nTotal signatures: ${opts.total}\n${opts.dashboardUrl}`;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: opts.to,
    subject,
    html,
    text,
  });
}
