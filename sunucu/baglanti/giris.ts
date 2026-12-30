/** Kişinin kendi tarayıcısında hesabına girmesi (OAuth, PKCE). Parola programa hiç gelmez: kişi servisin sayfasında izin verir, tarayıcı bu bilgisayardaki geçici adrese döner. */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ArsHata } from '../../src/hatalar.ts';
import { nesne } from '../../src/ortak.ts';
import { type Ag, adresDenetle, gonder, govdeAl } from './ag.ts';
import type { Jeton, ServisKaydi } from './kasa.ts';

export const rastgele = (): string => randomBytes(32).toString('base64url');
export const ozet = (x: string): string => createHash('sha256').update(x).digest('base64url');
const ayni = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
/** Dönüş adresinin kapıları. Servislere bu dördü bildirilir; biri doluysa sonraki kullanılır. */
export const DONUS_KAPILARI = [5291, 5292, 5293, 5294] as const, DONUS_YOLU = '/auth/callback';
/** ElevenLabs gibi servislerin programı tanıdığı dosya; arsevan.studio'da durur, içinde kişisel bilgi yoktur. */
export const TANITIM = 'https://arsevan.studio/baglanti/arsevan-studio.json';
const SURE = 10 * 60_000;

const SAYFA = (baslik: string, soz: string) => `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Arsevan Studio</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:.5rem;padding:2rem;background:#f8e6d0;color:#1e1f26;font:500 20px/1.4 'Segoe Print',sans-serif;text-align:center}h1{margin:0;font-size:2rem}p{margin:0}</style><h1>${baslik}</h1><p>${soz}</p></html>`;
/** Kişi yeniden "Bağla"ya bastı veya bağlantıyı kesti; eski giriş bırakıldı, kişiye hata gösterilmez. */
export class GirisBirakildi extends Error {}
export interface Donus { adres: string; sonuc: Promise<URLSearchParams>; kapat: () => void }
/** Tarayıcının döneceği geçici adresi açar. Yalnız bu girişin işaretini (state) taşıyan ilk dönüşü kabul eder, sonra kapanır. */
export async function donusBekle(isaret: string, kapilar: readonly number[] = DONUS_KAPILARI, sure = SURE): Promise<Donus> {
  let tamam!: (p: URLSearchParams) => void, olmadi!: (h: Error) => void; const sonuc = new Promise<URLSearchParams>((r, x) => { tamam = r; olmadi = x; }); sonuc.catch(() => undefined);
  const s = createServer((i, y) => {
    const { port } = s.address() as AddressInfo, taban = `http://127.0.0.1:${port}`, u = URL.canParse(i.url ?? '/', taban) ? new URL(i.url ?? '/', taban) : new URL(taban); y.setHeader('Cache-Control', 'no-store'); y.setHeader('Referrer-Policy', 'no-referrer'); y.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'"); y.setHeader('Connection', 'close');
    if (i.method !== 'GET' || i.headers.host !== `127.0.0.1:${port}` || u.pathname !== DONUS_YOLU || !ayni(u.searchParams.get('state') ?? '', isaret)) { y.statusCode = 404; y.end(); return; }
    const oldu = !u.searchParams.has('error') && u.searchParams.has('code'); y.setHeader('Content-Type', 'text/html; charset=utf-8'); y.end(oldu ? SAYFA('Tamam, izin verdin', 'Bu sekmeyi kapat, Arsevan Studio’ya dön.') : SAYFA('Bağlanmadı', 'Bu sekmeyi kapat. İstersen programdan yeniden dene.')); kapat(); tamam(u.searchParams);
  });
  const z = setTimeout(() => { kapat(); olmadi(new ArsHata('ARS-802', 'Süre doldu.')); }, sure); z.unref(); function kapat() { clearTimeout(z); s.close(); }
  for (const k of kapilar) if (await new Promise<boolean>((r) => { const hata = () => r(false); s.once('error', hata); s.listen(k, '127.0.0.1', () => { s.off('error', hata); r(true); }); })) { s.unref(); return { adres: `http://127.0.0.1:${(s.address() as AddressInfo).port}${DONUS_YOLU}`, sonuc, kapat: () => { kapat(); olmadi(new GirisBirakildi('Giriş bırakıldı')); } }; }
  clearTimeout(z); throw new ArsHata('ARS-802', 'Dönüş adresi açılamadı.');
}

/** Giriş sunucusunun hata cevabı. kod, belgelerdeki makine adıdır; ayrıntısı günlüğe yazılmaz. */
export class GirisHatasi extends Error { readonly kod: string; readonly durum: number; constructor(kod: string, durum: number) { super(`Giriş sunucusu ${durum} ${kod}`); this.kod = kod; this.durum = durum; } }
export async function formGonder(adres: string, alanlar: Record<string, string>, ag: Ag = {}): Promise<Record<string, unknown>> {
  const y = await gonder(adres, { metot: 'POST', basliklar: { 'Content-Type': 'application/x-www-form-urlencoded' }, govde: new URLSearchParams(alanlar).toString() }, ag), m = (await govdeAl(y)).toString('utf8'); let v: Record<string, unknown> = {}; try { v = nesne(JSON.parse(m)); } catch { /* boş veya JSON olmayan cevap */ }
  if (!y.ok) { const e = v.error, kod = typeof e === 'string' ? e : String(nesne(e).code ?? ''); throw new GirisHatasi(/^[\w.-]{1,60}$/.test(kod) ? kod : 'bilinmiyor', y.status); } return v;
}
export function jetonOku(v: Record<string, unknown>, simdi: number, eski: Jeton | null = null, istenen: string[] = []): Jeton {
  if (typeof v.access_token !== 'string' || !v.access_token || (typeof v.token_type === 'string' && v.token_type.toLowerCase() !== 'bearer')) throw new ArsHata('ARS-802', 'Giriş cevabı eksik.');
  return { erisim: v.access_token, yenileme: typeof v.refresh_token === 'string' ? v.refresh_token : (eski?.yenileme ?? ''), bitis: simdi + (typeof v.expires_in === 'number' ? v.expires_in : 3600) * 1000, kapsam: typeof v.scope === 'string' ? v.scope.split(' ').filter(Boolean) : (eski?.kapsam ?? istenen) };
}
/** Bu cevaplardan sonra eski giriş bir daha kullanılamaz, kişi yeniden girer. */
export const bittiMi = (h: unknown): boolean => h instanceof GirisHatasi && (['invalid_grant', 'invalid_refresh_token', 'token_expired', 'refresh_token_expired', 'refresh_token_invalidated', 'refresh_token_reused', 'invalid_client'].includes(h.kod) || (h.durum === 401 && h.kod === 'bilinmiyor'));

/** Servisin giriş bilgisi: nereye gidilecek, hangi izinler istenecek. */
export interface GirisYeri { izin: string; jeton: string; iptal: string; kayit: string; tanitim: boolean; kaynak: string; kapsam: string[]; veren: string; verenli: boolean }
const jsonAl = async (adres: string, ag: Ag): Promise<Record<string, unknown> | null> => { const y = await gonder(adres, {}, ag); if (!y.ok) { await y.body?.cancel(); return null; } try { return nesne(JSON.parse((await govdeAl(y, 1e6)).toString('utf8'))); } catch { return null; } };
const metin = (v: unknown) => (typeof v === 'string' ? v : ''), liste = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** İki adres aynı kuruluşun mu? api.us.ornek.com ile ornek.com aynıdır. */
const kurum = (adres: string) => new URL(adres).hostname.split('.').slice(/\.(?:com|co|org|net|gov|edu|ac)\.[a-z]{2}$/.test(new URL(adres).hostname) ? -3 : -2).join('.');
const kaynakBilgisi = (u: URL): string[] => [`${u.origin}/.well-known/oauth-protected-resource${u.pathname.replace(/\/$/, '')}`, `${u.origin}/.well-known/oauth-protected-resource`];
/** Bilgi bu adres için mi? Aynı sunucudaki başka bir servisin bilgisi bu servise giriş koydurmaz. */
const kapsar = (kaynak: string, u: URL): boolean => { if (!URL.canParse(kaynak)) return false; const k = new URL(kaynak), y = k.pathname.replace(/\/$/, ''); return k.origin === u.origin && (u.pathname === y || u.pathname.startsWith(`${y}/`)); };
/** Araçlarının listesini herkese gösteren servis de giriş isteyebilir (CapCut böyle). Bunu kendi giriş bilgisinde yazar. */
export async function girisIster(adres: string, ag: Ag = {}): Promise<boolean> { const u = new URL(adres); for (const a of kaynakBilgisi(u)) { const k = await jsonAl(a, ag); if (liste(k?.authorization_servers).length && kapsar(metin(k!.resource), u)) return true; } return false; }
export async function girisYeriBul(adres: string, izinBasligi: string, ag: Ag = {}): Promise<GirisYeri> {
  const u = new URL(adres), soylenen = /resource_metadata="([^"]+)"/i.exec(izinBasligi)?.[1]; let k: Record<string, unknown> | null = null; for (const a of [soylenen, ...kaynakBilgisi(u)]) if (a && (k = await jsonAl(a, ag))) break;
  const kaynak = metin(k?.resource) || adres; if (new URL(kaynak).origin !== u.origin) throw new ArsHata('ARS-806', 'Servisin giriş bilgisi kendi adresiyle uyuşmuyor.');
  for (const veren of [...liste(k?.authorization_servers).slice(0, 3), u.origin]) {
    const v = new URL(veren), y = v.pathname.replace(/\/$/, ''); let m: Record<string, unknown> | null = null; for (const a of [`${v.origin}/.well-known/oauth-authorization-server${y}`, `${v.origin}/.well-known/openid-configuration${y}`, ...(y ? [`${v.origin}${y}/.well-known/openid-configuration`] : [])]) if ((m = await jsonAl(a, ag)) && m.authorization_endpoint) break; if (!m?.authorization_endpoint || !m.token_endpoint) continue;
    /* Bilgi kendi adresinden gelmeli, izin sayfası ile izni alan adres aynı kuruluşun olmalı; yoksa kötü bir servis başka bir servise verilen izni kendine alır. */ if ((metin(m.issuer).replace(/\/$/, '') !== veren.replace(/\/$/, '')) || kurum(metin(m.authorization_endpoint)) !== kurum(metin(m.token_endpoint))) throw new ArsHata('ARS-806', 'Servisin giriş adresleri birbirini tutmuyor.');
    if (!liste(m.code_challenge_methods_supported).includes('S256')) throw new ArsHata('ARS-806', 'Servisin girişi yeterince güvenli değil.'); for (const a of [m.authorization_endpoint, m.token_endpoint]) await adresDenetle(metin(a), ag);
    const izin = /scope="([^"]*)"/i.exec(izinBasligi)?.[1]?.split(' ').filter(Boolean) ?? liste(k?.scopes_supported), destek = liste(m.scopes_supported); if (izin.length && destek.includes('offline_access') && !izin.includes('offline_access')) izin.push('offline_access');
    return { izin: metin(m.authorization_endpoint), jeton: metin(m.token_endpoint), iptal: metin(m.revocation_endpoint), kayit: metin(m.registration_endpoint), tanitim: m.client_id_metadata_document_supported === true, kaynak, kapsam: izin, veren: metin(m.issuer), verenli: m.authorization_response_iss_parameter_supported === true };
  }
  throw new ArsHata('ARS-806', 'Bu servis buradan giriş kabul etmiyor.');
}
/** Program servise kendini tanıtır. Kayıt kabul eden serviste o yol, etmeyende sitemizdeki tanıtım dosyası kullanılır. */
export async function istemciAl(g: GirisYeri, donus: string, ag: Ag = {}): Promise<NonNullable<ServisKaydi['istemci']>> {
  if (!g.kayit) { if (g.tanitim) return { id: TANITIM, gizli: '' }; throw new ArsHata('ARS-806', 'Bu servis yeni program kabul etmiyor.'); }
  const adresler = [...new Set([donus, ...DONUS_KAPILARI.map((k) => `http://127.0.0.1:${k}${DONUS_YOLU}`)])], y = await gonder(g.kayit, { metot: 'POST', basliklar: { 'Content-Type': 'application/json' }, govde: JSON.stringify({ client_name: 'Arsevan Studio', client_uri: 'https://arsevan.studio', redirect_uris: adresler, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', application_type: 'native', ...(g.kapsam.length ? { scope: g.kapsam.join(' ') } : {}) }) }, ag);
  const v = y.ok ? nesne(JSON.parse((await govdeAl(y)).toString('utf8'))) : (await y.body?.cancel(), {} as Record<string, unknown>); if (typeof v.client_id === 'string' && v.client_id) return { id: v.client_id, gizli: metin(v.client_secret) }; if (g.tanitim) return { id: TANITIM, gizli: '' }; throw new ArsHata('ARS-806', 'Servis bu programı kabul etmedi.');
}
