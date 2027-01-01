/**
 * Komut satırından gelen işler. studio.mjs işi "parcalar/isler" klasörüne dosya olarak bırakır, buradaki sıra alır, görünmeyen bir tarayıcı sayfası yapar.
 * Böylece ağı kapalı ve yalnız bu klasöre yazabilen bir ajan da ekrandakiyle aynı kodla video çıkarır.
 */
import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { edgeOnce, kalaniKapat, sayfaAc } from '../acilis/tarayici.mjs';
import { ArsHata } from '../src/hatalar.ts';
import { komut as komutYaz } from '../src/ajan/metin.ts';
import { SABLONLAR } from '../src/ajan/sablon.ts';
import { DENETIM_DOSYASI, type Dosya, KARAKTER_DOSYASI } from '../src/ajan/sirada.ts';
import { DOSYALAR, KOL_KAGIDI } from '../src/kukla/kaynak.ts';
import { nesne, TASLAK_ID } from '../src/ortak.ts';
import { SECENEK_DOSYASI } from './adim.ts';
import type { Canli } from './canli.ts';
import { oku } from './ffmpeg.ts';
import { dosyaListesi, ISLER, klasorde, KLASOR, kopyala, YERLER } from './klasor.ts';
import { sahneAdlari } from './sahne.ts';
import { yerineKoy } from './taslak.ts';

/** Komutun seçenekleri: "--ad değer" ikilileri ve seçeneksiz sözler. */
export type Secenekler = Record<string, string | true>;
export interface AjanIsi { id: string; komut: string; s: Secenekler; ek: string[]; /** açık taslak; yoksa boş */ taslak: string; /** komutlar arasında saklanan bilgi */ hafiza: Record<string, unknown>; /** sahneler klasöründeki adlar */ sahneler: string[]; /** kişinin "dosyalar" klasörü, iş başlarken */ dosyalar: Dosya[]; /** programın çalıştığı sistem (process.platform); sayfa komutları buna göre yazar */ sistem: string }
export interface AjanSonucu { tamam: boolean; metin: string; taslak?: string; hafiza?: Record<string, unknown>; /** biten video; klasöre kopyalanır */ video?: { yol: string; ad: string }; /** kişi bu videoyu görsün */ ac?: boolean; /** komut girişinin sonraki adımda kullanacağı bilgi */ veri?: Record<string, unknown>; /** internete ulaşılamadı: programı komut açtıysa kapanır, kişi çift tıklayınca interneti olan program açılır */ kapan?: boolean }
interface Is { is: AjanIsi; idler: string[]; imza: string; bitir: (s: AjanSonucu) => void; son: number; /** açık taslağı okundu, sayfaya verilebilir */ hazir: boolean; verildi: boolean; /** bu işte videoya konan karakterin klasörü */ konan: string }

/** İş yapılırken sayfadan bu süre haber gelmezse sayfa kapanmış sayılır (ms). */
const SESSIZ = 120_000, /** son işten sonra görünmeyen sayfa bu kadar açık kalır; art arda gelen komut yeniden açılmasını beklemez */ BOS = 120_000, /** kapanan tarayıcı en çok bu kadar beklenir */ KAPANIS = 5000, ACILIS = 20_000, YOKLA = 150, /** Edge ve Chrome'un "bu profil başka süreçte açık" kodu */ PROFIL_DOLU = 21;
/** Firefox bu ayarları komut satırından almaz, profilindeki user.js'den okur: ses düğmeye basmadan başlar ama duyulmaz, arka plandaki sayfa yavaşlamaz, ilk açılış ve güncelleme sayfaları çıkmaz. */
const FIREFOX_AYARLARI = Object.entries({ 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0, 'media.volume_scale': '0.0', 'dom.min_background_timeout_value': 4, 'dom.timeout.enable_budget_timer_throttling': false, 'browser.shell.checkDefaultBrowser': false, 'browser.aboutwelcome.enabled': false, 'browser.startup.homepage_override.mstone': 'ignore', 'datareporting.policy.dataSubmissionEnabled': false, 'app.update.auto': false, 'zen.welcome-screen.seen': true }).map(([ad, v]) => `user_pref(${JSON.stringify(ad)}, ${JSON.stringify(v)});\n`).join('');

/** Programın karakterin klasörüne yazdığı dosyalar. */
const KARAKTER_DOSYALARI: readonly string[] = [...Object.values(SABLONLAR), DENETIM_DOSYASI, 'kukla.json'];
/** "karakter-ciz" komutunun karakterin dosyasından çıkardığı kağıtlar. */
const KAGITLAR: readonly string[] = [...Object.values(DOSYALAR), KOL_KAGIDI];

export class Ajan {
  private port: number; private bekleyen: Is[] = []; private suren: Is | null = null; private isteyen: ((i: AjanIsi | null) => void) | null = null; private tarayici: ChildProcess | null = null; private geldi = 0; private bakiyor = false; private bosSayaci: NodeJS.Timeout | undefined; /** kapanmakta olan tarayıcı; bitmeden yenisi açılmaz, son istekleri iş almaz */ private kapanis: Promise<void> | null = null; /** en son istek veya işin anı */ son = Date.now(); /** yapay zekânın son komutunun anı; program açıldığından beri hiç gelmediyse 0 */ komutAn = 0;
  private isler: string; private hafizaYolu: string; private canli: Canli | null; private saat: () => number; private sistem: string;
  constructor(port: number, isler: string = ISLER, canli: Canli | null = null, saat: () => number = Date.now, sistem: string = process.platform) { this.port = port; this.isler = isler; this.canli = canli; this.saat = saat; this.sistem = sistem; this.hafizaYolu = join(isler, '..', 'ajan.json'); }
  /** Süren iş bir klasördeki karakteri videoya koyduysa o klasör; yoksa boş. */
  get setKlasoru(): string { return this.suren?.konan ?? ''; }
  get mesgul() { return !!this.suren || this.bekleyen.length > 0; }

  /** Klasörü dinlemeye başlar. Önceki açılıştan kalan cevap ve istek dosyaları bu programındır, silinir. */
  async basla() {
    await mkdir(this.isler, { recursive: true }); for (const a of await readdir(this.isler)) if (/^(alinan|durum|sonuc)-[0-9a-f]{16}\.json(\.yeni)?$/.test(a)) await rm(join(this.isler, a), { force: true }).catch(() => undefined);
    for (const a of await readdir(join(this.isler, '..'))) if (/^isci-[0-9a-f]{6}$/.test(a)) await rm(join(this.isler, '..', a), { recursive: true, force: true }).catch(() => undefined);
    setInterval(() => { if (!this.bakiyor) { this.bakiyor = true; void this.bak().catch((h: Error) => console.error(`İş klasörü okunamadı: ${h.message}`)).finally(() => { this.bakiyor = false; }); } }, YOKLA).unref();
    process.on('exit', () => this.tarayici?.kill());
  }
  private yaz = async (ad: string, v: unknown) => { const y = join(this.isler, ad); await writeFile(`${y}.yeni`, JSON.stringify(v)); await yerineKoy(`${y}.yeni`, y); };
  private async bak() {
    for (const a of await readdir(this.isler)) {
      const id = /^istek-([0-9a-f]{16})\.json$/.exec(a)?.[1]; if (!id) continue; const alinan = join(this.isler, `alinan-${id}.json`); try { await rename(join(this.isler, a), alinan); } catch { continue; }   // adı değiştiren alır; iki program aynı işi yapmaz
      this.son = Date.now(); void this.al(id, nesne(JSON.parse(await readFile(alinan, 'utf8')))).catch(async (h: Error) => { if (!(h instanceof ArsHata)) console.error(`Komut: ${h.message}`); return { tamam: false, metin: h.message } satisfies AjanSonucu; }).then((s) => this.yaz(`sonuc-${id}.json`, s)).then(() => rm(alinan, { force: true })).catch((h: Error) => console.error(`Komutun cevabı yazılamadı: ${h.message}`));
    }
    if (this.suren?.verildi && Date.now() - this.suren.son > SESSIZ) { this.kapat(); this.suren.bitir({ tamam: false, metin: `Görünmeyen sayfa yanıt vermedi. İşin bir kısmı yapılmış olabilir, önce bak: ${komutYaz('sirada', this.sistem)}` }); }
  }
  /** Komutların sakladığı bilgi. */
  async hafizaOku(): Promise<{ taslak: string; hafiza: Record<string, unknown> }> { const x = nesne(await readFile(this.hafizaYolu, 'utf8').then(JSON.parse).catch(() => ({}))); return { taslak: typeof x.taslak === 'string' && TASLAK_ID.test(x.taslak) ? x.taslak : '', hafiza: nesne(x.hafiza) }; }
  private async hafizaYaz(v: { taslak: string; hafiza: Record<string, unknown> }) { await writeFile(`${this.hafizaYolu}.yeni`, JSON.stringify(v, null, 2)); await yerineKoy(`${this.hafizaYolu}.yeni`, this.hafizaYolu); }

  private kayit: Promise<unknown> = Promise.resolve();
  /** Saklanan bilgiyi değiştirir. Komutun sonucu ile ekrandaki geçiş birbirinin üstüne yazmaz, sıraya girer. */
  private hafizaDegis(is: (v: { taslak: string; hafiza: Record<string, unknown> }) => { taslak: string; hafiza: Record<string, unknown> }): Promise<string> { const y = this.kayit.catch(() => undefined).then(async () => { const v = is(await this.hafizaOku()); await this.hafizaYaz(v); return v.taslak; }); this.kayit = y; return y; }
  /** Kişi ekranda bu videoyu açtı; sonraki komutlar onda çalışır. bos: video yeni açıldı, klasörde duran eski resimler onun sayılmaz. */
  async gec(taslak: string, bos: boolean): Promise<void> { await this.hafizaDegis((v) => (v.taslak === taslak ? v : { taslak, hafiza: { ...v.hafiza, gecti: taslak, ...(bos ? { acildi: { an: this.saat(), taslak } } : {}) } })); }

  /** Aynı komut zaten sürüyorsa ikincisi yeni iş açmaz, aynı sonucu bekler: kesilen komut yeniden yazılınca iş baştan başlamaz. */
  al(id: string, x: Record<string, unknown>): Promise<AjanSonucu> {
    this.komutAn = this.saat(); this.canli?.yolla({ tur: 'ajan' });
    const komut = String(x.komut ?? ''), s = nesne(x.s) as Secenekler, ek = Array.isArray(x.ek) ? x.ek.map(String) : [], imza = JSON.stringify([komut, s, ek]), ayni = [this.suren, ...this.bekleyen].find((i) => i?.imza === imza && komut === 'video');
    return new Promise((r) => { if (ayni) { const b = ayni.bitir; ayni.idler.push(id); ayni.bitir = (v) => { b(v); r(v); }; void this.yaz(`durum-${id}.json`, { metin: 'Bu iş zaten sürüyor, bitmesini bekliyorum.' }); return; } this.bekleyen.push({ is: { id, komut, s, ek, taslak: '', hafiza: {}, sahneler: [], dosyalar: [], sistem: this.sistem }, idler: [id], imza, bitir: r, son: Date.now(), hazir: false, verildi: false, konan: '' }); void this.siradaki(); });
  }
  private async siradaki(): Promise<void> {
    if (this.suren) return; const i = this.bekleyen.shift(); if (!i) return; this.suren = i; clearTimeout(this.bosSayaci); const bitir = i.bitir; let bitti = false;
    i.bitir = (s) => { if (bitti) return; bitti = true; if (this.suren === i) this.suren = null; this.son = Date.now(); bitir(s); void this.siradaki(); if (!this.mesgul) { this.bosSayaci = setTimeout(() => { if (!this.mesgul) this.kapat(); }, BOS); this.bosSayaci.unref(); } };
    try { Object.assign(i.is, await this.hafizaOku(), { sahneler: await sahneAdlari(YERLER.sahneler), dosyalar: await dosyaListesi() }); i.hazir = true; await this.sayfaBekle(); this.ver(); } catch (h) { i.bitir({ tamam: false, metin: (h as Error).message }); }
  }
  /** İşi bekleyen sayfaya verir. Sayfa, önceki işin bıraktığı taslak okunmadan sorarsa iş biraz sonra verilir; yoksa yanlış videoda çalışırdı. */
  private ver() { const i = this.suren, r = this.isteyen; if (!i?.hazir || i.verildi || !r) return; this.isteyen = null; i.verildi = true; i.son = Date.now(); r(i.is); }

  /** Konuk kipi: Edge, yeni profilde Windows hesabıyla kendiliğinden oturum açar; konukta açmaz.
   * Görünmeyen sayfa açık değilse açar. Önce Edge, olmazsa Chrome; macOS ve Linux'ta ikisi ve Chromium yoksa Firefox. Görünmez kipte açılamayan bilgisayarda küçük bir pencere açılır. */
  private async sayfaBekle() {
    const geldi = () => !!this.isteyen || !!this.suren?.verildi;   // sayfa sorduğu anda işi alır, o yüzden beklerken görünmeyebilir
    if (geldi()) return; if (this.tarayici && Date.now() - this.geldi < 40_000) { const bas = Date.now(); while (!geldi() && Date.now() - bas < 5000) await new Promise((r) => setTimeout(r, 50)); if (geldi()) return; } this.kapat();
    const adres = `http://127.0.0.1:${this.port}/?isci=1`, ana = join(this.isler, '..', 'isci'), kayit = join(this.isler, '..', 'isci.json'), ortak = ['--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--guest', '--disable-features=msForceBrowserSignIn,msImplicitSignin', '--edge-skip-compat-layer-relaunch', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--autoplay-policy=no-user-gesture-required', '--mute-audio'], l = edgeOnce(); if (!l.length) throw new Error(this.sistem === 'win32' ? 'Bilgisayarda Edge veya Chrome bulunamadı. Microsoft Edge kur, sonra komutu yeniden çalıştır.' : 'Bilgisayarda Chrome, Edge, Chromium veya Firefox bulunamadı. Google Chrome kur, sonra komutu yeniden çalıştır.');
    // Program birden kapandıysa eski tarayıcısı profili bırakmamış olabilir. O kapatılır, ikinci tur ayrı profille açılır
    profiller: for (const profil of [ana, `${ana}-${randomBytes(3).toString('hex')}`]) { if (profil !== ana) { const e = nesne(await readFile(kayit, 'utf8').then(JSON.parse).catch(() => ({}))); if (kalaniKapat(Number(e.tarayici), Number(e.program), ana)) console.error('Önceki açılıştan kalan görünmeyen sayfa kapatıldı.'); } for (const args of [['--headless=new', adres], ['--window-size=420,320', `--app=${adres}`]]) for (const { ad, yol, firefox } of l) {
      await this.kapanis; if (firefox) { await mkdir(profil, { recursive: true }); await writeFile(join(profil, 'user.js'), FIREFOX_AYARLARI); }
      const c = spawn(yol, firefox ? ['--no-remote', '--profile', profil, ...(args[0] === '--headless=new' ? ['--headless'] : []), adres] : [`--user-data-dir=${profil}`, ...ortak, ...args], { stdio: 'ignore', cwd: this.sistem === 'win32' ? process.env.SystemRoot : undefined, windowsHide: true }); let hata = ''; c.on('error', (h) => { hata = h.message; }); this.tarayici = c; const bas = Date.now(); while (!geldi() && !hata && c.exitCode === null && !c.signalCode && Date.now() - bas < ACILIS) await new Promise((r) => setTimeout(r, 50));
      if (geldi()) { if (profil === ana) await writeFile(kayit, JSON.stringify({ tarayici: c.pid, program: process.pid })).catch(() => undefined); else c.once('exit', () => { void rm(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => undefined); }); return; }
      console.error(`Görünmeyen sayfa açılamadı: ${ad} ${args[0]} ${hata || (c.exitCode ?? c.signalCode ?? 'yanıt yok')}`); this.kapat(); if (c.exitCode === (firefox ? 0 : PROFIL_DOLU)) continue profiller;   // Firefox profili dolu bulunca 0 koduyla çıkar
    } }
    // Komutun açtığı kopya tarayıcı açamıyorsa kapanır; yoksa kişinin çift tıklaması yine bu kopyaya bağlanır
    const komutla = process.env.ARSEVAN_AJAN === '1', w = this.sistem === 'win32', pencere = w ? 'siyah pencereyi' : 'terminal penceresini'; if (komutla) this.bosaKapan(); throw new Error(`Program görünmeyen sayfasını açamadı. Kişiden ${komutla ? '' : `${pencere} kapatmasını, sonra `}${w ? 'Arsevan-Studio dosyasına bir kez çift tıklamasını' : 'bu klasörde bir kez npm start çalıştırmasını'} ve ${pencere} açık bırakmasını iste, sonra komutu yeniden çalıştır.`);
  }
  /** Cevap yazıldıktan sonra program kapanır. */
  private bosaKapan() { setTimeout(() => { if (!this.mesgul) process.exit(0); }, 1000); }
  private kapat() {
    this.isteyen = null; const t = this.tarayici; this.tarayici = null; if (!t || t.exitCode !== null || t.signalCode) return;
    const k: Promise<void> = new Promise<void>((r) => { const z = setTimeout(r, KAPANIS); t.once('exit', () => { clearTimeout(z); r(); }); }).then(() => { if (this.kapanis === k) this.kapanis = null; }); this.kapanis = k; t.kill();
  }

  /** Sayfanın sıradaki işi istemesi. İş yoksa 25 saniye bekletilir, sayfa yeniden sorar. */
  iste(kapandi: AbortSignal): Promise<AjanIsi | null> {
    if (this.kapanis) return Promise.resolve(null); this.geldi = Date.now(); this.isteyen?.(null); return new Promise((r) => { const son = (i: AjanIsi | null) => { clearTimeout(z); this.geldi = Date.now(); if (this.isteyen === son) this.isteyen = null; r(i); }, z = setTimeout(() => son(null), 25_000); z.unref(); kapandi.addEventListener('abort', () => son(null)); this.isteyen = son; this.ver(); });
  }
  private isi(id: unknown): Is { const i = this.suren; if (!i || i.is.id !== id) throw new ArsHata('ARS-104', 'Bu iş artık sürmüyor.'); i.son = this.geldi = Date.now(); return i; }
  async ilerle(g: Record<string, unknown>) { const i = this.isi(g.id); if (typeof g.konan === 'string') i.konan = g.konan; for (const id of i.idler) await this.yaz(`durum-${id}.json`, { metin: String(g.metin).slice(0, 300) }).catch(() => undefined); }
  async sonuc(g: Record<string, unknown>) {
    const i = this.isi(g.id), s = nesne(g.s) as unknown as AjanSonucu; let metin = String(s.metin ?? '');
    try {
      const isin = typeof s.taslak === 'string' && TASLAK_ID.test(s.taslak) ? s.taslak : i.is.taslak; let ayrildi = false;   // iş sürerken kişi başka videoya geçtiyse sonuç onu geri almaz
      const yeni = await this.hafizaDegis(({ taslak, hafiza }) => { ayrildi = taslak !== i.is.taslak && taslak !== isin; const { gecti: _, ...h } = s.hafiza ? nesne(s.hafiza) : hafiza; return ayrildi ? { taslak, hafiza: { ...h, gecti: taslak, ...(hafiza.acildi ? { acildi: hafiza.acildi } : {}) } } : { taslak: isin, hafiza: h }; });
      if (i.is.taslak && i.is.hafiza.gecti === i.is.taslak) metin = `Kişi ekranda bu videoya geçti, komut bu videoda çalıştı.\n${metin}`; if (ayrildi) metin = `${metin}\nBu iş sürerken kişi ekranda başka bir videoya geçti. Sonraki komutlar o videoda çalışır. Önce: ${komutYaz('sirada', this.sistem)}`;
      if (s.video) metin = `${await this.videoAl(s.video)}\n${metin}`; if (s.ac) metin = `${metin}\n${await this.goster(yeni).catch((h: Error) => `Ekran açılamadı (${h.message}). Kişi ${this.sistem === 'win32' ? 'Arsevan-Studio dosyasına çift tıklasın' : 'bu klasörde npm start çalıştırsın'}.`)}`;
      i.bitir({ tamam: s.tamam === true, metin, ...(s.veri ? { veri: nesne(s.veri) } : {}) }); if (s.kapan && process.env.ARSEVAN_AJAN === '1') this.bosaKapan();
    } catch (h) { i.bitir({ tamam: false, metin: `${(h as Error).message}${s.tamam === true ? '\nKomutun yaptığı:' : ''}\n${metin}` }); }
  }
  /** Açık sekme varsa o geçer; yoksa kişinin tarayıcısında bir sekme açılır. */
  private async goster(taslak: string): Promise<string> {
    if (await this.canli?.acikMi(true)) { this.canli!.yolla({ tur: 'ac', taslak }); return 'Kişinin açık sekmesi bu ekrana geçti, yeni sekme açılmadı.'; }
    sayfaAc(`http://127.0.0.1:${this.port}/#${taslak}`); return 'Kişinin tarayıcısında bir sekme açıldı.';
  }
  /** Videoyu kişinin klasörüne kopyalar, MP4'ün kendisinden kontrol karelerini çıkarır. */
  private async videoAl(v: { yol: string; ad: string }): Promise<string> {
    const ad = basename(v.ad), hedef = join(YERLER.videolar, ad), kareler = join(YERLER.calisma, 'video-kareleri.png'); await mkdir(YERLER.videolar, { recursive: true }); await mkdir(YERLER.calisma, { recursive: true });
    try { await copyFile(v.yol, hedef); } catch (h) { throw new Error(`Video yapıldı, "videolar" klasörüne konamadı: ${(h as Error).message}\nVideo açıksa kapatılsın, sonra aynı komutu yeniden çalıştır. Video baştan yapılmaz.`); }
    try { return await this.kareCikar(ad, hedef, kareler); } catch (h) { return `Video hazır: videolar/${ad}. Yalnız kontrol kareleri çıkarılamadı: ${(h as Error).message}\nVideoyu yeniden yapma. Karelere bakmak için: ${komutYaz('kareler', this.sistem)}`; }
  }
  private async kareCikar(ad: string, hedef: string, kareler: string): Promise<string> {
    const sure = Number((await oku('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', hedef])).trim()) || 1, adet = 15; await oku('ffmpeg', ['-y', '-v', 'error', '-i', hedef, '-vf', `fps=${adet}/${sure.toFixed(3)}:round=near,scale=270:-2:flags=lanczos,tile=5x3:padding=6:color=white`, '-frames:v', '1', kareler]);
    return `Video hazır: videolar/${ad}, ${sure.toFixed(1)} saniye.\nMP4'ten alınan 15 kare: calisma/video-kareleri.png. Aç ve bak.`;
  }
  /** Sayfanın proje klasöründen okuduğu dosya. */
  dosya(yol: string): string { const y = klasorde(yol); if (!y || /^(parcalar|program)([\\/]|$)/i.test(y.slice(KLASOR.length + 1))) throw new ArsHata('ARS-204', 'Dosya bu klasörün içinde olmalı.'); return y; }
  /**
   * Kontrol resmi "calisma" klasörüne, şablon ve denetim sonucu karakterin klasörüne yazılır. Kodla çizilen resim, çizim dosyasının yanına aynı adla yazılır.
   * Çizim dosyası olmayan resim kişinindir, üstüne yazılmaz. Çizim dosyası olan ama bu programın yazmadığı resmin kopyası önce "dosyalar/eski" klasörüne konur.
   */
  private yazdigim = new Map<string, number>();
  async resimYaz(ad: string, b: Buffer) {
    const m = /^dosyalar\/([^/\\]+\/)?([^/\\]+)$/.exec(ad); let y = join(YERLER.calisma, ad); if (!m) { if (basename(ad) !== ad || extname(ad) !== '.png') throw new ArsHata('ARS-204'); }
    else { const [, alt, dosya] = m, var_ = (x: string) => stat(x).then((s) => s.isFile(), () => false); y = klasorde(ad); if (!y || (!(alt && KARAKTER_DOSYALARI.includes(dosya!)) && !(extname(dosya!) === '.png' && ((alt && KAGITLAR.includes(dosya!) && (await var_(join(dirname(y), KARAKTER_DOSYASI)))) || (await var_(y.replace(/png$/, 'svg'))) || (await var_(y.replace(/png$/, 'mjs'))))))) throw new ArsHata('ARS-204'); }
    const an = (x: string) => stat(x).then((s) => s.mtimeMs, () => 0), eski = await an(y); const karakterin = !!m && (KAGITLAR.includes(m[2]!) || KARAKTER_DOSYALARI.includes(m[2]!)); /* denetim sonucu varsa klasörü bu program doldurmuştur */ if (m && eski && this.yazdigim.get(y) !== eski && !(karakterin && (await an(join(dirname(y), DENETIM_DOSYASI))))) kopyala(y, join(YERLER.dosyalar, 'eski'));
    await mkdir(dirname(y), { recursive: true }); const g = `${y}.${randomBytes(3).toString('hex')}`; await writeFile(g, b); await yerineKoy(g, y); this.yazdigim.set(y, await an(y)); if (ad === SECENEK_DOSYASI) this.canli?.yolla({ tur: 'adim' });   // açık sayfa taslakları kendisi göstersin
  }
}
