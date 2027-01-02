/** İnen yeni sürümü yerine koyar. Program kapalıyken çalışır: güncelleme istenince baslat.mjs, yarım kalan güncellemede Arsevan-Studio.cmd açar.
 * Yeni sürümün ZIP'inden "parcalar/guncelleme" klasörüne kopyalanır ve programın başka dosyasını kullanmaz, çünkü o dosyalar burada değişir.
 * Önce eski dosyaların yedeğini alır. Yarıda kesilirse bir sonraki açılışta sürer. Bir dosya değişmezse hepsi eski hâline döner. */
import { createHash } from 'node:crypto';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';

const ICERIK = 'program/icerik.json', CMD = 'Arsevan-Studio.cmd', KILITLI = ['EPERM', 'EBUSY', 'EACCES'];
const ozet = (yol) => createHash('sha256').update(readFileSync(yol)).digest('hex'), uyu = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

/** is: "parcalar/guncelleme" klasörü. İçinde paket (yeni sürüm), yeni.json ve eski.json (iki sürümün dosya listesi) durur. Döner: yeni sürüm kurulduysa true, eskisine dönüldüyse false. */
export function kur(is, { tasi = renameSync, bekle = uyu, gunluk = () => undefined } = {}) {
  const klasor = join(is, '..', '..', '..'), paket = join(is, 'paket'), yedek = join(is, 'yedek'), var_ = (ad) => existsSync(join(is, ad)), oku = (ad) => JSON.parse(readFileSync(join(is, ad), 'utf8'));
  /** Yarım yazılmış işaret dosyası olmaz. */
  const isaretle = (ad, ic) => { writeFileSync(join(is, `${ad}.yarim`), ic); renameSync(join(is, `${ad}.yarim`), join(is, ad)); };
  /** Virüs tarayıcısı dosyayı kısa süre tutabilir; beş saniye yeniden denenir. */
  const dene = (yap) => { for (let kez = 0; ; kez++) try { return yap(); } catch (h) { if (kez >= 20 || !KILITLI.includes(h.code)) throw h; bekle(250); } };
  const koy = (kaynak, hedef) => { mkdirSync(dirname(hedef), { recursive: true }); dene(() => tasi(kaynak, hedef)); };
  const { surum, dosyalar: eski } = oku('eski.json'), { dosyalar: yeni } = oku('yeni.json'), sira = [...Object.keys(yeni).filter((y) => y !== CMD), ICERIK, CMD];

  if (!var_('yedek.json')) {
    rmSync(yedek, { recursive: true, force: true }); const hepsi = [...new Set([...Object.keys(eski), ...sira])].filter((y) => existsSync(join(klasor, y)));
    for (const y of hepsi) { mkdirSync(dirname(join(yedek, y)), { recursive: true }); copyFileSync(join(klasor, y), join(yedek, y)); }
    isaretle('yedek.json', JSON.stringify({ hepsi, degisen: hepsi.filter((y) => !y.startsWith('program/') && ozet(join(yedek, y)) !== eski[y]) }));
  }
  const { hepsi, degisen } = oku('yedek.json'), /** kişinin değiştirdiği sahne onun videosunda kullanılır, yerinde kalır */ kalir = (y) => y.startsWith('sahneler/') && degisen.includes(y);
  if (!var_('geri')) try {
    const parcalar = join(paket, 'program', 'parcalar'); for (const ad of readdirSync(parcalar)) if (!existsSync(join(klasor, 'program', 'parcalar', ad))) koy(join(parcalar, ad), join(klasor, 'program', 'parcalar', ad));
    for (const y of sira) if (!kalir(y) && existsSync(join(paket, y))) koy(join(paket, y), join(klasor, y));
    for (const y of hepsi) if (!sira.includes(y) && !kalir(y)) dene(() => rmSync(join(klasor, y), { force: true }));
  } catch (h) { gunluk(`Güncelleme kurulamadı: ${h.message}`); isaretle('geri', ''); }
  const oldu = !var_('geri');
  if (oldu) { for (const y of degisen) if (!kalir(y) && existsSync(join(yedek, y))) koy(join(yedek, y), join(klasor, 'onceki-surum', surum, y)); } else {
    for (const y of hepsi) if (existsSync(join(yedek, y))) koy(join(yedek, y), join(klasor, y));
    for (const y of sira) if (!hepsi.includes(y)) dene(() => rmSync(join(klasor, y), { force: true }));
  }
  rmSync(join(is, 'kur.mjs'), { force: true }); try { rmSync(is, { recursive: true, force: true }); } catch { /* kalanı sonraki açılış siler */ } return oldu;
}

if (import.meta.main) {
  const is = import.meta.dirname, gunluk = (x) => { try { appendFileSync(join(is, '..', 'gunluk.log'), `[${new Date().toLocaleString('tr-TR')}] ${x}\n`); } catch { /* günlük yazılamıyorsa da kurulur */ } };
  // Kişi beklerken bir daha çift tıklarsa aynı dosyaları iki program birden değiştirmesin
  const kilit = createServer(); await new Promise((r) => { kilit.on('error', () => process.exit(0)); kilit.listen(`\\\\.\\pipe\\arsevan-kur-${createHash('sha256').update(is.toLowerCase()).digest('hex').slice(0, 16)}`, r); });
  console.log('\n  Yeni sürüm kuruluyor. Bu pencereyi kapatma.');
  try { const oldu = kur(is, { gunluk }); gunluk(oldu ? 'Güncelleme kuruldu' : 'Eski sürüme dönüldü'); if (!oldu) console.log('  Yeni sürüm kurulamadı, eski sürüm açılıyor.'); process.exit(0); } catch (h) { gunluk(`Güncelleme yarım kaldı: ${h.stack}`); process.exit(1); }
}
