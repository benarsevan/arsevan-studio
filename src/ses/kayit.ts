/** Tarayıcının ses işleri: dosyayı çözer, mikrofondan kaydeder. Ses yalnız bu bilgisayardaki sunucuya yazılır. */
import { ArsHata } from '../hatalar.ts';
import { HZ, SINIR } from '../ortak.ts';
import { acikMikrofon, mikrofonAc } from './mikrofon.ts';
import { tekKanal, tepeDb } from './wav.ts';

/** Sesi 48 kHz tek kanala çevirir. */
async function coz(b: ArrayBuffer): Promise<Float32Array> { try { const s = await new OfflineAudioContext(1, 1, HZ).decodeAudioData(b); return tekKanal(Array.from({ length: s.numberOfChannels }, (_, i) => s.getChannelData(i))); } catch { throw new ArsHata('ARS-301'); } }
/** Yeni gelen sesin en kısa süresi (ms). Eski taslaktaki daha kısa ses açılmaya devam eder. */
const EN_AZ = 1000;
function denetle(pcm: Float32Array, enAz = 0): Float32Array { const ms = (pcm.length / HZ) * 1000; if (ms > SINIR.sesMs) throw new ArsHata('ARS-302'); if (ms < enAz) throw new ArsHata('ARS-306'); if (!pcm.length || tepeDb(pcm) < -50) throw new ArsHata('ARS-303'); return pcm; }
/** Tarayıcının çözebildiği her ses dosyasını açar: m4a, mp3, ogg, wav. yeni: kullanıcı şimdi seçti, çok kısa olamaz. */
export async function sesAc(dosya: Blob, yeni = false): Promise<Float32Array> { if (dosya.size > SINIR.wav) throw new ArsHata('ARS-203'); return denetle(await coz(await dosya.arrayBuffer()), yeni ? EN_AZ : 0); }
/** Müziğin ilk 3 dakikası yeter; kısaysa video boyunca baştan çalar. */
const EN_UZUN_MUZIK = 180 * HZ;
export async function muzikAc(dosya: Blob): Promise<Float32Array> { if (dosya.size > SINIR.wav) throw new ArsHata('ARS-203'); const pcm = (await coz(await dosya.arrayBuffer())).slice(0, EN_UZUN_MUZIK); if (!pcm.length || tepeDb(pcm) < -50) throw new ArsHata('ARS-303'); return pcm; }

/** Tarayıcının kendi kaydını açamaması. Ham kayıt atılmaz, kişi indirebilir. */
export class AcilmayanKayit extends ArsHata { readonly adres: string; constructor(ham: Blob) { super('ARS-301'); this.adres = URL.createObjectURL(ham); } }
/** Bazı mikrofonlar, özellikle kablosuzlar, geç uyanır. Bu sürede (ms) hiç ses gelmezse kayıt başlamaz. */
const ILK_SES = 5000;
export interface Kayit { /** dinlenen mikrofonun adı */ mikrofon: string; bitir: () => Promise<Float32Array>; vazgec: () => void; duzey: () => number }
/** sureDoldu: kayıt sınırına gelince veya mikrofon çıkarılınca çağrılır; o ana kadarki ses durur. */
export async function kaydet(sureDoldu: () => void): Promise<Kayit> {
  let akis: MediaStream; try { akis = await mikrofonAc(); } catch (x) { throw new ArsHata((x as Error).name === 'NotFoundError' ? 'ARS-305' : 'ARS-304'); }
  // Kaydedici son parçayı "stop" olayından hemen önce verir, bu yüzden ses yalnız o olaydan sonra okunur. Mikrofon çıkarılınca durum "inactive" olur ama son parça daha gelmemiştir
  const parca: Blob[] = [], k = new MediaRecorder(akis), ctx = new AudioContext(), olcer = ctx.createAnalyser(), dalga = new Float32Array(1024); olcer.fftSize = 1024; ctx.createMediaStreamSource(akis).connect(olcer);
  const durdu = new Promise<void>((r) => k.addEventListener('stop', () => r())), ilk = new Promise<boolean>((r) => { const bekle = setTimeout(() => r(false), ILK_SES); k.ondataavailable = (e) => { if (!e.data.size) return; parca.push(e.data); clearTimeout(bekle); r(true); }; void durdu.then(() => { clearTimeout(bekle); r(false); }); }); k.start(250); for (const t of akis.getTracks()) t.onended = sureDoldu; const sayac = setTimeout(sureDoldu, SINIR.sesMs - 500), kapat = () => { clearTimeout(sayac); akis.getTracks().forEach((t) => t.stop()); void ctx.close(); };
  if (!(await ilk)) { if (k.state !== 'inactive') k.stop(); kapat(); throw new ArsHata('ARS-303'); }   // hiç ses vermeyen mikrofonun kaydı boş kalır; kişi boşuna konuşmasın
  return {
    mikrofon: acikMikrofon(akis),
    duzey: () => { olcer.getFloatTimeDomainData(dalga); let t = 0; for (const x of dalga) t = Math.max(t, Math.abs(x)); return Math.min(1, t * 1.6); },
    vazgec: () => { if (k.state !== 'inactive') k.stop(); kapat(); },
    bitir: async () => { if (k.state !== 'inactive') k.stop(); await durdu; kapat(); const ham = new Blob(parca, { type: k.mimeType }); let pcm: Float32Array; try { pcm = await coz(await ham.arrayBuffer()); } catch { throw new AcilmayanKayit(ham); } return denetle(pcm.subarray(0, (SINIR.sesMs / 1000) * HZ), EN_AZ); },
  };
}
