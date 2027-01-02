/** Yerel sunucuya giden istekler. */
import { ArsHata, type HataKodu, hataKoduMu } from './hatalar.ts';
import type { GeminiIstegi } from './gemini.ts';
import type { KuklaAyari } from './kukla/tur.ts';
import type { Fps, Proje } from './ortak.ts';
import type { KareTuru, Olcek } from './uretim/kare.ts';
import type { AdimDurumu } from './adim.ts';
import type { AjanIsi } from '../sunucu/ajan.ts';
import type { Rapor } from '../sunucu/denetim.ts';
import type { KarakterOzeti } from '../sunucu/karakter.ts';
import type { TaslakOzeti } from '../sunucu/taslak.ts';
import type { SonVideo } from '../sunucu/video.ts';
import type { SurumDurumu } from '../sunucu/guncelle.ts';
import type { YaziDurumu } from '../sunucu/yazi.ts';
import type { ChatgptDurumu } from '../sunucu/baglanti/chatgpt.ts';
import type { ServisDurumu } from '../sunucu/baglanti/servisler.ts';
import type { SohbetDurumu } from '../sunucu/yardimci/tur.ts';
import type { HaritaParcasi } from './ses/harita.ts';
import type { Kelime } from './ses/kelime.ts';
export type { KarakterOzeti, Rapor, SonVideo, SurumDurumu, TaslakOzeti, YaziDurumu };
/** Bu sekmenin adı. Sunucu, eski kalan sekmenin yeni kaydın üstüne yazmasını bununla önler. */
export const SEKME = crypto.randomUUID();

/** Programın çalıştığı sistem (process.platform). Sayfayla birlikte gelir, program kapanınca da bilinir. */
export const SISTEM = document.querySelector<HTMLMetaElement>('meta[name=sistem]')?.content ?? 'win32';
let belirtec = document.querySelector<HTMLMetaElement>('meta[name=belirtec]')?.content ?? '';
/** Program yeniden açıldıysa belirteç değişir; sayfa yenilenmeden yenisi alınır, yazılanlar kaybolmaz. */
async function belirtecYenile(): Promise<boolean> { const m = /name="belirtec" content="([0-9a-f]+)"/.exec(await fetch('/').then((y) => y.text(), () => ''))?.[1]; if (!m || m === belirtec) return false; belirtec = m; return true; }
/** Sunucudan gelen veya bir kez bildirilen hatalar */
const bilinen = new WeakSet<object>();
/** Yalnız sayfada oluşan hata da SORUN-RAPORU.txt dosyasına düşsün. Yalnız kod gider; yazılan metin ve dosya adı gitmez. */
export function hataBildir(x: unknown, kod: HataKodu): void { if (typeof x !== 'object' || !x || bilinen.has(x)) return; bilinen.add(x); void iste('hata', 'POST', { kod }).catch(() => undefined); }
async function iste(yol: string, metot = 'GET', govde?: unknown, ek: RequestInit = {}, ilk = true): Promise<Response> {
  const ham = govde instanceof Blob || govde instanceof Uint8Array; let y: Response;
  try { y = await fetch(`/api/${yol}`, { method: metot, headers: { 'X-Arsevan-Belirtec': belirtec, ...(govde === undefined || ham ? {} : { 'Content-Type': 'application/json' }) }, body: govde === undefined ? null : ham ? (govde as BodyInit) : JSON.stringify(govde), ...ek }); } catch (h) { if (ek.signal?.aborted) throw h; const e = new ArsHata('ARS-105'); bilinen.add(e); throw e; }
  if (y.ok) return y; if (y.status === 403 && ilk && (await belirtecYenile())) return iste(yol, metot, govde, ek, false); throw sunucuHatasi(y.status, await y.text().catch(() => ''));
}
/** Sunucunun hata yanıtını ekrandaki hataya çevirir. durum 0 ise sunucuya ulaşılamamıştır. */
export function sunucuHatasi(durum: number, govde: string): ArsHata { let v = null as { kod?: unknown; ayrinti?: unknown } | null; try { v = JSON.parse(govde) as typeof v; } catch { /* yanıt boş veya yarım */ } const e = new ArsHata(hataKoduMu(v?.kod) ? v.kod : durum === 404 ? 'ARS-201' : 'ARS-105', typeof v?.ayrinti === 'string' ? v.ayrinti : ''); bilinen.add(e); return e; }
const js = async <T>(y: Promise<Response>) => (await y).json() as Promise<T>;
export const dosyaAdresi = (id: string, ad: string) => `/api/taslak/${id}/dosya/${ad}`;
export const api = {
  durum: () => js<{ ffmpeg: boolean; gemini: boolean; /** programın klasörü */ yol?: string; /** yapay zekânın son komutunun anı; gelmediyse 0 */ ajanAn: number }>(iste('durum')), taslaklar: () => js<TaslakOzeti[]>(iste('taslak')), yarat: () => js<Proje>(iste('taslak', 'POST', {})), ac: (id: string) => js<Proje>(iste(`taslak/${id}`)),
  kaydet: (p: Proje, sonAn = false) => js<{ guncel: string }>(iste(`taslak/${p.id}?sekme=${SEKME}`, 'PUT', p, { keepalive: sonAn })), sonVideo: async (id: string) => (await js<{ video: SonVideo | null }>(iste(`taslak/${id}/video`))).video, dosyaYaz: (id: string, ad: string, b: Blob | Uint8Array) => iste(`taslak/${id}/dosya/${ad}`, 'PUT', b), dosya: async (id: string, ad: string) => (await iste(`taslak/${id}/dosya/${ad}`)).blob(),
  sesTemizle: (id: string, ad: string, dur?: AbortSignal) => js<{ dosya: string; sureMs: number; harita: HaritaParcasi[] }>(iste(`taslak/${id}/temizle/${ad}`, 'POST', undefined, dur ? { signal: dur } : {})), sesDok: async (id: string, ad: string, dur: AbortSignal) => (await js<{ kelimeler: Kelime[] }>(iste(`taslak/${id}/yazi/${ad}`, 'POST', undefined, { signal: dur }))).kelimeler,
  /** Sıradaki adım; taslak boşsa yeni video içindir. kukla: karakter parça kağıtlarından oynuyor; hazır kahramanda bunu yalnız sayfa bilir. */ adim: (taslak: string, kukla: boolean) => js<AdimDurumu>(iste(`adim/${taslak}?kukla=${+kukla}`)),
  /** Kişi var olan bir videoya geçti; yapay zekâ da onunla çalışır. */ gec: (id: string) => iste(`taslak/${id}/gec`, 'POST'),
  videoyuGoster: (taslak: string) => iste(`taslak/${taslak}/klasor`, 'POST'), karakterler: () => js<KarakterOzeti[]>(iste('karakter')), karakterYaz: (id: string, g: { ad?: string; ayar?: KuklaAyari }) => iste(`karakter/${id}`, 'PUT', g), karakterVideo: (id: string) => js<Proje>(iste(`karakter/${id}/video`, 'POST')), karakterKoy: (id: string, taslak: string) => js<Pick<KarakterOzeti, 'ad' | 'ayar' | 'klasor' | 'cizim'>>(iste(`karakter/${id}/koy/${taslak}`, 'POST')), karakterKlasoru: (id: string) => iste(`karakter/${id}/klasor`, 'POST'), karakterDosya: async (id: string, ad: string) => (await iste(`karakter/${id}/dosya/${ad}`)).blob(),
  surum: () => js<SurumDurumu>(iste('surum')), surumIndir: () => js<SurumDurumu>(iste('surum/indir', 'POST')), surumKur: () => iste('surum/kur', 'POST'), /** Program kapanıp yeniden açıldı mı; açılana kadar false döner. */ yenidenAcildi: belirtecYenile,
  yaziDurumu: () => js<YaziDurumu>(iste('yazi')), yaziIndir: () => js<YaziDurumu>(iste('yazi/indir', 'POST')), yaziDur: () => iste('yazi/dur', 'POST'),
  videoBaslat: (taslak: string, fps: Fps, kareler: number, tur: KareTuru, olcek: Olcek) => js<{ id: string }>(iste('video', 'POST', { taslak, fps, kareler, tur, olcek })), videoSes: (id: string, wav: Uint8Array) => iste(`video/${id}/ses`, 'PUT', wav), videoKare: (id: string, sira: number, b: Blob) => iste(`video/${id}/kare?sira=${sira}`, 'POST', b),
  /** Kareyi kendi yollayan işçi için adres ve başlıklar. */ kareIstegi: (id: string, sira: number) => ({ adres: `/api/video/${id}/kare?sira=${sira}`, basliklar: { 'X-Arsevan-Belirtec': belirtec } }),
  videoBitir: (id: string) => js<{ rapor: Rapor; ad: string }>(iste(`video/${id}/bitir`, 'POST')), videoIptal: (id: string, sonAn = false) => iste(`video/${id}/iptal`, 'POST', undefined, { keepalive: sonAn }),
  ajan: (is: 'ilerleme' | 'sonuc' | 'degisti', g: unknown) => iste(`ajan/${is}`, 'POST', g), ajanIsi: () => js<{ is: AjanIsi | null }>(iste('ajan/is', 'POST')), ajanDosya: (yol: string) => iste(`ajan/dosya?yol=${encodeURIComponent(yol)}`), ajanResim: (ad: string, b: Blob) => iste(`ajan/resim?ad=${ad}`, 'PUT', b),
  baglantilar: () => js<{ chatgpt: ChatgptDurumu; servisler: ServisDurumu[]; /** programın çalıştığı sistem (process.platform) */ sistem: string; /** görünmeyen sayfayı açacak tarayıcı kurulu mu */ tarayici?: boolean }>(iste('baglanti')), /** adres: kişinin giriş yapacağı sayfa; boşsa giriş gerekmedi */ bagla: (id: string) => js<{ adres: string }>(iste(`baglanti/${id}/bagla`, 'POST')), kes: (id: string) => js<{ kapandi?: boolean }>(iste(`baglanti/${id}/kes`, 'POST')), servisEkle: (ad: string, adres: string) => js<{ id: string }>(iste('baglanti/ekle', 'POST', { ad, adres })), surumSec: (surum: string) => iste('baglanti/chatgpt/surum', 'POST', { surum }), bilgiGoruldu: () => iste('baglanti/chatgpt/bilgi', 'POST'),
  sohbet: () => js<SohbetDurumu>(iste('yardimci')), sohbeteYaz: (metin: string, ekler: string[]) => iste('yardimci/yaz', 'POST', { metin, ekler }), sohbetIsi: (is: 'dur' | 'yeniden' | 'sifirla') => iste(`yardimci/${is}`, 'POST'), onayla: (no: number, evet: boolean) => iste('yardimci/onay', 'POST', { no, evet }), sohbetDosyasi: (ad: string, b: Blob) => js<{ yol: string }>(iste(`yardimci/dosya?ad=${encodeURIComponent(ad)}`, 'PUT', b)),
  anahtar: (anahtar: string) => js<{ gemini: boolean }>(iste('gemini/anahtar', 'POST', { anahtar })), anahtarSil: () => js<{ gemini: boolean }>(iste('gemini/anahtar', 'POST', { sil: true })),
  geminiMetin: async (g: GeminiIstegi, dur: AbortSignal) => (await js<{ metin: string }>(iste('gemini/iste', 'POST', g, { signal: dur }))).metin, geminiResim: async (g: GeminiIstegi, dur: AbortSignal) => (await iste('gemini/iste', 'POST', g, { signal: dur })).blob(),
};
