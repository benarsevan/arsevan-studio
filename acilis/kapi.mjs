/** Programın kullanacağı kapıyı (port) bulur. İstenen kapı doluysa sonraki dokuzuna bakar, onlar da doluysa Windows'un verdiği boş kapıyı alır. */
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { KOK } from './ekran.mjs';

/** Klasörün kısa kimliği. Yolun kendisi programın dışına verilmez. */
export const kimlik = (yol) => { let y = resolve(yol); try { y = realpathSync.native(y); } catch { /* klasör daha açılmamış */ } return createHash('sha256').update(y.toLowerCase()).digest('hex').slice(0, 16); };
/** Taslakların ve videoların durduğu klasör. Programın bütün kopyaları aynı yeri kullanır. macOS'ta Library/Application Support, Linux'ta XDG_DATA_HOME, o yoksa veya tam yol değilse .local/share altındadır. */
export const veriYolu = ({ platform = process.platform, env = process.env, ev = homedir } = {}) => env.ARSEVAN_VERI || join(platform === 'win32' ? env.LOCALAPPDATA || KOK : platform === 'darwin' ? join(ev(), 'Library', 'Application Support') : isAbsolute(env.XDG_DATA_HOME ?? '') ? env.XDG_DATA_HOME : join(ev(), '.local', 'share'), 'ArsevanStudio');
const BORU = `\\\\.\\pipe\\arsevan-studio-${kimlik(KOK)}`, adaylar = (ilk) => Array.from({ length: 10 }, (_, i) => ilk + i), adres = (p) => `http://127.0.0.1:${p}/`;
/** Kapıyı bir an açıp kapatır. Döner: açılan kapının numarası, açılamadıysa 0. */
const dene = (p) => new Promise((r) => { const s = createServer(); s.on('error', () => r(0)); s.listen(p, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const durumu = async (p) => { try { const d = await (await fetch(`${adres(p)}api/durum`, { signal: AbortSignal.timeout(1500) })).json(); return d?.uygulama === 'arsevan-studio' ? d : null; } catch { return null; } };

/** Açık olan Arsevan Studio; yoksa null. ayni: bu klasördeki kopya. pencere: siyah penceresi var; ajanın açtığı kopyanın yoktur.
 * Kimlik vermeyen eski sürüm başka klasör sayılır. Kayıtları başka yerde duran kopya bu programı etkilemez, sayılmaz. */
export async function acikOlan(ilk, { klasor = KOK, veri = veriYolu() } = {}) {
  const l = (await Promise.all(adaylar(ilk).map(async (p) => { const d = (await dene(p)) ? null : await durumu(p); return d && { adres: adres(p), ayni: d.klasor === kimlik(klasor), pencere: d.pencere !== false, kayit: d.kayit }; }))).filter(Boolean);
  const y = l.find((x) => x.ayni) ?? l.find((x) => !x.kayit || x.kayit === kimlik(veri)); return y ? { adres: y.adres, ayni: y.ayni, pencere: y.pencere } : null;
}
export async function bosKapi(ilk) { for (const p of adaylar(ilk)) if (await dene(p)) return p; return dene(0); }
/** Bu süreç kilidi aldıysa onun borusu. */
let kilit = null;
/** Bu klasördeki programı tek pencere açar. Kilit bir adlandırılmış borudur: süreç kapanınca Windows onu kendisi bırakır, açılan tarayıcı da devralamaz.
 * Döner: kilit alındıysa null, alınamadıysa açık olan programın adresi (henüz açılıyorsa boş söz). Boru, bağlanana adresi() sonucunu yazar. */
export const kilitle = (adresi, ad = BORU) => new Promise((r) => {
  if (process.platform !== 'win32') { r(null); return; }
  const s = createServer((c) => { c.on('error', () => {}); c.end(adresi()); }); s.on('error', () => { void kilitSor(ad).then((d) => r(d === undefined ? '' : d)); }); s.listen(ad, () => { s.unref(); kilit = s; r(null); });
});
/** Kilidi bırakır. Güncellenen program yerini yeni sürüme verirken çağırır. */
export const kilitBirak = () => new Promise((r) => { if (kilit) kilit.close(() => r()); else r(); });
/** Kilidi almadan sorar. Döner: bu klasördeki programın adresi, daha hazırlanıyorsa boş söz, program yoksa null, sorulamadıysa undefined. */
export const kilitSor = (ad = BORU) => new Promise((r) => {
  if (process.platform !== 'win32') { r(null); return; } let y = '', son = ''; const c = connect(ad); c.setTimeout(1500, () => c.destroy());
  c.on('data', (b) => { y += b; }); c.on('error', (h) => { son = h.code === 'ENOENT' ? 'yok' : 'hata'; }); c.on('close', () => r(son === 'yok' ? null : son ? undefined : y));
});
/** Program bu klasörde hazırlanıyorsa bitmesini bekler. Döner: açılan programın adresi, süre dolduysa boş söz; hazırlanan yoksa kilitSor sonucu. */
export async function hazirOlsun({ sor = kilitSor, yaz, bekle, sinir = 540 }) {
  for (let i = 0; i < sinir; i++) { const d = await sor(); if (d !== '') return d; if (i % 30 === 0) yaz(i ? '... Program hâlâ hazırlanıyor.' : 'Program hazırlanıyor, dosyaları iniyor. Bitmesini bekliyorum, komut sonra kendiliğinden çalışacak.'); await bekle(1000); } return '';
}
