/** Paketteki programın çalışırken istediği ama pakette olmayan dosyalar. Komutlar, açılış ve sunucu buradan geçer; eksik varsa ZIP üretilmez. */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

export const GIRISLER = ['baslat.mjs', 'studio.mjs', 'sunucu/ana.ts'];
/** Dosyanın çalışırken yüklediği göreli dosyalar. Yalnız tip alan import derlemede silinir, sayılmaz. */
export const istekler = (yol) => [...readFileSync(yol, 'utf8').matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+'(\.[^']+)'|(?:^|\n)\s*import\s+'(\.[^']+)'|import\(\s*'(\.[^']+)'\s*\)/g)].map((m) => join(dirname(yol), m[1] ?? m[2] ?? m[3]));
/** Girişlerden başlayıp istenen bütün dosyalar. Olmayan dosya `eksik` içindedir. */
export function izle(kok, girisler = GIRISLER) {
  const var_ = new Set(), eksik = []; const bak = (yol, isteyen) => { if (var_.has(yol)) return; if (!existsSync(yol)) { eksik.push(`${relative(kok, yol)}${isteyen ? ` (${relative(kok, isteyen)} istiyor)` : ''}`); return; } var_.add(yol); for (const y of istekler(yol)) bak(y, yol); };
  for (const g of girisler) bak(join(kok, g)); return { dosyalar: [...var_], eksik };
}
/** Pakete girmemesi gereken iç adlar, her satırda bir tane. Dosya depoya girmez; yoksa null döner. */
export const IC_ADLAR = join('araclar', 'ic-adlar.txt'), icAdlar = (kok) => (existsSync(join(kok, IC_ADLAR)) ? readFileSync(join(kok, IC_ADLAR), 'utf8').split(/\r?\n/).map((x) => x.trim().toLowerCase()).filter(Boolean) : null);
/** Dosyanın içinde kişinin yolu, kullanıcı adı veya dağıtılmaması gereken bir iç ad varsa ne olduğunu söyler. `kisisel`: küçük harfle aranacak sözler. */
export function icSorunu(ic, kisisel = [], adlar = []) {
  const m = ic.toString('utf8').toLowerCase(); if (kisisel.some((k) => m.includes(k.toLowerCase())) || /[a-z]:[\\/]+(users|arsevan)[\\/]/.test(m)) return 'kişisel yol';
  const ad = adlar.find((x) => m.includes(x)); return ad ? `iç ad (${ad})` : '';
}
/** Belgelerdeki göreli bağlantılardan klasörde karşılığı olmayanlar. */
export const kirikBaglar = (kok, belgeler) => belgeler.flatMap((b) => [...readFileSync(join(kok, b), 'utf8').matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((y) => !/^([a-z]+:|#)/i.test(y) && !existsSync(join(kok, dirname(b), decodeURI(y.split('#')[0])))).map((y) => `${b.replaceAll('\\', '/')} → ${y}`));
const liste = (k) => (existsSync(k) ? readdirSync(k, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => relative(k, join(d.parentPath, d.name)).replaceAll('\\', '/')) : []);
/** Paketin dosya listesi ve özetleri. Güncelleme inen paketi bununla denetler, eski sürümden kalan dosyayı ve kişinin değiştirdiğini bununla bulur. Node.js ayrı klasördedir, listeye girmez. */
export function icerikYaz(paket, surum, node) {
  const yol = join(paket, 'program', 'icerik.json'), dosyalar = Object.fromEntries(liste(paket).filter((y) => y !== 'program/icerik.json' && !y.startsWith('program/parcalar/')).sort().map((y) => [y, createHash('sha256').update(readFileSync(join(paket, y))).digest('hex')])); writeFileSync(yol, `${JSON.stringify({ surum, node, dosyalar }, null, 1)}\n`);
}
/** İki klasörün farkı: kaynakta olup kopyada olmayan, kopyada fazla olan veya içi farklı dosyalar. */
export function klasorFarki(kaynak, kopya) {
  const a = liste(kaynak), b = liste(kopya);
  return [...a.filter((x) => !b.includes(x)).map((x) => `eksik: ${x}`), ...b.filter((x) => !a.includes(x)).map((x) => `fazla: ${x}`), ...a.filter((x) => b.includes(x) && !readFileSync(join(kaynak, x)).equals(readFileSync(join(kopya, x)))).map((x) => `farklı: ${x}`)];
}
