/** Tarayıcıdan gelen kareleri ve WAV'i tek FFmpeg sürecinde MP4'e çevirir. Kareler sıkıştırılmamış I420 gelir; yedek yolda JPEG'dir. Aynı anda tek video hazırlanır. */
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { basename, join } from 'node:path';
import { ArsHata } from '../src/hatalar.ts';
import { EN_COK_SAHNE, FPS_LER, type Fps, icerikIzi, nesne, type Proje, TASLAK_ID } from '../src/ortak.ts';
import { type KareTuru, olcekMi, OLCEKLER, type Olcu, olcuKur } from '../src/uretim/kare.ts';
import { denetle, type Rapor } from './denetim.ts';
import { diskDoldu, ffmpeg } from './ffmpeg.ts';
import { yerineKoy } from './taslak.ts';

/** Bu süre boyunca kare gelmezse iş durur; kapanan sekme FFmpeg'i açık bırakmaz. */
export const BEKLEME = 90_000;
/** Son kareden sonra FFmpeg'in kapanışı ve denetim için; yavaş bilgisayarda uzun video dakikalar alabilir. */
export const BITIS = 600_000;
const GIRIS: Record<KareTuru, (fps: Fps, o: Olcu) => string[]> = { ham: (fps, { en, boy }) => ['-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', `${en}x${boy}`, '-framerate', String(fps), '-i', 'pipe:0'], jpeg: (fps) => ['-f', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0'] };
/** Renk bilgisi kareye de yazılır; yalnız çıktı ayarına yazılınca FFmpeg aktarım eğrisini "bilinmiyor" bırakıyor ve her oynatıcı kendi tahminini kullanıyor. */
const ETIKET = 'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv';
const SUZGEC: Record<KareTuru, string> = { ham: ETIKET, jpeg: `scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,${ETIKET}` };
/** Kareler artık JPEG'den geçmediği için veryfast, eski medium ayarından kaynağa daha yakın çıkar ve işlemciyi üçte bir çalıştırır. İş parçacığı sınırı, çok çekirdekli bilgisayarda belleği tutar. */
const KODLA = ['-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'animation', '-crf', '16', '-threads', String(Math.min(8, Math.ceil(availableParallelism() * 1.5)))];
/** Bu süredir kare göndermeyen işin sekmesi kapanmış sayılır; yeni video onu beklemez. */
export const TERK = 5_000;
const RENK = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
/** FFmpeg 9.1'in öbür iki AAC yöntemi (nmr, twoloop) kısa sesle sessizlik art arda gelince sonsuza kadar takılabiliyor; fast takılmıyor. */
export const SES_KODU = ['-af', 'aresample=osf=s16:dither_method=triangular', '-c:a', 'aac', '-aac_coder', 'fast', '-b:a', '192k', '-ar', '48000'];
/** Taslağın son videosu. iz: videonun yapıldığı andaki içerik; içerik değişince video eski sayılır. */
export interface SonVideo { id: string; ad: string; rapor: Rapor; iz: string }
/** Dosya adı kahramanın adını taşır. Windows'un kabul etmediği işaretler atılır, Türkçe harfler kalır. Uzun ad harf harf kesilir; yarım kalan emojiyle video indirilemez. */
export function videoAdi(ad: string, an: Date): string { const iki = (n: number) => String(n).padStart(2, '0'), izinli = [...ad.normalize('NFC')].filter((x) => x >= ' ' && !'\\/:*?"<>|'.includes(x)).join('').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, ''), temiz = [...izinli].slice(0, 40).join('').trim(); return `${temiz || 'Videom'} ${an.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} ${iki(an.getHours())}.${iki(an.getMinutes())}.${iki(an.getSeconds())}.mp4`; }
interface Is { id: string; taslak: string; iz: string; /** son karenin geldiği an */ son: number; klasor: string; cikti: string; fps: Fps; olcu: Olcu; tur: KareTuru; kareler: number; gelen: number; /** son paketin FFmpeg'e yazılması */ yazim: Promise<unknown>; kod: ReturnType<typeof ffmpeg> | null; durum: 'bekliyor' | 'suruyor' | 'bitiyor' | 'bitti' | 'iptal'; neden: 'ARS-502' | 'ARS-505' | 'ARS-506'; gozcu: NodeJS.Timeout | undefined }

export class VideoIsleri {
  private is: Is | null = null; private bitenler = new Map<string, string>(); private kok: string; private saat: () => number; /** biten dosyayı yerine koyar; virüs tarayıcısı yeni videoyu tutuyorsa bekler */ private koy: typeof yerineKoy;
  constructor(kok: string, saat: () => number = Date.now, koy: typeof yerineKoy = yerineKoy) { this.kok = kok; this.saat = saat; this.koy = koy; }
  /** Önceki açılıştan kalan yarım işleri temizler. */
  async temizle() { await rm(join(this.kok, 'gecici'), { recursive: true, force: true }).catch(() => undefined); }
  /** Sayfa yenilenince yarım kalan iş yeni videoyu bekletmez: aynı taslağın işi ve terk edilmiş iş düşer. */
  async baslat(p: Proje, fps: unknown, kareler: unknown, tur: unknown = 'jpeg', olcek: unknown = OLCEKLER[0]): Promise<string> {
    if ((tur !== 'ham' && tur !== 'jpeg') || !olcekMi(olcek) || !FPS_LER.includes(fps as Fps) || !Number.isInteger(kareler) || (kareler as number) < 1 || (kareler as number) > 30 * 62 * EN_COK_SAHNE) throw new ArsHata('ARS-501', 'Video ayarları geçersiz.');
    const eski = this.is; if (eski) { if (eski.taslak !== p.id && (eski.durum === 'bitiyor' || this.saat() - eski.son < TERK)) throw new ArsHata('ARS-503'); eski.neden = eski.taslak === p.id ? 'ARS-506' : 'ARS-505'; await this.kapat(eski); if (this.is) throw new ArsHata('ARS-503'); }
    const id = randomBytes(12).toString('hex'), klasor = join(this.kok, 'gecici', id), ad = videoAdi(p.karakter.ad, new Date(this.saat()));
    this.is = { id, taslak: p.id, iz: icerikIzi(p), son: this.saat(), klasor, cikti: join(this.kok, 'taslaklar', p.id, 'videolar', ad), fps: fps as Fps, olcu: olcuKur(olcek), tur, kareler: kareler as number, gelen: 0, yazim: Promise.resolve(), kod: null, durum: 'bekliyor', neden: 'ARS-502', gozcu: undefined };
    try { await mkdir(klasor, { recursive: true }); } catch (h) { this.is = null; throw h; } this.gozle(this.is); return id;
  }
  private bul(id: string): Is { if (!this.is || this.is.id !== id) throw new ArsHata('ARS-502'); return this.is; }
  private gozle(i: Is, sure = BEKLEME) { i.son = this.saat(); clearTimeout(i.gozcu); i.gozcu = setTimeout(() => { i.neden = 'ARS-505'; void this.kapat(i); }, sure); i.gozcu.unref(); }
  async ses(id: string, wav: Buffer) {
    const i = this.bul(id); if (i.durum !== 'bekliyor') throw new ArsHata('ARS-501'); const yol = join(i.klasor, 'ses.wav'); await writeFile(yol, wav); if (this.is !== i) throw new ArsHata(i.neden);
    i.kod = ffmpeg([...GIRIS[i.tur](i.fps, i.olcu), '-i', yol, '-map', '0:v', '-map', '1:a', '-vf', SUZGEC[i.tur], ...KODLA, '-g', String(2 * i.fps), ...RENK,
      ...SES_KODU, '-movflags', '+faststart', join(i.klasor, 'video.mp4')]); i.durum = 'suruyor'; this.gozle(i);
  }
  /** Kareler sırayla gelir; ham biçimde bir istek birkaç kare taşır, sira ilkinin numarasıdır. Dönüş, FFmpeg önceki paketi alınca olur: bu paket yazılırken sıradaki yola çıkar, tarayıcı da önden koşup belleği doldurmaz. */
  async kare(id: string, sira: number, veri: Buffer): Promise<number> {
    const i = this.bul(id); if (i.durum !== 'suruyor' || !i.kod || sira !== i.gelen) throw new ArsHata('ARS-501', 'Kare sırası bozuldu.'); const adet = i.tur === 'ham' ? veri.length / i.olcu.bayt : veri[0] === 0xff && veri[1] === 0xd8 ? 1 : 0; if (!Number.isInteger(adet) || adet < 1 || i.gelen + adet > i.kareler) throw new ArsHata('ARS-501', 'Kare okunamadı.');
    i.gelen += adet; this.gozle(i); const { surec, bitis } = i.kod, boru = surec.stdin!, oldu = () => boru.destroyed || surec.exitCode !== null || surec.signalCode !== null;
    // FFmpeg beklerken ölürse boru bir daha boşalmaz; sürecin bitişi de beklemeyi bitirir
    await i.yazim; if (!oldu() && !boru.write(veri)) { const dur = new AbortController(); i.yazim = Promise.race([once(boru, 'drain', { signal: dur.signal }), bitis]).catch(() => undefined).finally(() => dur.abort()); }
    if (this.is !== i) throw new ArsHata(i.neden); if (oldu()) { if (surec.exitCode === null) surec.kill('SIGKILL'); const h = await bitis.then(() => new Error('FFmpeg erken bitti'), (x: Error) => x); await this.kapat(i); console.error(h.message); throw new ArsHata(diskDoldu(h) ? 'ARS-106' : 'ARS-501'); } return i.gelen;
  }
  async bitir(id: string): Promise<{ rapor: Rapor; ad: string }> {
    const i = this.bul(id); if (i.durum !== 'suruyor' || !i.kod || i.gelen !== i.kareler) { await this.kapat(i); throw new ArsHata('ARS-501', `${i.gelen}/${i.kareler} kare geldi.`); } i.durum = 'bitiyor'; this.gozle(i, BITIS * i.olcu.olcek ** 2);
    try {
      i.kod.surec.stdin!.end(); await i.kod.bitis; const yol = join(i.klasor, 'video.mp4'), rapor = await denetle(yol, { fps: i.fps, kareler: i.kareler, en: i.olcu.en, boy: i.olcu.boy }); if (this.is !== i) throw new ArsHata(i.neden); if (!rapor.gecti) throw new ArsHata('ARS-504', rapor.sorunlar.join(' '));
      await mkdir(join(i.cikti, '..'), { recursive: true }); await this.koy(yol, i.cikti); this.bitenler.set(id, i.cikti); i.durum = 'bitti'; const ad = basename(i.cikti), kayit = join(i.cikti, '..', 'son.json'), yeni = `${kayit}.yeni`;
      await writeFile(yeni, JSON.stringify({ id, ad, rapor, iz: i.iz } satisfies SonVideo)).then(() => this.koy(yeni, kayit)).catch((h: Error) => console.error(`Son video kaydı yazılamadı: ${h.message}`)); return { rapor, ad };
    } catch (h) { if (h instanceof ArsHata) throw h; if (this.is !== i) throw new ArsHata(i.neden); console.error((h as Error).message); throw new ArsHata(diskDoldu(h) ? 'ARS-106' : 'ARS-501'); } finally { await this.kapat(i); }
  }
  async iptal(id: string) { const i = this.is; if (i?.id === id) await this.kapat(i); }
  cikti(id: string): string { const y = this.bitenler.get(id); if (!y) throw new ArsHata('ARS-201', 'Bu video artık listede değil.'); return y; }
  /** Taslağın son videosu; program kapanıp açılınca da bulunur. Dosyası silinmişse boş döner. */
  async sonVideo(taslak: string): Promise<SonVideo | null> {
    if (!TASLAK_ID.test(taslak)) throw new ArsHata('ARS-201'); const k = join(this.kok, 'taslaklar', taslak, 'videolar');
    try { const v = nesne(JSON.parse(await readFile(join(k, 'son.json'), 'utf8'))) as unknown as SonVideo; if (typeof v.id !== 'string' || typeof v.ad !== 'string' || basename(v.ad) !== v.ad || !v.ad.endsWith('.mp4')) return null; await access(join(k, v.ad)); this.bitenler.set(v.id, join(k, v.ad)); return v; } catch { return null; }
  }
  get mesgul() { return !!this.is; }
  private async kapat(i: Is) {
    clearTimeout(i.gozcu); if (this.is === i) this.is = null; if (i.durum !== 'bitti') i.durum = 'iptal'; if (i.kod && i.kod.surec.exitCode === null) { i.kod.surec.kill('SIGKILL'); /* Linux'ta FFmpeg, girişi açıkken yumuşak kapatma isteğini bekletir ve hiç kapanmaz */ await i.kod.bitis.catch(() => undefined); }
    await rm(i.klasor, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch((h: Error) => console.error(`Geçici klasör silinemedi: ${h.message}`));
  }
}
