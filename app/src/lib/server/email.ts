// Sends transactional email through Resend's HTTP API; no SDK is needed.
export type Mail = { to: string; subject: string; text: string; html: string };
export type MailTransport = (mail: Mail) => Promise<void>;

let override: MailTransport | null = null;

// Tests replace delivery so no message leaves the machine.
export function setMailTransport(transport: MailTransport | null) { override = transport; }

export function emailEnabled() {
  return Boolean(override || (process.env.RESEND_API_KEY && process.env.EMAIL_FROM));
}

export async function sendMail(mail: Mail) {
  if (override) return override(mail);
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error('Email delivery is not configured');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(10_000),
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html })
  });
  if (!response.ok) throw new Error(`Resend responded ${response.status}`);
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

export function passwordResetMail(to: string, name: string, url: string): Mail {
  const text = [`Assalamu'alaikum ${name},`, '',
    'Kami menerima permintaan untuk mengatur ulang kata sandi akun RJI Smart TPQ Anda.',
    'Buka tautan berikut untuk membuat kata sandi baru. Tautan berlaku 1 jam dan hanya dapat dipakai sekali:', '', url, '',
    'Jika Anda tidak meminta perubahan ini, abaikan email ini. Kata sandi Anda tetap sama.', '',
    'TPQ Riyadhul Jannah Indonesia'].join('\n');
  const html = `<p>Assalamu'alaikum ${escapeHtml(name)},</p>
<p>Kami menerima permintaan untuk mengatur ulang kata sandi akun RJI Smart TPQ Anda.</p>
<p><a href="${escapeHtml(url)}">Buat kata sandi baru</a></p>
<p>Tautan berlaku 1 jam dan hanya dapat dipakai sekali. Jika tautan tidak dapat dibuka, salin alamat ini ke browser:<br>${escapeHtml(url)}</p>
<p>Jika Anda tidak meminta perubahan ini, abaikan email ini. Kata sandi Anda tetap sama.</p>
<p>TPQ Riyadhul Jannah Indonesia</p>`;
  return { to, subject: 'Atur ulang kata sandi RJI Smart TPQ', text, html };
}
