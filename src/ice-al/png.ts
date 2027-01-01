/** Resim dosyalarını açar, denetler ve taslakta saklanacak hâle getirir. */
import { ArsHata } from '../hatalar.ts';
import { type Agiz, SINIR } from '../ortak.ts';
import { doluKutu, kalanZeminSil, resimSorunu, zeminSil } from './zeminSil.ts';
export interface AcikPng { resim: ImageBitmap; en: number; boy: number }
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], JPG = [0xff, 0xd8, 0xff];
const imza = async (b: Blob, l: number[]) => { const h = new Uint8Array(await b.slice(0, l.length).arrayBuffer()); return h.length === l.length && l.every((x, i) => h[i] === x); };
/** WebP: RIFF ile başlar, 8. bayttan sonra WEBP yazar. Sohbetten sağ tıkla kaydedilen resim çoğu zaman böyledir. */
const webpMi = async (b: Blob) => (await imza(b, [0x52, 0x49, 0x46, 0x46])) && imza(b.slice(8), [0x57, 0x45, 0x42, 0x50]);
async function ac(b: Blob, tur: string, enCok: number): Promise<AcikPng> {
  if (b.size > SINIR.png) throw new ArsHata('ARS-203'); if (tur === 'image/png' && !(await pngTam(b))) throw new ArsHata('ARS-404'); let r: ImageBitmap; try { r = await createImageBitmap(new Blob([b], { type: tur })); } catch { throw new ArsHata('ARS-404'); }
  if (Math.min(r.width, r.height) < 16 || Math.max(r.width, r.height) > enCok) throw new ArsHata('ARS-405', `Bu resim ${r.width}x${r.height}.`); return { resim: r, en: r.width, boy: r.height };
}
/** PNG sonuna kadar inmiş mi? Chrome yarım dosyayı açmaz, Firefox açar ve kalan yeri boş bırakır; kişi bozuk resmi fark etmez. */
async function pngTam(b: Blob): Promise<boolean> { const v = new DataView(await b.arrayBuffer()); for (let i = PNG.length; i + 12 <= v.byteLength; i += 12 + v.getUint32(i)) if (v.getUint32(i + 4) === 0x49454e44) return true; return false; }
/** Saydam parça çizimi: yalnız PNG olur. */
export async function pngAc(b: Blob): Promise<AcikPng> { if (!(await imza(b, PNG))) throw new ArsHata('ARS-404'); return ac(b, 'image/png', 4096); }
export interface HazirResim { blob: Blob; en: number; boy: number; /** arkası silindiyse silinmeden önceki hâli */ asil: Blob | null; /** arkası yok: silindi veya resim zaten saydamdı */ silik: boolean; /** videoda kötü duracaksa nedeni */ sorun: ReturnType<typeof resimSorunu> }
const pngYap = async (t: HTMLCanvasElement): Promise<Blob> => { const b = await new Promise<Blob | null>((k) => { t.toBlob(k, 'image/png'); }); if (!b) throw new ArsHata('ARS-404'); return b; };
/** Kullanıcının seçtiği PNG, JPG veya WebP'yi en çok enCok piksele küçültüp PNG yapar. zemin: düz zemini sil. */
export async function resimHazirla(b: Blob, enCok: number, zemin = false): Promise<HazirResim> {
  const tur = (await imza(b, PNG)) ? 'image/png' : (await imza(b, JPG)) ? 'image/jpeg' : (await webpMi(b)) ? 'image/webp' : ''; if (!tur) throw new ArsHata('ARS-404');
  const r = await ac(b, tur, 12_000), z = Math.min(1, enCok / Math.max(r.en, r.boy)), t = document.createElement('canvas'); t.width = Math.round(r.en * z); t.height = Math.round(r.boy * z); const c = t.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high'; c.drawImage(r.resim, 0, 0, t.width, t.height); let silik = true, asil: Blob | null = null, sorun: HazirResim['sorun'] = null;
  if (zemin) { const v = c.getImageData(0, 0, t.width, t.height), ham = { data: v.data, en: t.width, boy: t.height }; if (zeminSil(ham)) { asil = await pngYap(t); c.putImageData(v, 0, 0); } else { silik = false; for (let i = 3; i < v.data.length; i += 4) if (v.data[i]! < 40) { silik = true; break; } } if (!doluKutu(ham)) throw new ArsHata('ARS-404', 'Resim boş görünüyor.'); if (silik) sorun = resimSorunu(ham); }
  return { blob: await pngYap(t), en: t.width, boy: t.height, asil, silik, sorun };
}
/** Resmin 0-1 ölçüsündeki noktasında kalan arka parçasını siler. Döner: yeni resim; orada silinecek bir şey yoksa boş. */
export async function parcaSil(b: Blob, x: number, y: number): Promise<Blob | null> { const p = await pngAc(b), t = document.createElement('canvas'); t.width = p.en; t.height = p.boy; const c = t.getContext('2d', { willReadFrequently: true })!; c.drawImage(p.resim, 0, 0); const v = c.getImageData(0, 0, p.en, p.boy), n = kalanZeminSil({ data: v.data, en: p.en, boy: p.boy }, x * (p.en - 1), y * (p.boy - 1)); if (!n) return null; c.putImageData(v, 0, 0); return pngYap(t); }
/** Kart ve liste için küçük resim: yüz ve omuzlar. Alt yarısı gövdedir; kart genişse kendiliğinden kesilir. */
export function yuzResmi(r: ImageBitmap, agiz: Agiz | null, en = 360, oran = 1.7): HTMLCanvasElement {
  const p = { resim: r, en: r.width, boy: r.height }, k = doluBolge(p), ust = k.y * p.boy, ay = agiz ? agiz.y * p.boy : ust + k.boy * p.boy * 0.14, w = Math.min(k.en * p.en * 1.1, Math.max(80, (ay - ust) * 2.75)), x = agiz ? agiz.x * p.en : (k.x + k.en / 2) * p.en, t = document.createElement('canvas'), z = en / w;
  t.width = en; t.height = Math.round(en * oran); t.setAttribute('aria-hidden', 'true'); const c = t.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.setTransform(z, 0, 0, z, (w / 2 - x) * z, (w * 0.08 - ust) * z); c.drawImage(r, 0, 0); return t;
}
/** Saydam olmayan bölge, 0-1 oranında. */
export function doluBolge(p: AcikPng): { x: number; y: number; en: number; boy: number } {
  const N = 200, t = document.createElement('canvas'); t.width = t.height = N; const c = t.getContext('2d', { willReadFrequently: true })!; c.drawImage(p.resim, 0, 0, N, N); const k = doluKutu({ data: c.getImageData(0, 0, N, N).data, en: N, boy: N }); return k ? { x: k.x / N, y: k.y / N, en: k.en / N, boy: k.boy / N } : { x: 0, y: 0, en: 1, boy: 1 };
}
/** Katmanı motorun kare alanına, altı hizalı sığdırır. N: alanın kenarı (piksel). */
export function alanaSigdir(p: AcikPng, N = 1000): HTMLCanvasElement { const t = document.createElement('canvas'); t.width = t.height = N; const z = N / Math.max(p.en, p.boy), c = t.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(p.resim, (N - p.en * z) / 2, N - p.boy * z, p.en * z, p.boy * z); return t; }
export const saydamTuval = (): HTMLCanvasElement => { const t = document.createElement('canvas'); t.width = t.height = 2; return t; };
