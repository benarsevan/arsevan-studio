/** Arsevan Studio'yu açar: boş kapıyı bulur, eksik parçaları indirir, gerekirse sayfayı derler, sunucuyu başlatır, sayfayı açar. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cik, dur, ekran, gunluk, KOK, RAPOR_SOZU, YENIDEN_AC } from './acilis/ekran.mjs';
import { acikOlan, bosKapi, kilitBirak, kilitle } from './acilis/kapi.mjs';
import { RAPOR, raporYaz } from './acilis/rapor.mjs';
import { acilisSozleri } from './acilis/sozler.mjs';
import { sayfaAc } from './acilis/tarayici.mjs';

const SOZ = acilisSozleri(), BEKLENMEDIK = ['Arsevan Studio kendiliğinden kapandı. Yaptıkların silinmedi.', SOZ.yenidenAc];
for (const olay of ['uncaughtException', 'unhandledRejection']) process.on(olay, (h) => { gunluk(h?.stack ?? h); void dur(...BEKLENMEDIK); });

/** ARSEVAN_SISTEM=1 geliştirici içindir: bilgisayarda kurulu Node.js ve FFmpeg kullanılır. */
const windows = process.platform === 'win32', sistem = process.env.ARSEVAN_SISTEM === '1' || !windows, istenen = Number(process.env.ARSEVAN_PORT) || 5280;
const [ana, ara] = process.versions.node.split('.').map(Number); if (ana < 22 || (ana === 22 && ara < 18)) await dur(`Bilgisayardaki Node.js eski (${process.versions.node}). Gereken 22.18 veya yenisi.`);

/** Açık sekme varsa yenisi açılmaz. Döner: sekme zaten açık mıydı. Yanıt gelmezse sekme açılır; kişi boş ekranda kalmasın. */
const sekmeAc = async (yer) => { const acik = await fetch(`${yer}api/canli/acik`, { signal: AbortSignal.timeout(20_000) }).then((y) => y.json()).then((y) => y.acik === true, () => false); if (!acik) sayfaAc(yer); return acik; };
const SEKME_YOK = (yer) => `Sayfayı bulamazsan tarayıcının adres satırına şunu yaz: ${yer}`;

/** Dosyayı bu pencerede çalıştırır, bitince çıkış kodunu döner. */
const calistir = (node, dosya) => new Promise((r) => { const s = spawn(node, [dosya], { cwd: KOK, stdio: 'inherit' }); s.on('error', (h) => { gunluk(h.message); r(1); }); s.on('close', (k) => r(k ?? 0)); });
/** Hazır paketin istediği Node.js. Kaynak kodda dosya listesi yoktur, çalışan Node.js döner. */
const paketNode = () => { try { const y = join(KOK, 'parcalar', `node-${JSON.parse(readFileSync(join(KOK, 'icerik.json'), 'utf8')).node}`, 'node.exe'); return existsSync(y) ? y : process.execPath; } catch { return process.execPath; } };
// Yarım kalan güncellemeyi eski açılış dosyası bitirdiyse yeni program eski Node.js ile açılmıştır
if (!sistem && basename(dirname(process.execPath)) !== basename(dirname(paketNode()))) process.exit(await calistir(paketNode(), join(KOK, 'baslat.mjs')));

let adres = ''; const oncekiAdres = await kilitle(() => adres), bulunan = oncekiAdres ? null : await acikOlan(istenen), acik = oncekiAdres || (bulunan?.ayni ? bulunan.adres : '');
/** Başka klasördeki kopya aynı kayıtları kullanır; ikisi birden açılırsa birinin yaptığını öbürü ezer. */
const baskasi = async (x) => { gunluk(`Başka klasördeki kopya açık: ${x.adres}`); await (x.pencere ? cik("Arsevan Studio'nun başka klasördeki bir kopyası açık.", SOZ.baskaKopya) : cik("Yapay zekâ, Arsevan Studio'nun başka klasördeki bir kopyasını kullanıyor.", 'İşi bitince o kopya kendiliğinden kapanır.', SOZ.baskaKopyaBekle)); };
/** Klasöre yeni sürüm konmuş ama eskisi açık kalmış: eski program yeni dosyalarla karışık çalışır. */
if (acik) {
  const d = await fetch(`${acik}api/durum`, { signal: AbortSignal.timeout(3000) }).then((y) => y.json()).catch(() => null); let buradaki = ''; try { buradaki = createHash('sha256').update(readFileSync(join(KOK, 'dist', 'index.html'))).digest('hex').slice(0, 16); } catch { /* sayfa derlenmemiş; karşılaştırılmaz */ }
  if (d && buradaki && d.surum !== buradaki) { gunluk('Eski sürüm açık'); await (d.pencere === false ? cik("Arsevan Studio'nun yeni sürümü geldi ama eskisi hâlâ açık.", 'Tarayıcındaki Arsevan Studio sayfalarını kapat.', SOZ.eskiBekle) : cik("Arsevan Studio'nun yeni sürümü geldi ama eskisi hâlâ açık.", ...SOZ.eskiyiKapat)); }
}
const baglan = async (yer) => { const vardi = await sekmeAc(yer); await cik(vardi ? 'Arsevan Studio zaten açık. Tarayıcındaki Arsevan Studio sekmesine geç.' : 'Arsevan Studio zaten açıktı, sayfasını tarayıcında yeniden açtım.', SEKME_YOK(yer), SOZ.kapatabilirsin); };
if (acik) await baglan(acik);
if (oncekiAdres !== null) await cik(SOZ.hazirlaniyor, 'Bu pencereyi kapat, öbürünün bitmesini bekle.');
if (bulunan) await baskasi(bulunan);

/** Yarım kalan güncellemeyi Arsevan-Studio.cmd bitirir. Bitiremediyse dosyalar karışık olabilir, program açılmaz. */
const KUR = join(KOK, 'parcalar', 'guncelleme', 'kur.mjs'), yarimSoyle = () => dur('Güncelleme yarım kaldı. Yaptıkların silinmedi.', 'Önce bilgisayarı yeniden başlat.', SOZ.yenidenAc);
if (existsSync(KUR)) await yarimSoyle();

ekran('Açılıyor. Birazdan tarayıcında bir sayfa gelecek.');
const ortam = { ...process.env };
if (!sistem) { const { ffmpegHazirla, FFMPEG_YOLU } = await import('./acilis/indir.mjs'); await ffmpegHazirla(); ortam.FFMPEG = FFMPEG_YOLU; }
const { sayfaHazirla } = await import('./acilis/derle.mjs'); await sayfaHazirla(sistem);
if (!sistem) { const { eskileriSil, indirileniSil } = await import('./acilis/indir.mjs'); indirileniSil(); eskileriSil(); }

const sonra = await acikOlan(istenen); if (sonra) await (sonra.ayni ? baglan(sonra.adres) : baskasi(sonra));   // indirme sürerken başka kopya açılmış olabilir
const kapi = await bosKapi(istenen), yeni = `http://127.0.0.1:${kapi}/`; gunluk(`Açılıyor: Node.js ${process.versions.node}, kapı ${kapi}`);
const sunucu = spawn(process.execPath, ['--import', pathToFileURL(join(KOK, 'acilis', 'izle.mjs')).href, join(KOK, 'sunucu', 'ana.ts')], { cwd: KOK, env: { ...ortam, ARSEVAN_PORT: String(kapi) }, stdio: ['ignore', 'pipe', 'pipe'] }); let acildi = false;
/** Sorun raporu yalnız sorun çıkınca yazılır; pencere de ondan ancak o zaman söz eder. */
let soylendi = false; const raporSoyle = () => { if (soylendi || !existsSync(RAPOR)) return []; soylendi = true; return ['', RAPOR_SOZU]; };
sunucu.stderr.on('data', (b) => { gunluk(b); raporYaz('Program açık.'); if (acildi) for (const x of raporSoyle()) console.log(x && `  ${x}`); });
sunucu.stdout.on('data', (b) => {
  gunluk(b); if (acildi || !b.includes('hazır')) return; acildi = true; adres = yeni;
  void sekmeAc(adres).then(() => ekran('Program açıldı, sayfası tarayıcında.', '', 'Videoyu yapay zekâya yaptıracaksan OKU.txt dosyasındaki mesajı ona gönder.', 'Mesajı gönderdiysen ona "açtım" yaz.', 'Kendin yapacaksan tarayıcıda açılan sayfadan devam et.', '', SOZ.acikBirak, '', SEKME_YOK(adres), ...raporSoyle()));
});
sunucu.on('error', (h) => { gunluk(h.message); void dur(...BEKLENMEDIK); });
/** Kişi sayfada "güncelle"ye bastı: dosyaları kur.mjs değiştirir, yeni sürüm aynı pencerede açılır. Bu süreç onun kapanmasını bekler. */
async function guncelle() {
  gunluk('Güncelleme kuruluyor'); ekran(); if (await calistir(process.execPath, KUR)) await yarimSoyle(); await kilitBirak();
  process.exit(await calistir(paketNode(), join(KOK, 'baslat.mjs')));
}
// 0xC000013A: kişi siyah pencereyi kapattı.
let kapaniyor = false; sunucu.on('exit', (kod) => { if (kapaniyor || kod === 0xC000013A) process.exit(0); if (kod === YENIDEN_AC) { void guncelle(); return; } gunluk(`Sunucu kapandı: ${kod}`); void dur(...BEKLENMEDIK); });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kapaniyor = true; sunucu.kill(); });
