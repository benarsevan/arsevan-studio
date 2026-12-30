/** Yerel sunucunun sınırı: yalnız bu bilgisayardaki kendi sayfası istek yapabilir. */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ArsHata } from '../src/hatalar.ts';

/** Her açılışta değişen belirteç; sayfanın içine yazılır, başka site okuyamaz. */
export const BELIRTEC = randomBytes(24).toString('hex');
export const BELIRTEC_BASLIGI = 'x-arsevan-belirtec';
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
export function basliklar(y: ServerResponse) { y.setHeader('X-Content-Type-Options', 'nosniff'); y.setHeader('Referrer-Policy', 'no-referrer'); y.setHeader('Cross-Origin-Resource-Policy', 'same-origin'); y.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); y.setHeader('X-Frame-Options', 'DENY'); }
/** Host denetimi, başka bir alan adının 127.0.0.1'e yönlendirilmesini durdurur. */
export function hostDenetle(i: IncomingMessage, port: number) { if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(i.headers.host ?? '')) throw new ArsHata('ARS-104'); }
export function istekDenetle(i: IncomingMessage) {
  const site = i.headers['sec-fetch-site']; if (site !== undefined && site !== 'same-origin' && site !== 'none') throw new ArsHata('ARS-104'); if (i.method === 'GET') return;
  const o = i.headers.origin; if (o !== undefined && o !== `http://${i.headers.host}`) throw new ArsHata('ARS-104'); const b = Buffer.from(String(i.headers[BELIRTEC_BASLIGI] ?? '')), a = Buffer.from(BELIRTEC); if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ArsHata('ARS-104');
}
export async function govde(i: IncomingMessage, enCok: number): Promise<Buffer> { if (Number(i.headers['content-length'] ?? 0) > enCok) throw new ArsHata('ARS-203'); const p: Buffer[] = []; let n = 0; for await (const b of i as AsyncIterable<Buffer>) { n += b.length; if (n > enCok) throw new ArsHata('ARS-203'); p.push(b); } return Buffer.concat(p); }
