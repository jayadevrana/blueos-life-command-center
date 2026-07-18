import crypto from 'node:crypto';

function key() {
  const hex = process.env.BLUEOS_SECRET || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  return Buffer.from(hex, 'hex').subarray(0, 32);
}

export function encrypt(plain: string): string {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join(':');
}

export function decrypt(payload: string | null | undefined): string {
  if (!payload) return '';
  if (!payload.startsWith('v1:')) return payload; // legacy/plain
  try {
    const [, ivb, tagb, datab] = payload.split(':');
    const iv = Buffer.from(ivb, 'base64');
    const tag = Buffer.from(tagb, 'base64');
    const data = Buffer.from(datab, 'base64');
    const dec = crypto.createDecipheriv('aes-256-gcm', key(), iv);
    dec.setAuthTag(tag);
    const out = Buffer.concat([dec.update(data), dec.final()]);
    return out.toString('utf8');
  } catch {
    return '';
  }
}

export function maskSecret(s?: string | null) {
  if (!s) return '';
  const v = s.length > 8 ? s.slice(0, 4) + '••••' + s.slice(-4) : '••••';
  return v;
}
