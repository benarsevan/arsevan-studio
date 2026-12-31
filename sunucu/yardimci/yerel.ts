/** Yardımcının programdaki elleri: tarifi okur, çizim ve kurgu dosyası yazar, komutları çalıştırır, resme bakar. Yalnız programın klasörünü görür; kişinin dosyasının üstüne yazmadan önce kopyasını alır. */
import { spawn } from 'node:child_process';
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative } from 'node:path';
import type { Oge } from '../baglanti/chatgpt.ts';
import { klasorde, KLASOR, kopyala } from '../klasor.ts';

const KOK = join(import.meta.dirname, '..', '..'), EN_COK_METIN = 60_000, EN_COK_YAZI = 600_000, EN_COK_RESIM = 12e6;
const OKUNAN = /^(?:AGENTS\.md|CIZIM\.md|(?:cizim|dosyalar|calisma)\/.+\.(?:md|mjs|json|txt|svg))$/i, YAZILAN = /^dosyalar\/.+\.(?:mjs|json|txt|svg)$/i, GORULEN = /^(?:dosyalar|calisma|cizim|karakterler)\/.+\.(png|jpe?g|webp)$/i;
/** Komutun kişiye söylenen adı. Burada olmayan komut çalışmaz. */
export const KOMUTLAR: Record<string, string> = { sirada: 'Sıradaki işe bakıyor', kontrol: 'Her şey hazır mı bakıyor', yeni: 'Yeni videonu açıyor', 'karakter-ciz': 'Karakterini çiziyor', ciz: 'Sahneni çiziyor', 'karakter-klasoru': 'Karakterinin resimlerini hazırlıyor', karakter: 'Karakterini kuruyor', senaryo: 'Metnini yerine koyuyor', ses: 'Sesini yerine koyuyor', ayikla: 'Takıldığın yerleri kesiyor', kurgu: 'Sahneleri sıraya koyuyor', kareler: 'Videondan karelere bakıyor', video: 'Videonu yapıyor', ac: 'Ekranı açıyor' };
export class YerelHata extends Error {}
const olmaz = (m: string): never => { throw new YerelHata(m); }, metin = (v: unknown, ad: string): string => (typeof v === 'string' ? v : olmaz(`"${ad}" metin olmalı.`));

/** Klasörün içindeki yol, "/" ile. Dışarı çıkan veya izin verilmeyen yol hata verir. */
export function icYol(v: unknown, izin: RegExp, kok = KLASOR): { ad: string; tam: string } {
  const y = metin(v, 'yol').replaceAll('\\', '/').replace(/^\.\//, ''), tam = klasorde(y, kok), ad = tam ? relative(kok, tam).replaceAll('\\', '/') : ''; if (!ad || ad.includes(':') || ad.split('/').some((x) => x.startsWith('.')) || !izin.test(ad)) olmaz(`Bu yol kullanılamaz: ${y.slice(0, 120)}`); return { ad, tam };
}
/** Komutun sözleri. Klasörün dışındaki bir dosya komutla içeri alınamaz. */
export function sozDenetle(l: unknown): string[] {
  const s = Array.isArray(l) ? l : olmaz('"sozler" liste olmalı.'); if (s.length > 40) olmaz('Çok fazla söz.');
  return s.map((x) => { const v = metin(x, 'sozler'); for (const p of [v, v.replace(/^--[^=]+=/, '')]) if (/^\s*(?:[\\/]|[a-z]:|~)/i.test(p) || /(^|[\\/=])\.\.([\\/]|$)/.test(p) || p.includes('\0')) olmaz(`Yalnız bu klasördeki dosyalar kullanılır: ${v.slice(0, 120)}`); return v; });
}
export interface YerelBaglam { kok?: string; port: number; sinyal: AbortSignal; /** şu an yapılan iş */ is: (soz: string) => void; /** bu sohbette yazılan dosyalar; onların kopyası alınmaz */ yazdiklari: Set<string>; calistir?: typeof komutCalistir }
/** Komutu ayrı süreçte çalıştırır. Kabuk kullanılmaz, sözler olduğu gibi gider. */
export function komutCalistir(komut: string, sozler: string[], b: Pick<YerelBaglam, 'port' | 'sinyal' | 'is'>): Promise<{ oldu: boolean; metin: string }> {
  return new Promise((r, olmadi) => {
    const s = spawn(process.execPath, [join(KOK, 'studio.mjs'), komut, ...sozler], { cwd: KLASOR, env: { ...process.env, ARSEVAN_PORT: String(b.port) }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, signal: b.sinyal }); let c = '';
    for (const a of [s.stdout, s.stderr]) a.setEncoding('utf8').on('data', (d: string) => { c = (c + d).slice(-200_000); const y = /^\.\.\. (.*yüzde \d+.*)$/m.exec(d)?.[1]; if (y) b.is(`${KOMUTLAR[komut]}: ${y.replace(/\.$/, '')}`); });
    s.on('error', olmadi); s.on('close', (k) => r({ oldu: k === 0, metin: c.trim() }));
  });
}
/** Türkçe metni parçalamadan kısaltır. */
export const kisalt = (m: string, n = EN_COK_METIN) => (m.length <= n ? m : `${m.slice(0, n * 0.7)}\n… (${m.length - n} harf atlandı) …\n${m.slice(-n * 0.3)}`);

const yazi = { type: 'string' }, arac = (name: string, description: string, properties: Record<string, unknown>) => ({ type: 'function', name, description, strict: true, parameters: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false } });
export const YEREL_ARACLAR: Oge = { type: 'namespace', name: 'studio', description: 'Arsevan Studio klasöründe çalışan araçlar. Yollar klasöre göredir: dosyalar/mekan.mjs', tools: [
  arac('komut', `Bir studio komutu çalıştırır ve çıktısını verir. AGENTS.md içindeki ".\\studio.cmd kurgu --dosya dosyalar/kurgu.json"${process.platform === 'win32' ? '' : ' ve komutların yazdığı "./studio.sh kurgu --dosya dosyalar/kurgu.json"'} burada komut="kurgu", sozler=["--dosya","dosyalar/kurgu.json"] olur. Tırnak yazma.`, { komut: { type: 'string', enum: Object.keys(KOMUTLAR) }, sozler: { type: 'array', items: yazi } }),
  arac('oku', 'Metin dosyasını okur: CIZIM.md, cizim/, dosyalar/, calisma/.', { yol: yazi }), arac('listele', 'Bir klasördeki dosyaları listeler: dosyalar, calisma, cizim, cizim/ornek.', { klasor: yazi }),
  arac('yaz', 'dosyalar/ içine .mjs, .json, .txt veya .svg dosyası yazar.', { yol: yazi, metin: yazi }), arac('degistir', 'dosyalar/ içindeki dosyada bir kez geçen metni yenisiyle değiştirir.', { yol: yazi, eski: yazi, yeni: yazi }), arac('kopyala', 'cizim/ornek/ veya dosyalar/ içindeki metin dosyasını dosyalar/ içine kopyalar.', { nereden: yazi, nereye: yazi }),
  arac('resme_bak', 'Resmi açar ve sana gösterir. "Aç ve bak" denen her resimde kullan.', { yol: yazi }), arac('resim_goster', 'Resmi sohbette kişiye gösterir.', { yol: yazi }),
  arac('sor', 'Kişiye düğmeli bir soru sorar ve cevabını bekler. Önce soruyu sohbete yaz, sonra bunu çağır. En çok 4 kısa seçenek ver. Kişi düğmeye basmadan kendi cevabını da yazabilir. Cevabı uzun olacak soruda bunu kullanma, soruyu yaz ve dur.', { secenekler: { type: 'array', items: yazi } }),
] };
const RESIM_TURU: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
/** Sohbette gösterilebilen resim. */
export const gorulenResim = (v: unknown, kok = KLASOR) => icYol(v, GORULEN, kok);

/** Bir aracı çalıştırır. Döner: yapay zekâya giden cevap. "sor" ve "resim_goster" burada değil, sohbettedir. */
export async function yerelCalistir(ad: string, g: Record<string, unknown>, b: YerelBaglam): Promise<string | Oge[]> {
  const kok = b.kok ?? KLASOR, varMi = async (y: { ad: string; tam: string }) => { const s = await stat(y.tam).catch(() => null); if (!s?.isFile()) olmaz(`Dosya yok: ${y.ad}`); return s!; };
  const koy = async (y: { ad: string; tam: string }, m: string) => { if (m.length > EN_COK_YAZI) olmaz('Dosya çok büyük.'); if (!b.yazdiklari.has(y.ad) && (await stat(y.tam).catch(() => null))) kopyala(y.tam, join(kok, 'dosyalar', 'eski')); await mkdir(dirname(y.tam), { recursive: true }); await writeFile(y.tam, m); b.yazdiklari.add(y.ad); };
  switch (ad) {
    case 'komut': { const k = metin(g.komut, 'komut'), s = sozDenetle(g.sozler); if (!Object.hasOwn(KOMUTLAR, k)) olmaz('Böyle bir komut yok.'); b.is(KOMUTLAR[k]!); const y = await (b.calistir ?? komutCalistir)(k, s, b); return kisalt(y.metin || (y.oldu ? 'Tamam.' : 'OLMADI')); }
    case 'oku': { b.is('Tarifine bakıyor'); const y = icYol(g.yol, OKUNAN, kok); await varMi(y); return kisalt(await readFile(y.tam, 'utf8')); }
    case 'listele': { b.is('Dosyalarına bakıyor'); const k = metin(g.klasor, 'klasor').replaceAll('\\', '/').replace(/^\.\/|\/+$/g, ''); if (!/^(?:dosyalar|calisma|cizim|karakterler)(?:\/|$)/.test(k)) olmaz('Bu klasöre bakılamaz.'); const tam = klasorde(k, kok); if (!tam) olmaz('Bu klasöre bakılamaz.'); const l = await readdir(tam, { withFileTypes: true }).catch(() => []); return l.length ? l.slice(0, 400).map((x) => `${k}/${x.name}${x.isDirectory() ? '/' : ''}`).join('\n') : 'Boş.'; }
    case 'yaz': { const y = icYol(g.yol, YAZILAN, kok); b.is(/\.mjs$|\.svg$/i.test(y.ad) ? 'Çizim yapıyor' : /\.json$/i.test(y.ad) ? 'Sahneleri tasarlıyor' : 'Metin yazıyor'); await koy(y, metin(g.metin, 'metin')); return `Yazıldı: ${y.ad}`; }
    case 'degistir': { b.is('Çizimi düzeltiyor'); const y = icYol(g.yol, YAZILAN, kok), eski = metin(g.eski, 'eski'); await varMi(y); const m = await readFile(y.tam, 'utf8'), n = eski ? m.split(eski).length - 1 : 0; if (n !== 1) olmaz(n ? `Bu metin ${n} yerde geçiyor, daha uzun yaz.` : 'Bu metin dosyada yok.'); await koy(y, m.replace(eski, () => metin(g.yeni, 'yeni'))); return `Değişti: ${y.ad}`; }
    case 'kopyala': { b.is('Çizime hazırlanıyor'); const a = icYol(g.nereden, /^(?:cizim\/ornek|dosyalar)\/.+\.(?:mjs|json|txt|svg)$/i, kok), y = icYol(g.nereye, YAZILAN, kok); await varMi(a); if (await stat(y.tam).catch(() => null)) olmaz(`${y.ad} zaten var, başka ad ver.`); await mkdir(dirname(y.tam), { recursive: true }); await copyFile(a.tam, y.tam); b.yazdiklari.add(y.ad); return `Kopyalandı: ${y.ad}`; }
    case 'resme_bak': { b.is('Çizime bakıyor'); const y = gorulenResim(g.yol, kok), s = await varMi(y); if (s.size > EN_COK_RESIM) olmaz('Resim çok büyük.'); return [{ type: 'input_text', text: y.ad }, { type: 'input_image', image_url: `data:${RESIM_TURU[extname(y.ad).slice(1).toLowerCase()]};base64,${(await readFile(y.tam)).toString('base64')}` }]; }
    default: return olmaz(`Böyle bir araç yok: ${basename(ad)}`);
  }
}
