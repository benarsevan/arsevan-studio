/** Bağlantıların internet istekleri: yalnız https, yalnız herkese açık adres, sınırlı boyut ve süre. Kişinin eklediği veya bir servisin verdiği adres ev ağındaki cihazlara ulaşamaz. */
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { ArsHata } from '../../src/hatalar.ts';

const KAPALI = new BlockList(); for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) KAPALI.addSubnet(a, n, 'ipv4'); for (const [a, n] of [['::', 127], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) KAPALI.addSubnet(a, n, 'ipv6');
/** IPv6 içine yazılmış IPv4 (::ffff:127.0.0.1) da kapalıdır. */
export const kapaliMi = (ip: string): boolean => { const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1] ?? ip; return /^::ffff:/i.test(v4) || KAPALI.check(v4, isIP(v4) === 6 ? 'ipv6' : 'ipv4'); };

export interface Ag { /** testte sahte sunucuya izin verir */ yerel?: boolean; coz?: (ad: string) => Promise<string[]> }
const coz = async (ad: string) => (await lookup(ad, { all: true })).map((x) => x.address);
/** Adres kullanılabilir mi? Değilse hata verir. */
export async function adresDenetle(adres: string | URL, ag: Ag = {}): Promise<URL> {
  let u: URL; try { u = new URL(adres); } catch { throw new ArsHata('ARS-806', 'Adres okunamadı.'); } if (ag.yerel && u.hostname === '127.0.0.1') return u;
  if (u.protocol !== 'https:' || u.username || u.password) throw new ArsHata('ARS-806', 'Adres https:// ile başlamalı.'); const ad = u.hostname.replace(/^\[|\]$/g, ''), ipler = isIP(ad) ? [ad] : await (ag.coz ?? coz)(ad).catch(() => []);
  if (!ipler.length) throw new ArsHata('ARS-806', 'Adres bulunamadı.'); if (ipler.some(kapaliMi)) throw new ArsHata('ARS-806', 'Bu adres internette değil.'); return u;
}
export interface Istek { metot?: string; basliklar?: Record<string, string>; govde?: string; sinyal?: AbortSignal | undefined; /** ms */ sure?: number; /** cevap parça parça gelir; süre yalnız ilk cevaba kadardır */ akan?: boolean }
/** Yönlendirme izlenmez: giriş bilgisi başka adrese gitmesin. */
export async function gonder(adres: string | URL, i: Istek = {}, ag: Ag = {}): Promise<Response> {
  const u = await adresDenetle(adres, ag), zaman = new AbortController(), z = setTimeout(() => zaman.abort(), i.sure ?? 30_000).unref(), dur = i.sinyal ? AbortSignal.any([zaman.signal, i.sinyal]) : zaman.signal;
  try { return await fetch(u, { method: i.metot ?? 'GET', headers: { Accept: 'application/json', ...i.basliklar }, ...(i.govde === undefined ? {} : { body: i.govde }), redirect: 'manual', signal: dur }); } catch (h) { clearTimeout(z); if (i.sinyal?.aborted) throw h; throw new ArsHata('ARS-805', zaman.signal.aborted ? 'Cevap zamanında gelmedi.' : 'Sunucuya ulaşılamadı.'); } finally { if (i.akan) clearTimeout(z); }
}
export async function govdeAl(y: Response, enCok = 4e6): Promise<Buffer> { const p: Uint8Array[] = []; let n = 0; if (y.body) for await (const b of y.body as unknown as AsyncIterable<Uint8Array>) { n += b.length; if (n > enCok) throw new ArsHata('ARS-806', 'Gelen cevap çok büyük.'); p.push(b); } return Buffer.concat(p); }
/** Akan cevabın olayları (text/event-stream). */
export async function* olaylar(y: Response, enCok = 40e6): AsyncGenerator<string> {
  let kalan = '', n = 0; const c = new TextDecoder(); if (!y.body) return;
  const ver = (x: string) => x.split(/\r\n|\r|\n/).filter((s) => s.startsWith('data:')).map((s) => s.slice(5).replace(/^ /, '')).join('\n');
  for await (const b of y.body as unknown as AsyncIterable<Uint8Array>) { n += b.length; if (n > enCok) throw new ArsHata('ARS-805', 'Gelen cevap çok büyük.'); kalan += c.decode(b, { stream: true }); for (let m; (m = /\r\n\r\n|\n\n|\r\r/.exec(kalan)); ) { const v = ver(kalan.slice(0, m.index)); kalan = kalan.slice(m.index + m[0].length); if (v) yield v; } }
  const v = ver(kalan); if (v) yield v;
}
