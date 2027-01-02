/** Programın kullandığı hazır parçaları resmî adresinden "parcalar" klasörüne indirir. Özeti tutmayan dosya açılmaz. */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statfsSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cubuk, dur, ekran, gunluk, KOK, PARCALAR } from './ekran.mjs';
import { acilisSozleri } from './sozler.mjs';

/** Sürüm, boyut ve SHA-256 birlikte değişir. Özetler nodejs.org/dist/<sürüm>/SHASUMS256.txt ve gyan.dev/ffmpeg/builds sayfalarındandır. Node.js açılışta inmez: araclar/paketle.mjs onu ZIP'e koyar, npmHazirla da kaynak kod için kullanır. Sürümü iki .cmd dosyasındakiyle aynı olmalıdır. */
export const NODE = { ad: 'node', surum: '24.24.0', boyut: 37_858_374, ozet: '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc', adres: 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' };
export const FFMPEG = { ad: 'ffmpeg', surum: '9.1', boyut: 119_467_219, ozet: 'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd', adres: 'https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip' };
export const FFMPEG_YOLU = join(PARCALAR, `ffmpeg-${FFMPEG.surum}`, 'ffmpeg.exe');
/** Sesi yazıya döken program ve dil dosyası. Açılışta inmez, kişi "Konuşmamdan altyazı çıkar"a basınca veya komut ilk sesi yazıya dökerken iner. Dil dosyasının adresi tek bir sürüme bağlıdır, "main" değildir. Özetler github.com/ggml-org/whisper.cpp/releases/tag/b5907 ve huggingface.co/ggerganov/whisper.cpp sayfalarındandır. */
export const WHISPER = { ad: 'whisper', surum: 'b5907', boyut: 9_168_428, ozet: 'ecca07b277d943e9b9f4712856a144b857271a6b333104e511e1988e80db582b', adres: 'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip' };
export const DIL_DOSYASI = { ad: 'ggml-small', surum: 'q5_1', uzanti: 'bin', boyut: 190_085_487, ozet: 'ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb', adres: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small-q5_1.bin' };
export const ILK_ACILIS = ['İlk açılışta gereken dosyalar iniyor, yaklaşık 120 MB. Sonraki açılışlarda inmez.', 'Bu pencereyi kapatma, istersen küçült. Bitince program tarayıcında açılır.'];

const SYS = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
// curl ve tar'a klasörün içinden, göreli yol verilir. Klasör adındaki Türkçe harf böylece bozulmaz.
const inen = (p) => `parcalar/indirme/${p.ad}-${p.surum}.${p.uzanti ?? 'zip'}`, boyut = (p, kok = KOK) => statSync(join(kok, inen(p)), { throwIfNoEntry: false })?.size ?? 0;
const saglam = async (p, kok) => { if (boyut(p, kok) !== p.boyut) return false; const h = createHash('sha256'); for await (const b of createReadStream(join(kok, inen(p)))) h.update(b); return h.digest('hex') === p.ozet; };
const yerYok = () => dur('Bilgisayarında yeterli boş yer yok.', acilisSozleri().yerAc), bosYer = (kok) => { const s = statfsSync(kok); return s.bavail * s.bsize; };
export async function yerVarMi(gereken) { if (bosYer(KOK) < gereken) await yerYok(); }

/** Dosyayı indirir. Yarım kalan dosya kaldığı yerden sürer, bozuk dosya silinip baştan iner. Ekrana yazmaz. Döner: tamam, internet, bozuk, yer veya durdu. */
export async function parcaIndir(p, { kok = KOK, basla = () => undefined, ilerle = () => undefined, sinyal } = {}) {
  mkdirSync(join(kok, 'parcalar', 'indirme'), { recursive: true }); const sil = () => rmSync(join(kok, inen(p)), { force: true });
  for (let kez = 1, once = 0; !(await saglam(p, kok)); kez++) {
    if (boyut(p, kok) >= p.boyut) sil();
    if (boyut(p, kok) - once > 1e6) kez = 1; once = boyut(p, kok); basla(once);   // ilerliyorsa denemeye devam: dört hak, hiç inmeyen bağlantı içindir
    if (sinyal?.aborted) return 'durdu';
    const z = setInterval(() => ilerle(boyut(p, kok)), 250);
    const kod = await new Promise((r) => { const s = spawn(join(SYS, 'curl.exe'), ['-q', '-sS', '-f', '-L', '--ssl-no-revoke', '--connect-timeout', '20', '--speed-limit', '500', '--speed-time', '30', '-C', '-', '-o', inen(p), p.adres], { cwd: kok, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true }), kes = () => s.kill(); sinyal?.addEventListener('abort', kes, { once: true }); s.stderr.on('data', (b) => gunluk(b)); s.on('error', (h) => { gunluk(h.message); r(-1); }); s.on('close', (k) => { sinyal?.removeEventListener('abort', kes); r(k); }); });
    clearInterval(z); gunluk(`${p.ad} indirme: curl ${kod}, deneme ${kez}, ${boyut(p, kok)} bayt`); if (sinyal?.aborted) return 'durdu'; if (kod === 23) return 'yer'; if (await saglam(p, kok)) break;
    if (kod === 0 || kod === 22 || kod === 33) sil();   // bozuk dosya veya kaldığı yerden vermeyen sunucu
    if (kez >= (kod === 0 ? 2 : 4)) return kod === 0 ? 'bozuk' : 'internet';
  } ilerle(p.boyut); return 'tamam';
}
/** İlk açılış metni pencereye bir kez yazılır, sonrası yalnız ilerlemedir. */
let yazildi = false;
/** Açılışta indirir; olmazsa nedenini siyah pencereye yazar ve çıkar. */
async function indir(p) {
  let c = null; const s = await parcaIndir(p, { basla: (once) => { if (!yazildi) ekran(...ILK_ACILIS); yazildi = true; console.log(once ? '\n  İndirme kaldığı yerden devam ediyor.' : ''); c = cubuk(p.boyut); }, ilerle: (n) => c?.yaz(n) }); if (s === 'tamam') { c?.bitir(); return; } if (s === 'yer') await yerYok();
  await (s === 'bozuk' ? dur('İnen dosya bozuk çıktı.', 'Başka bir internet bağlantısı dene, örneğin telefonununkini.', 'Bağlanınca Arsevan-Studio dosyasına yeniden çift tıkla.') : dur('Dosya inemedi, internete bağlanılamıyor.', 'Bağlantını kontrol et, sonra Arsevan-Studio dosyasına yeniden çift tıkla.', 'İndirme kaldığı yerden devam eder.'));
}
async function cikar(p, hedef, atla, uyeler) {
  mkdirSync(hedef, { recursive: true }); const s = spawnSync(join(SYS, 'tar.exe'), ['-xf', `../../${inen(p)}`, `--strip-components=${atla}`, ...uyeler], { cwd: hedef, encoding: 'utf8' });
  if (s.status !== 0) { gunluk(`tar ${s.status}: ${s.stderr || s.error?.message}`); await dur('İnen dosya açılamadı.', 'En az 1 GB boş yerin var mı, virüs programın uyarı verdi mi, bak.', 'Sonra Arsevan-Studio dosyasına yeniden çift tıkla.'); }
}

/** FFmpeg yoksa indirir ve bir kez çalıştırıp dener. */
export async function ffmpegHazirla() {
  const klasor = join(PARCALAR, `ffmpeg-${FFMPEG.surum}`), tamam = join(klasor, 'tamam'); if (existsSync(tamam) && existsSync(FFMPEG_YOLU) && existsSync(join(klasor, 'ffprobe.exe'))) return;
  await yerVarMi(450e6); await indir(FFMPEG); console.log('\n  İndi. Dosyalar açılıyor, az kaldı.'); const k = 'ffmpeg-9.1-essentials_build'; await cikar(FFMPEG, klasor, 1, [`${k}/LICENSE`]); await cikar(FFMPEG, klasor, 2, [`${k}/bin/ffmpeg.exe`, `${k}/bin/ffprobe.exe`]);
  const d = spawnSync(FFMPEG_YOLU, ['-version'], { encoding: 'utf8', windowsHide: true }); if (d.status !== 0) { gunluk(`ffmpeg denemesi: ${d.status} ${d.error?.message ?? ''} ${d.stderr ?? ''}`); await dur('Bilgisayarın, videoyu hazırlayan programı (FFmpeg) çalıştırmadı.', 'Virüs programın uyarı verdiyse izin ver, sonra Arsevan-Studio dosyasına yeniden çift tıkla.'); }
  writeFileSync(tamam, FFMPEG.surum);
}
/** Kaynak koddan açarken gereken npm'i, inmiş Node.js paketinden çıkarır. Döner: npm-cli.js yolu. */
export async function npmHazirla() {
  const klasor = join(PARCALAR, `node-${NODE.surum}`), cli = join(klasor, 'node_modules', 'npm', 'bin', 'npm-cli.js'), tamam = join(klasor, 'npm-tamam'); if (existsSync(tamam) && existsSync(cli)) return cli;
  await indir(NODE); await cikar(NODE, klasor, 1, ['node-v24.24.0-win-x64/node_modules']); writeFileSync(tamam, NODE.surum); return cli;
}
/** Sesi yazıya döken parçaların klasörü; "tamam" dosyası, ikisi de yerindeyse vardır. */
export const yaziKlasoru = (kok = KOK) => join(kok, 'parcalar', `whisper-${WHISPER.surum}`);
export const yaziHazirMi = (kok = KOK) => existsSync(join(yaziKlasoru(kok), 'tamam'));
/** Sesi yazıya döken parçaları indirip yerine koyar. Sayfadan başlar; programı kapatmaz, sonucu döner: tamam, internet, bozuk, yer, durdu veya acilmadi. ilerle: iki dosyadan inen toplam bayt. */
export async function yaziHazirla({ kok = KOK, ilerle = () => undefined, sinyal, parcalar = [WHISPER, DIL_DOSYASI] } = {}) {
  if (yaziHazirMi(kok)) return 'tamam'; const klasor = yaziKlasoru(kok), [program, dil] = parcalar; if (bosYer(kok) < 450e6) return 'yer';
  for (const [p, once] of [[program, 0], [dil, program.boyut]]) { const s = await parcaIndir(p, { kok, sinyal, ilerle: (n) => ilerle(once + n) }); if (s !== 'tamam') return s; }
  mkdirSync(klasor, { recursive: true }); const t = spawnSync(join(SYS, 'tar.exe'), ['-xf', `../../${inen(program)}`, '--strip-components=1', '*/whisper-cli.exe', '*/whisper.dll', '*/ggml*.dll'], { cwd: klasor, encoding: 'utf8', windowsHide: true }); if (t.status !== 0) { gunluk(`tar ${t.status}: ${t.stderr || t.error?.message}`); return 'acilmadi'; }
  renameSync(join(kok, inen(dil)), join(klasor, 'dil.bin')); rmSync(join(kok, inen(program)), { force: true }); writeFileSync(join(klasor, 'tamam'), WHISPER.surum); return 'tamam';
}
/** Hazırlık bitince inen ZIP'leri siler, yalnız kendi indirdiklerini. */
export function indirileniSil() { for (const p of [NODE, FFMPEG]) rmSync(join(KOK, inen(p)), { force: true }); }
/** Yeni sürüme geçince gereksiz kalanları siler: eski sürümün parçaları, biten veya yarım kalan güncelleme. Silinemeyen sonraki açılışa kalır. */
export function eskileriSil(klasor = PARCALAR) {
  const gereken = [NODE, FFMPEG, WHISPER].map((p) => `${p.ad}-${p.surum}`), liste = (...y) => { try { return readdirSync(join(klasor, ...y)); } catch { return []; } }, sil = (...y) => { try { rmSync(join(klasor, ...y), { recursive: true, force: true }); } catch { /* dosya kullanımda */ } };
  for (const ad of liste()) if (ad === 'guncelleme' || (/^(node|ffmpeg|whisper)-/.test(ad) && !gereken.includes(ad))) sil(ad); for (const ad of liste('indirme')) if (ad.startsWith('arsevan-studio-')) sil('indirme', ad);
}
