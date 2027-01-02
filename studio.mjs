/** Komut girişi: studio.cmd, macOS ve Linux'ta studio.sh bunu çalıştırır. İşi açık programa bırakır, program açık değilse görünmeden kendisi açar. Sonucu kısa Türkçe yazar; olmazsa sıfırdan farklı kodla çıkar. */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GUNLUK, gunluk, KOK } from './acilis/ekran.mjs';
import { FFMPEG_YOLU } from './acilis/indir.mjs';
import { acikOlan, bosKapi, hazirOlsun } from './acilis/kapi.mjs';
import { cizimPaketi, yazimYeri } from './acilis/kutu.mjs';
import { ISLER, klasorde, KLASOR, kopyala, YERLER } from './sunucu/klasor.ts';
import { kurguSorunu, setYollari } from './sunucu/komut.ts';
import { ffmpegKlasoru } from './sunucu/ffmpeg.ts';
import { komut as komutYaz } from './src/ajan/metin.ts';

const TARIF = {
  sirada: 'Neredeyiz, ne eksik, sıradaki iş ne. Gelen çizimleri de denetler.', kontrol: 'Her şey hazır mı, videoda ne var ne yok.', yeni: 'Yeni video açar. --karakter <ad>: kayıtlı karakterle açar, karakter yeniden çizilmez. --eski: eski videolar, --devam <sıra>: birine döner.',
  'karakter-ciz': '<klasör>: karakterin dosyasından kağıtlarını çizer ve karakteri kurar. Birden çok taslak yazılırsa yalnız duruşlarını yan yana çizer.', ciz: '<dosya.svg veya .mjs>: çizimi aynı adla PNG yapar.',
  'karakter-klasoru': '<klasör>: karakterin yürürken, gülerken, şaşırırken resimlerini "karakterler" klasörüne koyar.', karakter: '--ad <ad>: yeni karakter başlatır, varsa adını değiştirir. --ad <ad> --taslak <sıra>: seçilen taslaktan karakteri kurar. --set <klasör>: çizilmiş karakter. --kim <ad>: hazır karakter. --mizac. --resim <dosya> --agiz "50 14": tek resim, yalnız ağzı oynar.', senaryo: '<metin dosyası>: senaryoyu yazar. Boş: senaryoyu gösterir. --degistir: sesi kayıtlı videonun metnini değiştirir.',
  ses: '<ses dosyası>: sesi koyar.', ayikla: 'Takılma ve tekrarları keser. --kes "söz": o sözü keser, --geri: geri alır.', kurgu: 'Konuşmayı ve çekimleri gösterir. --stil, --zemin, --arka <resim>, --muzik <dosya>, --dosya <kurgu.json>, --cumle <no> --sahne <ad>.',
  kareler: 'Videoyu yapmadan her sözden kare gösterir. --cekim <no>: birine yakından, --an "1.5 4": o saniyeler, --cumle <no>.', video: 'Videoyu yapar, "videolar" klasörüne koyar. --hizli: daha küçük (720x1280), daha çabuk.', ac: 'karakter, yer, ses, video: kişiye programda o ekranı gösterir.',
};
const windows = process.platform === 'win32', AC = windows ? 'Kişiden bu klasördeki Arsevan-Studio dosyasına bir kez çift tıklamasını ve siyah pencereyi açık bırakmasını iste, sonra komutu yeniden çalıştır.' : 'Kişiden bu klasörde bir kez npm start çalıştırmasını ve terminal penceresini açık bırakmasını iste, sonra komutu yeniden çalıştır.';
const yaz = (m) => console.log(m), dur = (m) => { console.error(`OLMADI: ${m}`); process.exit(1); }, bekle = (ms) => new Promise((r) => setTimeout(r, ms));
process.on('uncaughtException', (h) => { gunluk(h.stack); dur(h.code === 'ENOSPC' ? 'Diskte yer kalmadı. Kişiden bilgisayarında en az 1 GB yer açmasını iste, sonra komutu yeniden çalıştır.' : `Beklenmeyen hata: ${h.message}`); });

const [komut = '', ...kalan] = process.argv.slice(2), s = {}, ek = [];
if (!komut || /^(--?(help|yardim)|yardim|\/\?)$/.test(komut)) { yaz(`ARSEVAN STUDIO komutları\n\n${Object.entries(TARIF).map(([a, t]) => `  ${a.padEnd(13)}${t}`).join('\n')}\n\nNasıl kullanılacağı AGENTS.md dosyasında yazıyor.`); process.exit(0); }
if (!Object.hasOwn(TARIF, komut)) dur(`"${komut}" diye bir komut yok. Komutlar: ${Object.keys(TARIF).join(', ')}.`);
for (let i = 0; i < kalan.length; i++) { const x = kalan[i]; if (!x.startsWith('--')) { ek.push(x); continue; } const [ad, ...deger] = x.slice(2).split('='); if (deger.length) s[ad] = deger.join('='); else if (kalan[i + 1] !== undefined && !kalan[i + 1].startsWith('--')) s[ad] = kalan[++i]; else s[ad] = true; }
for (const ad of ['ad', 'karakter']) if (typeof s[ad] === 'string') s[ad] = s[ad].replaceAll('"', '').trim();   // kabuk tırnağı ada karışmasın
// Ajan sayıları tırnaksız yazabilir: --agiz 50 14. --sol ve --sag artık kullanılmaz, yazılırsa sayıları fazla söz sayılmaz
if (komut === 'karakter') for (const ad of ['agiz', 'sol', 'sag']) if (s[ad] && s[ad] !== 'yok') { const i = kalan.indexOf(`--${ad}`), l = []; for (let j = i + 1; i >= 0 && j < kalan.length && !kalan[j].startsWith('--'); j++) l.push(kalan[j]); if (l.length > 1) { s[ad] = l.join(' '); ek.length = 0; } }
if (komut === 'karakter' && ek.length) dur(`Fazla söz var: ${ek.join(' ')}. Boşluklu değeri tırnak içine al.`);

/** Dosya bu klasörün içinde olmalıdır; dışarıdaysa "dosyalar" klasörüne kopyası alınır, aslına dokunulmaz. */
function dosya(v) {
  const adaylar = [resolve(v), resolve(KLASOR, v), join(YERLER.dosyalar, v)], yol = adaylar.find((y) => statSync(y, { throwIfNoEntry: false })?.isFile()); if (!yol) dur(`Dosya bulunamadı: ${v}. "dosyalar" klasörüne koyup adını yeniden yaz.`);
  if (klasorde(yol)) return relative(KLASOR, yol).replaceAll('\\', '/'); return `dosyalar/${kopyala(yol, YERLER.dosyalar)}`;
}
if (['karakter-ciz', 'ciz'].includes(komut) && !ek.length) dur(komut === 'ciz' ? 'Çizimin dosyasını yaz: ciz dosyalar/mekan.mjs' : 'Karakterin klasörünü yaz: karakter-ciz cem');
if (komut === 'karakter' && s.set) try { ek.push(...setYollari(s.set === true ? '' : s.set)); } catch (h) { dur(h.message); }
const YOK = new Set(['', 'yok', 'otomatik']); for (const [k, l] of Object.entries({ karakter: ['resim'], ses: ['dosya'], kurgu: ['dosya', 'arka', 'muzik', 'gorsel'] })) if (k === komut) for (const a of l) if (typeof s[a] === 'string' && !YOK.has(s[a])) s[a] = dosya(s[a]);
if (komut === 'ses' && ek.length) ek.splice(0, ek.length, dosya(ek.join(' '))); if (komut === 'senaryo' && ek.length === 1 && /\.(txt|md)$/i.test(ek[0])) ek[0] = dosya(ek[0]);
if (komut === 'kurgu' && s.dosya) { let j; try { j = JSON.parse(readFileSync(resolve(KLASOR, s.dosya), 'utf8').replace(/^\uFEFF/, '')); } catch (h) { dur(`Kurgu dosyası okunamadı: ${h.message}`); } const sorun = kurguSorunu(j); if (sorun) dur(sorun); }

/** Kişi çift tıkladı, program daha iniyor: komut ikinci kopya açmaz, bitmesini bekler. */
const hazirla = async () => { if ((await hazirOlsun({ yaz, bekle })) === '') dur('Program hâlâ hazırlanıyor. Siyah pencere açık kalsın. Aynı komutu yeniden çalıştır.'); };
await hazirla();
// Gerekenler. "kontrol" hepsini yazar, öbür komutlar eksikse baştan söyler
const ffmpegVar = existsSync(FFMPEG_YOLU) || !!ffmpegKlasoru(), sayfaVar = existsSync(join(KOK, 'dist', 'index.html')); let yazilir = true; try { mkdirSync(ISLER, { recursive: true }); const d = join(ISLER, `deneme-${process.pid}`); writeFileSync(d, 'x'); rmSync(d); for (const y of ['dosyalar', 'calisma', 'videolar']) mkdirSync(YERLER[y], { recursive: true }); } catch { yazilir = false; }
const eksik = [!yazilir && (windows ? 'Bu klasöre yazılamıyor. Kişiden klasörün içindekileri C:\\ArsevanStudio klasörüne taşımasını iste.' : 'Bu klasöre yazılamıyor. Kişiden klasörün içindekileri ev klasörünün altında bir klasöre taşımasını iste.'), !ffmpegVar && (windows ? `Video hazırlayan parça (FFmpeg) inmemiş. ${AC}` : 'Video hazırlayan parça (FFmpeg) bu bilgisayarda kurulu değil. Kişiden FFmpeg kurmasını iste, sonra komutu yeniden çalıştır.'), !sayfaVar && `Programın sayfası hazır değil. ${AC}`].filter(Boolean); if (eksik.length) dur(eksik.join('\n'));

let acikti = false;
/** İşi bırakır, sonucu bekler. İş, dosyanın adı değişince alınmış sayılır. */
async function calistir(komut, s, ek) {
  const id = randomBytes(8).toString('hex'), yol = (tur) => join(ISLER, `${tur}-${id}.json`), oku = (tur) => { try { return JSON.parse(readFileSync(yol(tur), 'utf8')); } catch { return null; } }, alindi = async (ms, bitti = () => false) => { for (const bas = Date.now(); Date.now() - bas < ms && !bitti(); await bekle(50)) if (!existsSync(yol('istek'))) return true; return false; };
  writeFileSync(`${yol('istek')}.yeni`, JSON.stringify({ komut, s, ek })); renameSync(`${yol('istek')}.yeni`, yol('istek'));
  if (!(await alindi(acikti ? 10_000 : 1200))) {
    const ilkKapi = Number(process.env.ARSEVAN_PORT) || 5280, acik = await acikOlan(ilkKapi), birakma = (m) => { rmSync(yol('istek'), { force: true }); dur(m); };
    // Başka klasördeki kopya aynı kayıtları kullanır: ona iş verilmez, yanına ikinci program da açılmaz
    if (acik && !acik.ayni) birakma(acik.pencere ? `Başka bir klasördeki Arsevan Studio açık. Kişiden onun ${windows ? 'siyah' : 'terminal'} penceresini kapatmasını iste, sonra komutu yeniden çalıştır.` : 'Başka bir klasördeki Arsevan Studio, oradaki ajanın işi için açık. Boş kalınca kendisi kapanır. 10 dakika sonra komutu yeniden çalıştır.');
    if (existsSync(join(KOK, 'parcalar', 'guncelleme', 'kur.mjs'))) birakma(`Program güncelleniyor. Bir dakika sonra komutu yeniden çalıştır. Yine olmazsa: ${AC}`);   // dosyaların yarısı değişmiş olabilir
    let kapi = 0, surec, cikti = 'ignore'; try { cikti = openSync(GUNLUK, 'a'); } catch { /* günlük yazılamıyorsa program yine açılır */ } try { kapi = await bosKapi(ilkKapi); if (!kapi) throw new Error('boş kapı yok'); surec = spawn(process.execPath, ['--import', pathToFileURL(join(KOK, 'acilis', 'izle.mjs')).href, join(KOK, 'sunucu', 'ana.ts')], { cwd: KOK, detached: true, stdio: ['ignore', cikti, cikti], windowsHide: true, env: { ...process.env, ARSEVAN_PORT: String(kapi), ARSEVAN_AJAN: '1', ...(existsSync(FFMPEG_YOLU) && process.env.ARSEVAN_SISTEM !== '1' ? { FFMPEG: FFMPEG_YOLU } : {}) } }); for (const olay of ['error', 'exit']) surec.on(olay, () => { surec = null; }); surec.unref(); gunluk(`Komut programı açtı: süreç ${surec.pid}, kapı ${kapi}`); } catch (h) { gunluk(`Komut programı açamadı: ${h.message}`); }
    if (!surec || !(await alindi(60_000, () => !surec))) { try { surec?.kill(); } catch { /* zaten kapalı */ } await hazirla(); if (!(await alindi(3000))) birakma(`Program açık değil ve buradan açılamadı. ${AC}`); }
  }
  acikti = true; let sonuc = null, sonMetin = '', sonAn = Date.now(); while (!(sonuc = oku('sonuc'))) { const d = oku('durum'); if (d && d.metin !== sonMetin) { const yuzde = /yüzde (\d+)/.exec(d.metin)?.[1], once = /yüzde (\d+)/.exec(sonMetin)?.[1]; sonAn = Date.now(); if (d.metin !== 'Başladı.' && (!yuzde || !once || Math.floor(yuzde / 20) !== Math.floor(once / 20))) yaz(`... ${d.metin}`); sonMetin = d.metin; } if (Date.now() - sonAn > 200_000) { rmSync(yol('durum'), { force: true }); dur(`Program uzun süredir yanıt vermiyor. İşin bir kısmı yapılmış olabilir, önce bak: ${komutYaz('sirada', process.platform)}\nO da yanıt vermezse: ${AC}`); } await bekle(120); }
  for (const t of ['sonuc', 'durum']) rmSync(yol(t), { force: true }); if (!sonuc.tamam) dur(sonuc.metin); return sonuc;
}

/** Yardımcının yazdığı çizim burada çalışmaz: dosyaları okunur, görünmeyen sayfadaki kapalı kutuya gider, geriye SVG metni gelir. */
async function kutu(is, dosya, kesim) {
  const olmadi = (y) => dur(`${relative(KLASOR, dosya).replaceAll('\\', '/')} ${y.asama === 'ac' ? 'çalışmadı' : 'çizilemedi'}: ${y.metin}${y.yer ? ` (${y.yer})` : ''}`); let paket; try { paket = cizimPaketi({ dosya, klasor: KLASOR, takimli: is !== 'svg' }); } catch (h) { return olmadi({ asama: 'ac', metin: h.message }); }
  const { yollar, ...p } = paket, { veri: y } = await calistir('kutu', {}, [JSON.stringify({ ...p, is, kesim })]); if (y.tamam) return y.veri; if (y.asama === 'ac' && !y.yer) y.yer = yazimYeri(yollar); return olmadi(y);
}
/** "cem", "dosyalar/cem" veya "taslak-1": karakter dosyasının klasörü. */
function karakterKlasoru(v) { const y = [join(YERLER.dosyalar, v), resolve(KLASOR, v)].find((x) => klasorde(x) && existsSync(join(x, 'karakter.mjs'))); return y ?? dur(`Karakterin dosyası yok: dosyalar/${basename(v)}/karakter.mjs. En yakın örneği cizim/ornek klasöründen kopyala ve değiştir.`); }
/** Karakteri dosyasından çizer, denetler ve videoya koyar. */
async function karakterKur(klasor, ad) {
  const kok = relative(KLASOR, klasor).replaceAll('\\', '/'), dosya = join(klasor, 'karakter.mjs'); if (existsSync(join(klasor, 'kol-sablon.png'))) dur(`${kok} klasöründeki kağıtlar resim aracıyla çizilmiş. İki yol aynı karakterde karışmaz. Kodla çizmek için yeni karakter aç: karakter --ad "Adı"`);
  const { yan, satir } = await kutu('yan', dosya);
  const { veri } = await calistir('karakter-ciz', { asama: 'yan' }, [JSON.stringify([`${kok}/boy-yan.png`, yan, satir])]); const l = await kutu('kagit', dosya, veri.kesim);
  const y = await calistir('karakter-ciz', { asama: 'kagit', ...(satir ? { kesim: JSON.stringify(veri.kesim) } : {}) }, [['boy-yan.png', yan], ...l].map(([a, svg]) => JSON.stringify([`${kok}/${a}`, svg]))); yaz(y.metin); return y.veri.suren ? calistir('sirada', {}, []) : calistir('karakter', { set: kok, ...(ad ? { ad } : {}) }, setYollari(kok));
}

const KARAKTER_OKU = (ad) => `${ad.toLocaleUpperCase('tr')}

Bu karakter senin. Resimlerinin arkası boş, istediğin videoda, kapakta veya paylaşımda kullanabilirsin.

karakter-sayfasi.png: bütün duruşları tek sayfada.
Öbür resimler: yürürken, el sallarken, eşya tutarken, gülerken, şaşırırken, kızgınken, üzgünken.

Yapay zekâya bu karakterin yeni bir resmini çizdirirsen karakter-sayfasi.png dosyasını da ver. Yoksa karakter değişebilir.
Arsevan Studio'da onunla yeni bir video yapmak için yapay zekâya şunu yaz: "Karakterim yine ${ad} olsun."
`;

let sonuc; if (komut === 'karakter-ciz' && (ek.length > 1 || /^(dosyalar[\\/])?taslak-\d/i.test(ek[0]))) {
  const l = []; for (const v of ek) { const klasor = karakterKlasoru(v), { yan, satir } = await kutu('yan', join(klasor, 'karakter.mjs')); l.push(JSON.stringify([basename(klasor), yan, satir])); }
  sonuc = await calistir('karakter-ciz', { asama: 'secenek' }, l); sonuc.metin += `\n\nSIRADAKİ İŞ: kişi seçsin.\nResmi kişiye göster ve sor: "Karakterleri çizdim. Hangisi olsun, adı ne olsun?" Cevabını bekle. Sonra: ${komutYaz('karakter --ad "Adı" --taslak <sıra>', process.platform)}  (adda ${windows ? '& | % ^' : '\\ $ `'} varsa yerine boşluk yaz)`;
} else if (komut === 'karakter-ciz') sonuc = await karakterKur(karakterKlasoru(ek[0]));
else if (komut === 'karakter' && s.taslak) { const t = karakterKlasoru(`taslak-${s.taslak}`), y = await calistir(komut, s, []), klasor = join(KLASOR, y.veri.klasor); mkdirSync(klasor, { recursive: true }); copyFileSync(join(t, 'karakter.mjs'), join(klasor, 'karakter.mjs')); yaz(y.metin); sonuc = await karakterKur(klasor, y.veri.ad); }
else if (komut === 'ciz') {
  const l = []; for (const v of ek) { const y = dosya(v), tam = resolve(KLASOR, y); if (/\.svg$/i.test(y)) l.push([y.replace(/svg$/i, 'png'), readFileSync(tam, 'utf8')]); else if (/\.mjs$/i.test(y)) { const c = await kutu('svg', tam); if (c === null) dur(`${y} SVG metni vermiyor. Dosyanın sonuna yaz: export default svg`); l.push([y.replace(/mjs$/i, 'png'), c]); } else dur(`${y} çizilemez. SVG veya .mjs dosyası ver.`); }
  yaz((await calistir('ciz', {}, l.map((x) => JSON.stringify(x)))).metin); sonuc = await calistir('sirada', {}, []);
} else if (komut === 'karakter-klasoru') {
  const { veri } = await calistir(komut, s, ek), ad = String(veri.ad).replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/[. ]+$/, '').trim() || 'Karakterim'; let yer = join(KLASOR, 'karakterler', ad); for (let i = 2; existsSync(yer); i++) yer = join(KLASOR, 'karakterler', `${ad} ${i}`);
  mkdirSync(yer, { recursive: true }); for (const f of veri.dosyalar) renameSync(join(YERLER.calisma, `durus-${f}`), join(yer, f)); renameSync(join(YERLER.calisma, 'durus-sayfasi.png'), join(yer, 'karakter-sayfasi.png'));
  writeFileSync(join(yer, 'OKU.txt'), `\uFEFF${KARAKTER_OKU(ad)}`.replace(/\r?\n/g, '\r\n')); const kok = relative(KLASOR, yer).replaceAll('\\', '/'); sonuc = { metin: `Karakterin klasörü hazır: ${kok}. İçinde ${veri.dosyalar.length} duruş ve karakter-sayfasi.png var.\nKişiye söyle: "Karakterinin resimleri ${kok} klasöründe. Arkaları boş, kapakta veya paylaşımda kullanabilirsin."` };
} else sonuc = await calistir(komut, s, ek);
yaz(`${komut === 'kontrol' ? 'Program hazır: çizim, ses ve video parçaları çalışıyor.\n' : ''}${sonuc.metin}`);
