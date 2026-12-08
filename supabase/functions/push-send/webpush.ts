// Web Push: VAPID imzosi (RFC 8292) va xabarni shifrlash (RFC 8291, aes128gcm).
// Faqat standart Web Crypto ishlatiladi — Deno (Supabase) va Node'da bir xil ishlaydi.

const te = new TextEncoder();

export const b64u = {
  enc(buf: ArrayBuffer | Uint8Array): string {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec(s: string): Uint8Array {
    const t = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  },
};

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

export type EncryptDebug = { ecdh?: Uint8Array; cek?: Uint8Array; nonce?: Uint8Array };

// RFC 8291: obunachining kaliti (p256dh) va auth sirri bilan xabarni shifrlaydi.
// salt va asKeys faqat sinov uchun beriladi (RFC misolidagi qiymatlar bilan tekshirish).
export async function encrypt(
  payload: Uint8Array, uaPublicB64: string, authB64: string,
  opts: { salt?: Uint8Array; asKeys?: CryptoKeyPair; debug?: EncryptDebug } = {},
): Promise<Uint8Array> {
  const uaPublic = b64u.dec(uaPublicB64);
  const auth = b64u.dec(authB64);
  const salt = opts.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const as = opts.asKeys ?? await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, concat(te.encode('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  if (opts.debug) Object.assign(opts.debug, { ecdh, cek, nonce });
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // bitta yozuv: matn + 0x02 (oxirgi yozuv belgisi)
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(payload, new Uint8Array([2]))));
  const header = new Uint8Array(21 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat(header, ct);
}

export type PrivateJwk = { kty: string; crv: string; x: string; y: string; d: string };

// RFC 8292: push xizmati uchun "vapid t=<JWT>, k=<ochiq kalit>" sarlavhasi
export async function vapidHeader(endpoint: string, jwk: PrivateJwk, subject: string, now = Date.now()): Promise<string> {
  const aud = new URL(endpoint).origin;
  const head = b64u.enc(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u.enc(te.encode(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head + '.' + body)));
  return `vapid t=${head}.${body}.${b64u.enc(sig)}, k=${publicFromJwk(jwk)}`;
}

export function publicFromJwk(jwk: { x: string; y: string }): string {
  return b64u.enc(concat(new Uint8Array([4]), b64u.dec(jwk.x), b64u.dec(jwk.y)));
}

export async function newVapidKeys(): Promise<{ pub: string; jwk: PrivateJwk }> {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const j = await crypto.subtle.exportKey('jwk', kp.privateKey) as PrivateJwk;
  const jwk = { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d };
  return { pub: publicFromJwk(jwk), jwk };
}

export type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };

// Bitta obunachiga yuborish: HTTP holat kodi va (xato boʻlsa) javob matni qaytadi
export async function sendPush(sub: Sub, message: unknown, jwk: PrivateJwk, subject: string, ttl = 86400): Promise<{ status: number; text: string }> {
  const body = await encrypt(te.encode(JSON.stringify(message)), sub.keys.p256dh, sub.keys.auth);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidHeader(sub.endpoint, jwk, subject),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(ttl),
      Urgency: 'high',
    },
    body,
  });
  const text = r.ok ? '' : (await r.text().catch(() => '')).slice(0, 300);
  return { status: r.status, text };
}
