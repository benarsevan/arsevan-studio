/** Üretilen ZIP'i hiç kurulmamış bir bilgisayardaki gibi dener ve tek satır yazar: GEÇTİ veya KALDI ve nedeni.
 *  npm run paket-dene            FFmpeg önceki indirmeden (cikti/onbellek) alınır, internet kapalı sayılır
 *  npm run paket-dene -- --tam   FFmpeg gerçekten iner
 *  npm run paket-dene -- --guncelle  program önce kendini sahte bir yeni sürüme günceller, video o sürümle yapılır
 *  Program açılır, sahte mikrofonla kayıt yapılır, video indirilir ve ffprobe ile denetlenir. Ayrıntı cikti/paket-denemesi.log, video cikti/paket-denemesi.mp4 dosyasındadır. */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as httpAc } from 'node:http';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { FFMPEG, NODE } from '../acilis/indir.mjs';
import { icerikYaz, klasorFarki } from './paketIci.mjs';

const kok = join(import.meta.dirname, '..'), cikti = join(kok, 'cikti'), zip = join(cikti, 'Arsevan-Studio.zip'), onbellek = join(cikti, 'onbellek'), tam = process.argv.includes('--tam'), guncelle = process.argv.includes('--guncelle'), S = process.env.SystemRoot ?? 'C:\\Windows', SYS = join(S, 'System32');
const klasor = join(cikti, `Paket denemesi ğüşİ ${Date.now()}`), program = join(klasor, 'program'), profil = join(klasor, 'profil'), video = join(cikti, 'paket-denemesi.mp4'), bas = performance.now(), kayit = [];
const not = (s) => kayit.push(`[${((performance.now() - bas) / 1000).toFixed(1)}] ${s}`), sn = (t) => ((performance.now() - t) / 1000).toFixed(1).replace('.', ',');
class Kaldi extends Error {} const ol = (neden) => { throw new Kaldi(neden); };
/** Koşul doğru bir değer verene kadar bakar. Süre dolarsa deneme bu nedenle kalır. */
async function bekle(kosul, saniye, neden) { const son = performance.now() + saniye * 1000; for (;;) { const d = await kosul(); if (d) return d; if (performance.now() > son) ol(typeof neden === 'function' ? neden() : neden); await new Promise((r) => { setTimeout(r, 50); }); } }
const bosMu = (p) => new Promise((r) => { const s = createServer(); s.on('error', () => r(0)); s.listen(p, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
/** Program açılırken yan yana on kapıda açık bir Arsevan Studio arar. Deneme başkasının programında yapılmasın diye onu da boş bir yer seçilir. */
async function kapiSec() { const onuBos = async (p) => { for (let i = 0; i < 10; i++) if (!(await bosMu(p + i))) return false; return true; }, istenen = Number(process.env.ARSEVAN_PORT); if (istenen) return (await onuBos(istenen)) ? istenen : ol(`${istenen} ile ${istenen + 9} arasında dolu kapı var.`); for (let i = 0; i < 50; i++) { const p = await bosMu(0); if (p < 65_000 && (await onuBos(p))) return p; } return ol('Yan yana on boş kapı bulunamadı.'); }

/** Kişinin güncellemeden etkilenmemesi gereken dosyaları. Sahne dosyasını programla gelenin üstüne yazmıştır. */
const KISININ = { 'dosyalar/kaydım.txt': 'kayıt', 'karakterler/ayşe/yuruyor.txt': 'resim', 'videolar/ilk.txt': 'video', 'sahneler/benim.js': '// benim sahnem', 'sahneler/fis.js': '// değiştirdiğim fiş' }, SAHTE = '99.0.0';
/** Çıkarılan paketten, sürümü ve Node.js klasörü farklı bir yeni sürüm üretir ve bu bilgisayardan verir. Döner: adresi. */
async function yeniSurumVer() {
  const y = join(klasor, 'yeni'), paket = join(y, 'paket'), degistir = (ad, a, b) => { const yol = join(paket, ad), m = readFileSync(yol, 'utf8'); if (!m.includes(a)) ol(`${ad} içinde ${a} yok.`); writeFileSync(yol, m.replaceAll(a, b)); }, { version } = JSON.parse(readFileSync(join(program, 'package.json'), 'utf8'));
  mkdirSync(paket, { recursive: true }); for (const ad of readdirSync(klasor)) if (ad !== 'yeni') cpSync(join(klasor, ad), join(paket, ad), { recursive: true }); degistir('program/package.json', version, SAHTE); for (const ad of ['Arsevan-Studio.cmd', 'studio.cmd', 'program/acilis/indir.mjs']) degistir(ad, NODE.surum, SAHTE);
  const parcalar = join(paket, 'program', 'parcalar'); renameSync(join(parcalar, `node-${NODE.surum}`), join(parcalar, `node-${SAHTE}`)); rmSync(join(paket, 'sahneler', 'bildirim.js')); writeFileSync(join(paket, 'OKU.txt'), 'yeni sürümün dosyası'); icerikYaz(paket, SAHTE, SAHTE);
  const z = join(y, 'yeni.zip'), c = spawnSync(join(SYS, 'tar.exe'), ['-a', '-cf', '../yeni.zip', ...readdirSync(paket)], { cwd: paket, encoding: 'utf8' }); if (c.status !== 0) ol(`Sahte yeni sürüm paketlenemedi: ${c.stderr.trim()}`);
  const surum = JSON.stringify({ tag_name: `v${SAHTE}`, assets: [{ name: 'Arsevan-Studio.zip', size: statSync(z).size, digest: `sha256:${createHash('sha256').update(readFileSync(z)).digest('hex')}` }] }), s = httpAc((i, c_) => { if (i.url === '/latest') c_.end(surum); else createReadStream(z).pipe(c_); }); await new Promise((r) => { s.listen(0, '127.0.0.1', r); }); s.unref(); return `http://127.0.0.1:${s.address().port}`;
}
/** Sayfadaki tek düğmeyle günceller ve sonucu dosyalardan okur. */
async function guncellenir(s, baglam, adres) {
  const t = performance.now(); await s.getByRole('button', { name: 'Yeni sürüm çıktı, güncelle' }).click(); await s.getByText(`Program güncellendi, sürümün ${SAHTE}.`).waitFor({ timeout: 120_000 }).catch(() => ol(`Güncelleme bitmedi. Ekranda yazan: ${ekran.slice(-300)}`)); not(`güncellendi: ${sn(t)} sn`);
  const oku = (ad) => { try { return readFileSync(join(klasor, ad), 'utf8'); } catch { return ''; } }; for (const [ad, ic] of Object.entries(KISININ)) if (oku(ad) !== ic) ol(`Güncelleme kişinin dosyasını değiştirdi: ${ad}`); if (oku('OKU.txt') !== 'yeni sürümün dosyası' || !oku('Arsevan-Studio.cmd').includes(`node-${SAHTE}`)) ol('Yeni sürümün dosyası yerine gelmedi.');
  for (const ad of ['sahneler/bildirim.js', 'program/parcalar/guncelleme', `program/parcalar/indirme/arsevan-studio-${SAHTE}.zip`]) if (existsSync(join(klasor, ad))) ol(`Güncelleme sonrası silinmeyen dosya: ${ad}`); const acik = baglam.pages().filter((p) => p.url().startsWith(adres)).length; if (acik !== 1) ol(`Güncelleme sonrası ${acik} sekme açık.`);
}

let siyah = null, tarayici = null, ekran = '', surec = false;
async function dene() {
  // Kalan denemenin klasörü incelensin diye durur, bir sonraki denemede silinir.
  if (existsSync(cikti)) for (const a of readdirSync(cikti)) if (/^Paket denemesi ğüşİ \d+$/.test(a)) rmSync(join(cikti, a), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  if (!existsSync(zip)) ol('ZIP yok. Önce "npm run paketle" çalıştır.'); mkdirSync(join(program, 'parcalar', 'indirme'), { recursive: true });
  const c = spawnSync(join(SYS, 'tar.exe'), ['-xf', '../Arsevan-Studio.zip'], { cwd: klasor, encoding: 'utf8' }); if (c.status !== 0) ol(`ZIP çıkarılamadı: ${c.stderr.trim()}`); const fark = klasorFarki(join(kok, 'cizim'), join(klasor, 'cizim')); if (fark.length) ol(`ZIP'teki çizim takımı kaynaktakiyle aynı değil: ${fark.join(', ')}`);
  const kaynak = guncelle ? await yeniSurumVer() : '0'; if (guncelle) for (const [ad, ic] of Object.entries(KISININ)) { mkdirSync(dirname(join(klasor, ad)), { recursive: true }); writeFileSync(join(klasor, ad), ic); }
  if (!tam) {
    mkdirSync(onbellek, { recursive: true });
    for (const p of [FFMPEG]) { const ad = `${p.ad}-${p.surum}.zip`, y = join(onbellek, ad); if (!existsSync(y) || statSync(y).size !== p.boyut) { not(`önbelleğe iniyor: ${ad}`); const i = spawnSync(join(SYS, 'curl.exe'), ['-q', '-sSfL', '--ssl-no-revoke', '-o', ad, p.adres], { cwd: onbellek, encoding: 'utf8' }); if (i.status !== 0) { rmSync(y, { force: true }); ol(`Önbellek için indirme tamamlanmadı: ${i.stderr.trim()}`); } } copyFileSync(y, join(program, 'parcalar', 'indirme', ad)); }
  }
  // Kişinin bilgisayarı: PATH'te yalnız Windows klasörleri var. Önbellekli denemede indirme adresleri ulaşılmazdır.
  const ortam = Object.fromEntries(['SystemRoot', 'SystemDrive', 'windir', 'ComSpec', 'TEMP', 'TMP', 'USERPROFILE', 'USERNAME', 'APPDATA', 'LOCALAPPDATA', 'ProgramData', 'ProgramFiles', 'ProgramFiles(x86)', 'ProgramW6432', 'PATHEXT', 'PROCESSOR_ARCHITECTURE', 'PROCESSOR_IDENTIFIER', 'NUMBER_OF_PROCESSORS'].filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
  const ses = join(program, 'dist', 'assets', readdirSync(join(program, 'dist', 'assets')).find((a) => a.endsWith('.wav')) ?? ol('Pakette örnek ses yok.')), port = await kapiSec();
  Object.assign(ortam, { PATH: [SYS, S, join(SYS, 'Wbem'), join(SYS, 'WindowsPowerShell', 'v1.0')].join(';'), ARSEVAN_PORT: String(port), ARSEVAN_VERI: join(klasor, 'veri'), ARSEVAN_GUNCELLEME: kaynak, ...(tam ? {} : { HTTPS_PROXY: 'http://127.0.0.1:9' }), ARSEVAN_TARAYICI_EK: ['--headless=new', '--window-size=1366,768', `--user-data-dir=${profil}`, '--remote-debugging-port=0', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${ses}`].join('|') });
  const acilis = performance.now(); siyah = spawn(join(SYS, 'cmd.exe'), ['/d', '/s', '/c', `""${join(klasor, 'Arsevan-Studio.cmd')}""`], { cwd: S, env: ortam, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, windowsVerbatimArguments: true }); surec = true; siyah.on('exit', (k) => { surec = false; not(`siyah pencere kapandı: ${k}`); });
  for (const b of [siyah.stdout, siyah.stderr]) { b.setEncoding('utf8'); b.on('data', (d) => { ekran += d; }); }
  const sonYazi = () => ekran.split('ARSEVAN STUDIO').at(-1).split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 2).join(' ');
  const adres = await bekle(() => { const m = /http:\/\/127\.0\.0\.1:\d+\//.exec(ekran); if (!m && !surec) ol(`Program açılmadı. Ekranda yazan: ${sonYazi()}`); return m?.[0]; }, tam ? 900 : 90, () => `Program açılmadı. Ekranda yazan: ${sonYazi()}`), acilisSn = sn(acilis); not(`açıldı ${adres}`); if (adres !== `http://127.0.0.1:${port}/`) ol(`Program beklenen kapıda açılmadı: ${adres}`);
  const uc = await bekle(() => { try { return readFileSync(join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { return ''; } }, 30, 'Program penceresi açılmadı.'); tarayici = await chromium.connectOverCDP(`http://127.0.0.1:${uc}`);
  const baglam = tarayici.contexts()[0], s = await bekle(() => baglam.pages().find((p) => p.url().startsWith(adres)), 30, 'Program penceresi sayfayı açmadı.'); not('sayfa bağlandı'); s.on('pageerror', (h) => { hatalar.push(String(h)); not(`sayfa hatası: ${h}`); }); s.setDefaultTimeout(20_000); const hatalar = []; if (guncelle) await guncellenir(s, baglam, adres);

  // Düğme sözlerine güvenmez: her ekranın tek ana düğmesi ".ana", ilerleme <progress>, sonuç indirme bağlantısıdır.
  await s.evaluate(() => { const m = navigator.mediaDevices, eski = m.getUserMedia.bind(m); window.mikrofon = null; m.getUserMedia = async (i) => { const a = await eski(i); window.mikrofon = { bas: performance.now(), iz: a.getAudioTracks()[0] }; return a; }; });
  const bak = () => s.evaluate(() => { const g = (e) => !!e && e.offsetParent !== null, a = [...document.querySelectorAll('.ana')].find(g), m = window.mikrofon, l = document.querySelector('a.ana[download]'); return { baslik: document.querySelector('h1')?.textContent ?? '', ana: a?.textContent.trim() ?? '', hazir: g(l), surer: !!document.querySelector('progress'), kayit: m && m.iz.readyState === 'live' ? performance.now() - m.bas : 0, hata: document.querySelector('.hata') ? document.querySelector('.hata').innerText.replace(/\s+/g, ' ').trim() + ` (${document.querySelector('.hata').dataset.kod ?? 'kodsuz'})` : '', kayitOldu: !!m }; });
  await s.getByRole('button', { name: 'Kendim yapacağım' }).click(); not('Kendim yapacağım seçildi');
  let tik = 0, videoBas = 0, d; const nerede = () => (d ? `"${d.baslik}" ekranında, ana düğme "${d.ana}"` : 'sayfa açıldı ama boş kaldı');
  for (;;) {
    d = await bekle(async () => { const x = await bak(); return (x.hazir || x.surer || x.ana) && x; }, 30, () => `Ana düğme görünmedi: ${nerede()}`); if (d.hazir) break; if (d.hata) ol(`Ekranda hata var: ${d.hata}`);
    if (d.surer) { videoBas ||= performance.now(); await bekle(async () => { d = await bak(); return !d.surer; }, 240, 'Video 240 saniyede bitmedi.'); continue; }
    if (d.kayit) await bekle(async () => (await bak()).kayit > 4000, 20, 'Kayıt ilerlemedi.'); if (++tik > 12) ol(`12 tıklamada video çıkmadı: ${nerede()}`);
    // Ekran değişince ana düğme bir an tıklama almaz (çift tıklama koruması). Ekran değişene kadar yeniden basar.
    const once = JSON.stringify([d.baslik, d.ana, !!d.kayit]); let son = 0; await bekle(async () => { const x = await bak(); if (JSON.stringify([x.baslik, x.ana, !!x.kayit]) !== once || x.surer || x.hazir) return true; if (performance.now() - son > 1500) { son = performance.now(); await s.locator('.ana:visible').first().click({ timeout: 5000 }); } return false; }, 25, () => `Düğme bir şey yapmadı: ${nerede()}`); not(`tıklandı: ${once}`);
  }
  const videoSn = sn(videoBas || performance.now()); if (!d.kayitOldu) ol('Video çıktı ama mikrofon hiç açılmadı.'); const cdp = await tarayici.newBrowserCDPSession(), inen = join(klasor, 'inen'); mkdirSync(inen); let bitti = ''; cdp.on('Browser.downloadProgress', (x) => { if (x.state !== 'inProgress') bitti = x.state; });
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: inen, eventsEnabled: true }); await s.locator('a.ana[download]').click(); await bekle(() => bitti, 60, 'Video inmedi.'); if (bitti !== 'completed') ol(`Video inmedi: ${bitti}`); const ad = readdirSync(inen).find((x) => x.endsWith('.mp4')) ?? ol('İnen klasörde MP4 yok.'); copyFileSync(join(inen, ad), video);
  const parca = join(program, 'parcalar', `ffmpeg-${FFMPEG.surum}`), p = spawnSync(join(parca, 'ffprobe.exe'), ['-v', 'error', '-show_streams', '-of', 'json', video], { encoding: 'utf8' }); if (p.status !== 0) ol(`ffprobe videoyu açamadı: ${(p.stderr || p.error?.message || '').trim()}`);
  const y = JSON.parse(p.stdout).streams, g = y.find((x) => x.codec_type === 'video'), a = y.find((x) => x.codec_type === 'audio'); if (!g || !a) ol('Videoda görüntü veya ses yok.'); const ozet = `${g.codec_name} ${g.width}x${g.height}, ${a.codec_name}, ${Number(g.duration).toFixed(1).replace('.', ',')} sn`; not(ozet);
  if (g.codec_name !== 'h264' || a.codec_name !== 'aac' || g.width !== 1080 || g.height !== 1920) ol(`Videonun biçimi yanlış: ${ozet}`); if (!(g.duration > 3) || Math.abs(g.duration - a.duration) > 0.1) ol(`Videonun süresi yanlış: görüntü ${g.duration}, ses ${a.duration}`);
  const v = spawnSync(join(parca, 'ffmpeg.exe'), ['-hide_banner', '-i', video, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }), duzey = Number(/max_volume: (-?[\d.]+)/.exec(v.stderr)?.[1] ?? -99); if (duzey < -40) ol(`Videoda ses duyulmuyor (en yüksek ${duzey} dB).`);
  if (hatalar.length) ol(`Sayfada hata var: ${hatalar[0]}`); const rapor = join(klasor, 'SORUN-RAPORU.txt'); if (existsSync(rapor)) ol('Sorun yokken SORUN-RAPORU.txt oluştu.'); return `${tam ? 'gerçek indirmeyle' : 'önbellekten'} açılış ${acilisSn} sn, video ${videoSn} sn, ${ozet}, ses en yüksek ${duzey} dB`;
}
let sonuc, kod = 0; try { sonuc = `GEÇTİ: ${await dene()}`; } catch (h) { kod = 1; sonuc = `KALDI: ${h instanceof Kaldi ? h.message : h.message.split('\n')[0]}`; not(h.stack); }
if (tarayici) { const c = await tarayici.newBrowserCDPSession().catch(() => null); await c?.send('Browser.close').catch(() => undefined); await tarayici.close().catch(() => undefined); }
if (surec) spawnSync(join(SYS, 'taskkill.exe'), ['/PID', String(siyah.pid), '/T', '/F'], { windowsHide: true });
const log = join(cikti, 'paket-denemesi.log'); if (existsSync(cikti)) writeFileSync(log, `${sonuc}\n\n${kayit.join('\n')}\n\nSiyah pencere:\n${ekran.replaceAll('\f', '\n---\n')}`);
if (kod === 0) { try { rmSync(klasor, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); } catch { sonuc += ` (deneme klasörü silinemedi: ${klasor})`; } } else sonuc += ` Ayrıntı: ${log}`;
console.log(sonuc.replaceAll('\n', ' ')); process.exit(kod);
