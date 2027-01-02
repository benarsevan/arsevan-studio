/** İnen yeni sürümü yerine koyar. Program kapalıyken çalışır: güncelleme istenince baslat.mjs, yarım kalan güncellemede Arsevan-Studio.cmd açar.
 * Yeni sürümün ZIP'inden "parcalar/guncelleme" klasörüne kopyalanır ve programın başka dosyasını kullanmaz, çünkü o dosyalar burada değişir.
 * Önce eski dosyaların yedeğini alır. Yarıda kesilirse bir sonraki açılışta sürer. Bir dosya değişmezse hepsi eski hâline döner. */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';

const ICERIK = 'program/icerik.json', CMD = 'Arsevan-Studio.cmd', KILITLI = ['EPERM', 'EBUSY', 'EACCES'];
const ozet = (yol) => createHash('sha256').update(readFileSync(yol)).digest('hex'), uyu = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

/** is: "parcalar/guncelleme" klasörü. İçinde paket (yeni sürüm), yeni.json ve eski.json (iki sürümün dosya listesi) durur. Döner: yeni sürüm kurulduysa true, eskisine dönüldüyse false. */
export function kur(is, { tasi = renameSync, bekle = uyu, gunluk = () => undefined } = {}) {
  const klasor = join(is, '..', '..', '..'), paket = join(is, 'paket'), yedek = join(is, 'yedek'), var_ = (ad) => existsSync(join(is, ad)), oku = (ad) => JSON.parse(readFileSync(join(is, ad), 'utf8'));
  /** Virüs tarayıcısı yeni dosyayı çoğu kez çok kısa tutar; önce sık, sonra seyrek, yarım dakika yeniden denenir. */
  const dene = (yap) => { for (let kez = 0; ; kez++) try { return yap(); } catch (h) { if (kez >= 120 || !KILITLI.includes(h.code)) throw h; bekle(Math.min(250, 10 * 2 ** kez)); } };
  /** Elektrik kesilse de yarım yazılmış işaret dosyası olmaz. */
  const isaretle = (ad, ic) => { writeFileSync(join(is, `${ad}.yarim`), ic, { flush: true }); dene(() => renameSync(join(is, `${ad}.yarim`), join(is, ad))); };
  const koy = (kaynak, hedef) => { mkdirSync(dirname(hedef), { recursive: true }); dene(() => tasi(kaynak, hedef)); }, ayni = (a, b) => { try { return ozet(a) === ozet(b); } catch { return false; } };
  /** Windows büyük ve küçük harfi ayırmaz: yalnız harfi değişen ad aynı dosyadır. */
  const kucuk = (y) => y.toLowerCase(), icinde = (l) => { const s = new Set(l.map(kucuk)); return (y) => s.has(kucuk(y)); };
  const bitir = (oldu) => { dene(() => rmSync(join(is, 'kur.mjs'), { force: true })); try { rmSync(is, { recursive: true, force: true }); } catch { /* kalanı sonraki açılış siler */ } return oldu; };

  if (!var_('yedek.json')) try {
    const { dosyalar: eski } = oku('eski.json'), { dosyalar: yeni } = oku('yeni.json'), ilk = new Map(Object.entries(eski).map(([y, o]) => [kucuk(y), o])), adlar = new Map([...Object.keys(yeni), ICERIK, ...Object.keys(eski)].map((y) => [kucuk(y), y]));
    dene(() => rmSync(yedek, { recursive: true, force: true })); const hepsi = [...adlar.values()].filter((y) => existsSync(join(klasor, y)));
    for (const y of hepsi) { mkdirSync(dirname(join(yedek, y)), { recursive: true }); dene(() => writeFileSync(join(yedek, y), readFileSync(join(klasor, y)), { flush: true })); }
    isaretle('yedek.json', JSON.stringify({ hepsi, degisen: hepsi.filter((y) => y !== ICERIK && dene(() => ozet(join(yedek, y))) !== ilk.get(kucuk(y))) }));
  } catch (h) { gunluk(`Güncelleme başlamadan durdu: ${h.message}`); return bitir(false); }   // programın hiçbir dosyası değişmedi
  const { surum } = oku('eski.json'), { node, dosyalar: yeni } = oku('yeni.json'), sira = [...Object.keys(yeni).filter((y) => y !== CMD), ICERIK, CMD], yenide = icinde(sira);
  const { hepsi, degisen } = oku('yedek.json'), vardi = icinde(hepsi), degisti = icinde(degisen), /** kişinin değiştirdiği sahne onun videosunda kullanılır, yerinde kalır */ kalir = (y) => y.startsWith('sahneler/') && degisti(y);
  /** Öbür sürümün dosyası kalsa da program açılır. */
  const sil = (y) => { try { dene(() => rmSync(join(klasor, y), { force: true })); } catch (h) { gunluk(`Dosya silinemedi: ${h.message}`); } };
  if (!var_('geri') && !var_('tamam')) try {
    const parcalar = join(paket, 'program', 'parcalar'); if (existsSync(parcalar)) for (const ad of readdirSync(parcalar)) if (!existsSync(join(klasor, 'program', 'parcalar', ad))) koy(join(parcalar, ad), join(klasor, 'program', 'parcalar', ad));
    for (const y of sira) if (!kalir(y) && existsSync(join(paket, y))) koy(join(paket, y), join(klasor, y));
    // Yedek silinmeden önce her dosya yerinde ve sağlam mı
    const bozuk = Object.keys(yeni).find((y) => !kalir(y) && dene(() => ozet(join(klasor, y))) !== yeni[y]); if (bozuk) throw new Error(`${bozuk} bozuk`); if (!ayni(join(klasor, ICERIK), join(is, 'yeni.json'))) throw new Error(`${ICERIK} bozuk`); if (!existsSync(join(klasor, 'program', 'parcalar', `node-${node}`, 'node.exe'))) throw new Error('Node.js yok'); isaretle('tamam', '');
  } catch (h) { gunluk(`Güncelleme kurulamadı: ${h.message}`); isaretle('geri', ''); }
  if (var_('tamam')) {
    for (const y of hepsi) if (!yenide(y) && !kalir(y)) sil(y);
    /** Aynı sürümden daha önce saklanan dosyanın üzerine yazılmaz. */
    const sakla = (y) => { for (let n = 1; ; n++) { const hedef = join(klasor, 'onceki-surum', n > 1 ? `${surum}-${n}` : surum, y); if (!existsSync(hedef) || ayni(hedef, join(yedek, y))) return koy(join(yedek, y), hedef); } };
    for (const y of degisen) if (!kalir(y) && existsSync(join(yedek, y))) sakla(y); return bitir(true);
  }
  // Değişemeyen dosya hâlâ eskisidir. Ona dokunulmaz, yoksa onu tutan program geri dönüşü de durdurur
  for (const y of hepsi) if (existsSync(join(yedek, y)) && !ayni(join(yedek, y), join(klasor, y))) koy(join(yedek, y), join(klasor, y));
  for (const y of sira) if (!vardi(y)) sil(y); return bitir(false);
}

if (import.meta.main) {
  const is = import.meta.dirname, gunluk = (x) => { try { appendFileSync(join(is, '..', 'gunluk.log'), `[${new Date().toLocaleString('tr-TR')}] ${x}\n`); } catch { /* günlük yazılamıyorsa da kurulur */ } };
  console.log('\n  Yeni sürüm kuruluyor. Bu pencereyi kapatma.');
  // Kişi beklerken bir daha çift tıklarsa aynı dosyaları iki program birden değiştirmesin: ikincisi birincinin bitmesini bekler
  const ad = `\\\\.\\pipe\\arsevan-kur-${createHash('sha256').update(is.toLowerCase()).digest('hex').slice(0, 16)}`, kilitle = () => new Promise((r) => { const k = createServer(); k.on('error', () => r(false)); k.listen(ad, () => r(true)); });
  while (!(await kilitle())) await new Promise((r) => setTimeout(r, 250)); if (!existsSync(join(is, 'kur.mjs'))) process.exit(0);
  try { const oldu = kur(is, { gunluk }); gunluk(oldu ? 'Güncelleme kuruldu' : 'Eski sürüme dönüldü'); if (!oldu) console.log('  Yeni sürüm kurulamadı, eski sürüm açılıyor.'); process.exit(0); } catch (h) { gunluk(`Güncelleme yarım kaldı: ${h.stack}`); process.exit(1); }
}
