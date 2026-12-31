/** Set klasöründen kuklayı kurar: kağıtların yeşilini siler, parçaları ayırır, yüzleri başa oturtur. */
import { setKur } from '../cekim/ac.ts';
import type { Sekil } from '../cekim/tur.ts';
import { zeminSil } from '../ice-al/zeminSil.ts';
import { yumusak } from '../sahne/zaman.ts';
import { hizaci, komsudan, TUTAN } from './hiza.ts';
import { agizAcildi, agizUstu, agziKoy, degisenYer } from './agiz.ts';
import { RAD, YERDE } from './uzuv.ts';
import { AGIZ_SIRASI, type BasKesimi, DOSYALAR, GOZ, IFADE_SIRASI, kayitCoz, KOL_KAGIDI } from './kaynak.ts';
import { basSusu, boynuSil, type Boyun, boyunBul, type Renk, susuSil } from './boyun.ts';
import { type Ham, kagitOku, kolKagidiOku, type Kutu, ortanca, type UzuvOlcusu } from './parca.ts';
import type { Bas, Duygu, El, Kol, Kollar, Kukla, Nokta, UzakEl, Uzuv, Yama, YakinEl } from './tur.ts';

export type Oku = (ad: string) => Promise<Blob | null>;
const tuval = (en: number, boy: number) => { const t = document.createElement('canvas'); t.width = Math.round(en); t.height = Math.round(boy); return t; }, kalem = (t: HTMLCanvasElement) => t.getContext('2d', { willReadFrequently: true })!;
const ac = async (oku: Oku, ad: string): Promise<ImageBitmap | null> => { const b = await oku(ad); return b && createImageBitmap(b); };
/** Yeşili silinmiş resim. */
function sil(r: ImageBitmap | HTMLCanvasElement): Ham { const t = tuval(r.width, r.height), c = kalem(t); c.drawImage(r, 0, 0); const h = { data: c.getImageData(0, 0, t.width, t.height).data, en: t.width, boy: t.height }; zeminSil(h); return h; }
const PAY = 2;
/** Kağıttaki tek parça, kenarındaki yarı saydam piksellerle. */
function kes(h: Ham, etiket: Uint16Array, no: number, k: Kutu): HTMLCanvasElement {
  const t = tuval(k.en + 2 * PAY, k.boy + 2 * PAY), v = new ImageData(t.width, t.height); for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) { const X = k.x - PAY + x, Y = k.y - PAY + y; if (X < 0 || Y < 0 || X >= h.en || Y >= h.boy) continue; const p = Y * h.en + X, e = etiket[p]!; if (e && e !== no) continue; const i = (y * t.width + x) * 4; for (let j = 0; j < 4; j++) v.data[i + j] = h.data[p * 4 + j]!; } kalem(t).putImageData(v, 0, 0); return t;
}
/** Gövde kağıdındaki boyun kökü. ust: ilk satırı, yl ve yr: solda ve sağda yakanın başladığı satır, kenar: satırdaki sol ve sağ kenarı; yakanın altında son kenar sürer. */
interface Kok { ust: number; sl: number; sr: number; yl: number; yr: number; kenar: (y: number) => readonly [number, number] }
function kokOlc(t: HTMLCanvasElement, by: number): Kok | null {
  const d = pikseller(t).data, W = t.width, son = Math.min(t.height, Math.round(by + 16)); let ust = 0; while (ust < son && doluYer(d, W, ust)[0] < 0) ust++;
  const satirlar = Array.from({ length: 11 }, (_, i) => doluYer(d, W, Math.min(son, ust + 5 + i))), sl = ortanca(satirlar.map((s) => s[0])), sr = ortanca(satirlar.map((s) => s[1])), en = sr - sl, bol = Math.max(3, en * 0.03); if (en < 8 || by - ust < 12) return null;
  let yl = ust + 5, yr = yl; while (yl < by && doluYer(d, W, yl)[0] >= sl - bol) yl++; while (yr < by && doluYer(d, W, yr)[1] <= sr + bol) yr++;
  // Tüy kenarı titretmesin diye komşu satırların ortancası alınır
  const orta = (y: number, yan: 0 | 1, alt: number) => { const m = Math.max(ust + 7, Math.min(alt - 4, y)); return ortanca(Array.from({ length: 9 }, (_, i) => doluYer(d, W, Math.max(ust + 3, Math.min(alt - 1, Math.round(m) - 4 + i)))[yan])); };
  return { ust, sl, sr, yl, yr, kenar: (y) => [orta(y, 0, yl), orta(y, 1, yr)] };
}
/** Gövdedeki boynun renkleri: önce kökün içindeki açık piksellerin ortancası, sonra yirmide birden çok yer tutan öbür renkler. */
function tenRengi(t: HTMLCanvasElement, { ust, sl, sr, yl, yr }: Kok): readonly [Renk, ...Renk[]] | null { const d = pikseller(t).data, l: number[] = []; for (let y = ust + 8; y < Math.min(yl, yr); y++) for (let x = Math.round(sl + (sr - sl) * 0.12); x < sr - (sr - sl) * 0.12; x++) { const i = (y * t.width + x) * 4; if (d[i + 3]! > 200 && d[i]! + d[i + 1]! + d[i + 2]! > 200) l.push(i); } if (l.length < 40) return null; const say = new Map<number, number>(); for (const i of l) { const r = ((d[i]! >> 5) << 6) | ((d[i + 1]! >> 5) << 3) | (d[i + 2]! >> 5); say.set(r, (say.get(r) ?? 0) + 1); }
  return [[0, 1, 2].map((j) => ortanca(l.map((i) => d[i + j]!))) as unknown as Renk, ...[...say].filter(([, n]) => n > l.length / 20).map(([r]): Renk => [(r >> 6) * 32 + 16, ((r >> 3) & 7) * 32 + 16, (r & 7) * 32 + 16])]; }
/** Boyundaki tüylerin göğse uzadığı boy, boynun enine oranla. */
const UZAMA = 0.3;
/** Boyun baş kağıdından gelir ve bükülür, bu yüzden gövdedeki kökün üstü silinir. Yaka ayrılır ve boynun önüne çizilir. solma: gövde kökünün göründüğü ilk satır; oradan aşağısı boynun altında durur. */
function yakaAyir(t: HTMLCanvasElement, orta: number, by: number, { ust, sl, sr, yl, yr }: Kok, solma: number): HTMLCanvasElement | null {
  const v = pikseller(t), d = v.data, W = t.width, son = Math.min(t.height, Math.round(by + 16 + (sr - sl) * UZAMA)), en = sr - sl, yaka = (x: number) => (x < orta ? yl : yr), sol = (y: number) => Math.max(0, Math.min(1, 1 - (solma - y) / 6)), kokuSol = () => { for (let y = 0; y < son; y++) for (let x = 0; x < W; x++) if (y < yaka(x)) { const p = (y * W + x) * 4 + 3; d[p] = d[p]! * sol(y); } kalem(t).putImageData(v, 0, 0); return null; };
  // Ten: kökün içindeki renkler ve onlara bağlı yer. Koyu dış çizgi ten sayılmaz
  const ac = (i: number) => d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11, l: number[] = []; for (let y = ust + 8; y < Math.min(yl, yr); y++) for (let x = Math.round(sl + en * 0.12); x < sr - en * 0.12; x++) l.push(y * W + x); if (l.length < 40) return kokuSol();
  const esik = ortanca(l.map((p) => ac(p * 4))) * 0.45, sayi = new Map<number, number>(); for (const p of l) { const r = ((d[p * 4]! >> 4) << 8) | ((d[p * 4 + 1]! >> 4) << 4) | (d[p * 4 + 2]! >> 4); sayi.set(r, (sayi.get(r) ?? 0) + 1); }
  const palet = [...sayi].filter(([, n]) => n > l.length * 0.015).map(([r]) => [(r >> 8) * 16 + 8, ((r >> 4) & 15) * 16 + 8, (r & 15) * 16 + 8] as const), tenMi = (p: number) => { const i = p * 4; return d[i + 3]! > 128 && ac(i) > esik && palet.some((r) => Math.abs(r[0] - d[i]!) + Math.abs(r[1] - d[i + 1]!) + Math.abs(r[2] - d[i + 2]!) < 46); };
  const ten = new Uint8Array(W * son), sira = l.filter(tenMi); for (const p of sira) ten[p] = 1; while (sira.length) { const p = sira.pop()!; for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < ten.length && !ten[q] && tenMi(q)) { ten[q] = 1; sira.push(q); } }
  // Tenin içinde kalan tüy ve kırışık çizgileri de tendir: iki yanında ten olan kısa aralık
  for (let y = 0; y < son; y++) for (let x = 0, a = -1; x < W; x++) if (ten[y * W + x]) { if (a >= 0 && x - a > 1 && x - a < en * 0.07) for (let m = a + 1; m < x; m++) ten[y * W + m] = 1; a = x; }
  // Yakanın ucu tenin üstünden başlayabilir: kökün satırlarında ten de koyu çizgi de olmayan, aşağıdaki kumaşa bağlı yer ve çevresindeki dış çizgi kumaştır
  const renkli = new Uint8Array(W * son), kumas = new Uint8Array(W * son), R = Math.max(5, Math.round(en * 0.04)); for (let y = 0; y < son; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (y < yaka(x) + R && !ten[p] && d[p * 4 + 3]! > 128 && ac(p * 4) > esik) renkli[p] = 1; }
  const bagli: number[] = []; for (let x = 0; x < W; x++) for (let y = Math.min(son - 1, Math.round(yaka(x))); y < Math.min(son, yaka(x) + R); y++) if (renkli[y * W + x]) { renkli[y * W + x] = 2; bagli.push(y * W + x); } while (bagli.length) { const p = bagli.pop()!; for (const q of [p - 1, p + 1, p - W, p + W]) if (renkli[q] === 1) { renkli[q] = 2; bagli.push(q); } }
  for (let y = 3; y < son - 3; y++) for (let x = 3; x < W - 3; x++) { if (renkli[y * W + x] !== 2 || y >= yaka(x)) continue; let n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) n += renkli[(y + j) * W + x + i]! >> 1; if (n > 30) for (let j = Math.max(0, y - R); j <= Math.min(son - 1, y + R); j++) kumas.fill(1, j * W + Math.max(0, x - R), j * W + Math.min(W, x + R + 1)); }
  const on = tuval(W, t.height), o = new ImageData(W, t.height); let n = 0; for (let y = 0; y < son; y++) for (let x = 0; x < W; x++) { const p = y * W + x, i = p * 4, kok = !!ten[p] || (y < yaka(x) && !kumas[p]); if (!kok) { if (d[i + 3]! > 20) n++; for (let j = 0; j < 4; j++) o.data[i + j] = d[i + j]!; } else d[i + 3] = d[i + 3]! * sol(y); }
  kalem(t).putImageData(v, 0, 0); if (n < 30) return null; kalem(on).putImageData(o, 0, 0); return on;
}
/** Uyluğun eksenden arkaya ve öne kalınlığı (kalçanın altındaki satırların ortancası) ve yere otururken en alttaki noktasının kalça ekleminden uzaklığı. */
function uylukOlc(u: Uzuv): readonly [number, number, number] {
  const t = u.resim as HTMLCanvasElement, d = pikseller(t).data, [kx, ky] = u.kok, boy = u.orta[1] - ky, sat = (y: number): Nokta => doluYer(d, t.width, Math.round(y)) as Nokta, l = Array.from({ length: 9 }, (_, i) => sat(ky + boy * (0.2 + i * 0.05))).filter(([a]) => a >= 0), S = Math.sin(YERDE * RAD), C = Math.cos(YERDE * RAD); if (!l.length) return [kx, u.en - kx, kx];
  let dip = 0; for (let y = 0; y < ky + boy * 0.5; y += 2) { const [a] = sat(y); if (a >= 0) dip = Math.max(dip, (ky - y) * S + (kx - a) * C); } return [kx - ortanca(l.map((x) => x[0])), ortanca(l.map((x) => x[1])) - kx, dip];
}
/** Uzaktaki kol ve bacak bir ton koyudur; öndekinden ayrılır. */
function golgele(t: HTMLCanvasElement): HTMLCanvasElement { const y = tuval(t.width, t.height), c = kalem(y); c.drawImage(t, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(70,45,60,.13)'; c.fillRect(0, 0, y.width, y.height); return y; }
/** Yüz kağıdının bir gözü, sakin başın üstüne oturtulmuş. Zemini durur. tam: baş kağıtta zaten kesimin yerindedir, kaymamış ve büyümemiştir. Gözde başka bir baş varsa null. */
function goz(r: ImageBitmap, no: number, hizala: ReturnType<typeof hizaci>): { g: HTMLCanvasElement; tam: boolean } | null {
  const o = r.width / (2 * GOZ), t = tuval(YUZ, YUZ), c = kalem(t), zemin = (k: CanvasRenderingContext2D, x: number, y: number, en: number, boy: number) => k.drawImage(r, 2, 2, 1, 1, x, y, en, boy); c.imageSmoothingQuality = 'high'; zemin(c, 0, 0, YUZ, YUZ); c.drawImage(r, KENAR - (no % 2) * GOZ, KENAR - Math.floor(no / 2) * GOZ, r.width / o, r.height / o);
  const h = { data: pikseller(t).data, en: YUZ, boy: YUZ }, y = hizala(h, KENAR); if (!y || y.tutan < TUTAN) return null; for (const [x, s] of komsudan(h)) zemin(c, x - 8, s - 8, 20, 20);
  const g = tuval(GOZ, GOZ), k = kalem(g); k.imageSmoothingQuality = 'high'; zemin(k, 0, 0, GOZ, GOZ); k.setTransform(1 / y.oran, 0, 0, 1 / y.oran, -y.x / y.oran, -y.y / y.oran); k.drawImage(t, 0, 0); return { g, tam: y.oran === 1 && y.x === KENAR && y.y === KENAR && y.tutan > TAM };
}
/** Yerinde duran başın en az uyumu; kahkahada bile 0,7'nin üstündedir. */
const TAM = 0.6;
/** Referanstaki başın, yüz kağıdındaki gözle aynı düzende kesilmişi. */
function sakinGoz(r: ImageBitmap, k: BasKesimi): HTMLCanvasElement { const t = tuval(GOZ, GOZ), c = kalem(t); c.drawImage(r, 2, 2, 1, 1, 0, 0, GOZ, GOZ); c.imageSmoothingQuality = 'high'; c.drawImage(r, k.x, k.y, k.en, k.boy, k.gx, k.gy, k.en * k.olcek, k.boy * k.olcek); return t; }

/** Bütün yüzler sakin yüzün üstüne, bu tuvale oturtulur. Kenar payı uzun kulağı ve açık çeneyi kesmez. */
const KENAR = 40, YUZ = GOZ + 2 * KENAR;
const pikseller = (t: HTMLCanvasElement) => kalem(t).getImageData(0, 0, t.width, t.height);

/** Boynun başın altına girdiği pay. */
const BINDIRME = 60;
/** Boynun gövdeye geçişi. bas: boyun buradan yukarıda kendi çizimidir, buradan aşağıda kökün üstünde yavaşça saydamlaşır. son: tamamen saydam olduğu satır. Kök yoksa boynun alt ucu solar. */
function gecisi({ cene, alt, kenar }: Boyun, kok: number): { bas: number; son: number } { if (kok) return { bas: Math.max(alt - kok * 0.72, cene + (alt - cene) * 0.3), son: alt - kok * 0.08 }; const [a, b] = kenar(alt); return { bas: alt - Math.min((alt - cene) * 0.7, Math.max(8, (alt - cene) * 0.3, (b - a) * 0.14)), son: alt + 2 }; }
/** Boyun tek başına: çenenin altındaki satırlar. Aşağı indikçe eni gövdedeki köke uyar; dış çizgi kökün çizgisine oturur, ten rengi yavaşça gövdeninkine geçer. hedef: satırdaki kökün kenarları. arka: altında ten olmayan yerin payı, 0-1; orada boyun solmaz, yakanın arkasına girer. uzat: boynun içindeki tüylerin yakanın arkasında göğse doğru uzadığı satır sayısı. */
function boyunKatmani(sakin: HTMLCanvasElement, boyun: Boyun, { bas, son }: { bas: number; son: number }, hedef: ((y: number) => readonly [number, number]) | null, arka: (x: number, y: number) => number, uzat: number): HTMLCanvasElement {
  const { cene, alt, kenar, tavan } = boyun, dip = son + uzat, t = tuval(YUZ, YUZ), k = pikseller(sakin).data, v = new ImageData(YUZ, YUZ), ust = Math.floor(cene) - BINDIRME, uy0 = Math.max(cene - 6, bas - Math.max(24, (son - bas) * 1.2)), [ka, kb] = kenar(alt), acikta = (x: number) => Math.min(alt - 8, Math.max(Math.ceil(cene), tavan(x) + 4)), enUst = [acikta(ka + 18), acikta(kb - 18)] as const, yan = (y: number, n: 0 | 1) => ortanca(Array.from({ length: 9 }, (_, i) => kenar(Math.max(y - 4 + i, enUst[n]))[n])), duz = (y: number): readonly [number, number] => [yan(y, 0), yan(y, 1)];
  for (let y = Math.max(0, ust); y < Math.min(YUZ, dip); y++) {
    const sy = y < uy0 ? y : uy0 + ((y - uy0) * (Math.min(son, alt) - 1 - uy0)) / (dip - uy0), s0 = Math.floor(sy), fy = sy - s0, [a, b] = duz(s0), u = hedef ? yumusak(uy0, bas, y) : 0, [ha, hb] = u ? hedef!(y) : [a, b], A = a + (ha - a) * u, B = b + (hb - b) * u, w = 1 - yumusak(bas, son, y), ic = 1 - yumusak(bas, dip, y); for (let x = 0; x < YUZ; x++) {
      // Tavanın üstünde çene vardır; boyun orada hemen altındaki tenle dolar, eğilince çenenin çizgisi iki kez görünmez
      // Kenarların arası uzar veya kısalır, dışarıdaki tüy kenarla birlikte kayar
      const X = x < A ? x - A + a : x > B ? x - B + b : a + ((x - A) * (b - a)) / Math.max(1, B - A); if (X < a - 8 || X > b + 8 || X < 0 || X >= YUZ - 1) continue; const x0 = Math.floor(X), f = X - x0, q = (y * YUZ + x) * 4, n0 = Math.ceil(tavan(x0)) + 4, m0 = (n0 - s0) % 20, S = s0 >= n0 ? s0 : Math.min(alt - 3, n0 + (m0 < 10 ? m0 : 20 - m0)); let al = 0, r = 0, g = 0, m = 0; for (const [n, o] of [[0, (1 - f) * (1 - fy)], [4, f * (1 - fy)], [YUZ * 4, (1 - f) * fy], [YUZ * 4 + 4, f * fy]] as const) { const p = (S * YUZ + x0) * 4 + n, e = k[p + 3]! * o; al += e; r += k[p]! * e; g += k[p + 1]! * e; m += k[p + 2]! * e; } if (al < 1) continue; v.data[q] = r / al; v.data[q + 1] = g / al; v.data[q + 2] = m / al;
      // Dış çizgi yakada biter; içerideki tüyler yakanın arkasında uzayarak seyrelir
      const kiyi = yumusak(5, 22, Math.min(x - A, B - x)); v.data[q + 3] = al * Math.max(w + (ic - w) * kiyi, arka(x, y));
    }
  } kalem(t).putImageData(v, 0, 0); return t;
}
/** İfadeli yüzün kenarı sakin yüzünkinden içeride olabilir; göz yaması o kenarın dışına taşmaz. */
function yuzeKirp(g: Yama, yuz: Uint8ClampedArray): Yama { const r = g.resim as HTMLCanvasElement, t = tuval(r.width, r.height), v = pikseller(r); for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) { const p = (y * t.width + x) * 4 + 3; v.data[p] = (v.data[p]! * yuz[((y + g.y) * YUZ + x + g.x) * 4 + 3]!) / 255; } kalem(t).putImageData(v, 0, 0); return { ...g, resim: t }; }
/** Kızgın yüzde kaş gözün üstüne iner; göz yaması kaşı silmesin diye her sütunda göz kapağının çizgisinden başlar. Gözün akı ve rengi sakin yüzden öğrenilir: orada açıkken görünen, kapalıyken kaybolan renklerdir. */
function kasAltinda(g: Yama, yuz: Uint8ClampedArray, acik: Uint8ClampedArray, kapali: Uint8ClampedArray): Yama {
  const r = g.resim as HTMLCanvasElement, t = tuval(r.width, r.height), v = pikseller(r), W = t.width, H = t.height, yer = (x: number, y: number) => ((y + g.y) * YUZ + x + g.x) * 4, ton = (d: Uint8ClampedArray, q: number) => d[q]! + d[q + 1]! + d[q + 2]!, uzak = (a: Uint8ClampedArray, q: number) => Math.abs(a[q]! - kapali[q]!) + Math.abs(a[q + 1]! - kapali[q + 1]!) + Math.abs(a[q + 2]! - kapali[q + 2]!);
  const renkler = (d: Uint8ClampedArray, sec: (q: number) => boolean, pay: number) => { const l = new Map<number, number>(); let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = yer(x, y); if (d[q + 3]! < 200 || !sec(q)) continue; const k = ((d[q]! >> 4) << 8) | ((d[q + 1]! >> 4) << 4) | (d[q + 2]! >> 4); l.set(k, (l.get(k) ?? 0) + 1); n++; } return [...l].filter(([, a]) => a > n * pay).map(([k]) => [(k >> 8) * 16 + 8, ((k >> 4) & 15) * 16 + 8, (k & 15) * 16 + 8] as const); };
  const ten = renkler(kapali, () => true, 0.08), palet = renkler(acik, (q) => ton(acik, q) >= 230 && uzak(acik, q) >= 110, 0.02).filter((c) => !ten.some((k) => Math.abs(c[0] - k[0]) + Math.abs(c[1] - k[1]) + Math.abs(c[2] - k[2]) < 28)), goz = (x: number, y: number) => { const q = yer(x, y); return ton(yuz, q) >= 200 && uzak(yuz, q) > 90 && palet.some((c) => Math.abs(c[0] - yuz[q]!) + Math.abs(c[1] - yuz[q + 1]!) + Math.abs(c[2] - yuz[q + 2]!) < 40); };
  // Sütunda gözün ilk satırı ve onun üstündeki kapak çizgisi; göz bebeği kapağa değen sütun komşusuna uyar. Kaş göze değiyorsa yama kaşın altından başlar
  const ust = new Int32Array(W).fill(-1); for (let x = 0; x < W; x++) for (let y = 0; y < H - 5; y++) if (goz(x, y) && goz(x, y + 1) && goz(x, y + 2)) { let m = 0; while (m < KAPAK && y - m > 0 && ton(yuz, yer(x, y - m - 1)) < 330) m++; ust[x] = y - m; break; }
  for (let x = 0; x < W; x++) { const l: number[] = Array.from(ust.subarray(Math.max(0, x - 22), x + 23)).filter((a) => a >= 0), ilk = l.length > 1 ? Math.min(...l) - 1 : H, koyu = (y: number) => y >= 0 && y < H && ton(yuz, yer(x, y)) < 230; let a = ilk; if (koyu(ilk - 4)) while (a < ilk + 12 && koyu(a)) a++; for (let y = 0; y < H; y++) { const p = (y * W + x) * 4 + 3; v.data[p] = v.data[p]! * Math.max(0, Math.min(1, (y - a) / 2)); } } kalem(t).putImageData(v, 0, 0); return { ...g, resim: t };
}
/** Göz kapağı çizgisinin en çok kalınlığı. */
const KAPAK = 10;
/** Başın bükülmeyen katmanı. Boyun yalnız kendi sütunlarında silinir. Boynun yanında kalan her yer başındır: inen çene, yele ve kulak gözün altına kadar olduğu gibi durur. Açık ağzın sarkan çenesi boynun önüne gelse de kalır. */
function basKatmani(yuz: HTMLCanvasElement, sakin: Uint8ClampedArray, boyun: Boyun, yaka: (x: number) => number, cenede: Float32Array | null = null, ten: readonly Renk[] | null = null): HTMLCanvasElement { const v = pikseller(yuz), t = tuval(YUZ, YUZ), sus = ten && basSusu(v.data, YUZ, boyun, ten); boynuSil(v.data, sakin, YUZ, boyun, yaka, sus && cenede ? sus.map((x, i) => Math.max(x, cenede[i]!)) : sus ?? cenede); kalem(t).putImageData(v, 0, 0); return t; }
/** Bir satır aralığında b'nin a'ya en iyi oturduğu kayma, en çok 16 piksel. */
function kaymaBul(a: Uint8ClampedArray, b: Uint8ClampedArray, y0: number, y1: number): readonly [number, number] {
  let iyi: readonly [number, number] = [0, 0], en = Infinity; for (let dy = -16; dy <= 16; dy += 2) for (let dx = -16; dx <= 16; dx += 2) { let t = 0; for (let y = Math.round(y0); y < y1; y += 3) for (let x = KENAR + 16; x < YUZ - KENAR - 16; x += 3) { const p = (y * YUZ + x) * 4, q = ((y - dy) * YUZ + x - dx) * 4; t += Math.abs(a[p + 1]! * a[p + 3]! - b[q + 1]! * b[q + 3]!) / 255; } t += (Math.abs(dx) + Math.abs(dy)) * 4; if (t < en) { en = t; iyi = [dx, dy]; } } return iyi;
}
/** Üstü ifadeli yüzden, altı ağzı oynayan sakin yüzden. y0 ve y1: iki resmin karıştığı satırlar, gözün altı ile burnun üstü. */
function konusanYuz(ifade: HTMLCanvasElement, sakin: Uint8ClampedArray, agizli: HTMLCanvasElement, [dx, dy]: readonly [number, number], y0: number, y1: number, cene: number): HTMLCanvasElement {
  // Sarkan kulak karışma satırının altına iner; sakin başın dışında kaldığı için ifadeli yüzden olduğu gibi alınır
  const veri = pikseller(ifade), d = veri.data, dis = new Uint8Array(YUZ * YUZ), sira: number[] = [], Y = Math.round(y0), sinir = Math.floor(cene) * YUZ, acik = (p: number) => !dis[p] && d[p * 4 + 3]! > 20 && sakin[p * 4 + 3]! < 30; for (let x = 0, n = 0; x <= YUZ; x++) { if (x < YUZ && acik(Y * YUZ + x)) { n++; continue; } if (n > 14) for (let i = x - n; i < x; i++) { dis[Y * YUZ + i] = 1; sira.push(Y * YUZ + i); } n = 0; }
  while (sira.length) { const p = sira.pop()!; for (const q of [p + YUZ, p - 1, p + 1]) if (q < sinir && acik(q)) { dis[q] = 1; sira.push(q); } } for (let p = 0; p < dis.length; p++) if (!dis[p]) d[p * 4 + 3] = 0; const kulak = tuval(YUZ, YUZ); kalem(kulak).putImageData(veri, 0, 0);
  const yari = (r: HTMLCanvasElement, x: number, y: number, ust: boolean) => { const t = tuval(YUZ, YUZ), c = kalem(t); c.drawImage(r, x, y); c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(ust ? 0 : 1, '#000'); g.addColorStop(ust ? 1 : 0, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, YUZ, YUZ); return t; }, t = yari(ifade, 0, 0, true), c = kalem(t); c.globalCompositeOperation = 'lighter'; c.drawImage(yari(agizli, dx, dy, false), 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(kulak, 0, 0); return t;
}
/** Göz yamasının yumuşak kenarı. Yama kahkahada kullanılmaz, göz zaten kapalıdır. */
const PAY_GOZ = 14;
/** Kapalı ağızdan açıkça ayrılması gereken ağızlar; "f" ve "az" kapalıya yakın çizilebilir. */
const ACIK_AGIZLAR: readonly Sekil[] = ['a', 'e', 'o'];
/**
 * Gözleri kapalı baştan alınan yama. Yandan yüzde uzak göz başın kenarındadır; bu yüzden değişen yer kenarıyla birlikte alınır ve çevresi yumuşak biter.
 * a: gözü açık baş, b: aynı yere oturtulmuş gözü kapalı baş. Değişen yer başın yarısını geçiyorsa çizim başka bir yüzdür, kullanılmaz.
 */
function gozYamasi(a: HTMLCanvasElement, b: HTMLCanvasElement, altSinir: number): Bas['goz'] {
  const t = b, A = kalem(a).getImageData(0, 0, a.width, a.height).data, B = pikseller(b).data, G = 8, W = Math.ceil(a.width / G), H = Math.ceil(altSinir / G), f = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let n = 0; for (let y = j * G; y < (j + 1) * G; y += 2) for (let x = i * G; x < Math.min(a.width, (i + 1) * G); x += 2) { const p = (y * a.width + x) * 4; if (A[p + 3]! > 200 && B[p + 3]! > 200 && Math.abs(A[p]! - B[p]!) + Math.abs(A[p + 1]! - B[p + 1]!) + Math.abs(A[p + 2]! - B[p + 2]!) > 150) n++; } if (n >= 6) f[j * W + i] = 1; }
  let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!f[j * W + i]) continue; let k = 0; for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) k += f[(j + m) * W + i + n] ?? 0; if (k < 3) continue; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  if (x1 < 0 || (y1 - y0 + 1) * G > altSinir * 0.6) return null; const P = PAY_GOZ, X = x0 * G - P, Y = y0 * G - P, en = (x1 - x0 + 1) * G + 2 * P, boy = (y1 - y0 + 1) * G + 2 * P, y = tuval(en, boy), yc = kalem(y); yc.filter = `blur(${P * 0.35}px)`; yc.fillRect(P * 0.75, P * 0.75, en - P * 1.5, boy - P * 1.5); yc.filter = 'none'; yc.globalCompositeOperation = 'source-in'; yc.drawImage(t, -X, -Y); return { resim: y, x: X, y: Y };
}

/** Eşyanın önünden arkasına dönen parmağın kalınlığı, kolun boyuna oranla. */
const PARMAK = 0.04;
const kolBoyu = (u: Uzuv) => u.uc[1] - u.kok[1];
/** Satırın dolu yeri: ilk ve son pikseli. */
const doluYer = (d: Uint8ClampedArray, en: number, y: number): readonly [number, number] => { let a = -1, b = -1; for (let x = 0; x < en; x++) if (d[(y * en + x) * 4 + 3]! > 128) { if (a < 0) a = x; b = x; } return [a, b]; };
/** Kavrayan yakın el çizilmemişse işaret eden elden kurulur: elin sırtı ve kapalı parmaklar aynıdır, uzanan parmak öbürlerinin boyunda yuvarlanır. Parmak seçilemiyorsa el kurulmaz. */
function kavraYap(u: Uzuv | undefined): Kol | undefined {
  if (!u) return undefined; const t = tuval(u.en, u.boy), c = kalem(t); c.drawImage(u.resim, 0, 0); const d = pikseller(t).data; let genis = 0, y = Math.round(u.uc[1]);
  // Kapalı parmakların bittiği satır: altında elin yarısından dar tek parmak kalır
  for (; y < u.boy; y++) { const [a, b] = doluYer(d, u.en, y); genis = Math.max(genis, b - a); if (b >= 0 && b - a < genis * 0.52 && y > u.uc[1] + kolBoyu(u) * 0.1) break; } if (u.boy - y < kolBoyu(u) * 0.05) return undefined;
  const satirlar = Array.from({ length: 9 }, (_, i) => Math.min(u.boy - 1, y + Math.round((u.boy - y) * 0.2) + i)), yerler = satirlar.map((j) => doluYer(d, u.en, j)), x0 = ortanca(yerler.map((l) => l[0])), x1 = ortanca(yerler.map((l) => l[1])), en = x1 - x0 + 1, renk = (x: number, j: number) => [0, 1, 2].map((k) => d[(j * u.en + x) * 4 + k]!), orta = (al: (j: number, x: number) => number) => ortanca(satirlar.map((j, i) => al(j, yerler[i]![0])));
  const kalin = Math.max(2, orta((j, x) => { let n = 0; while (n < en * 0.22 && renk(x + n, j).reduce((p, q) => p + q) < 220) n++; return n; })), cizgi = [0, 1, 2].map((k) => orta((j, x) => renk(x + (kalin >> 1), j)[k]!)), ten = [0, 1, 2].map((k) => orta((j, x) => renk(x + (en >> 1), j)[k]!)), r = en * 0.42, Y = y - r * 0.8;
  c.clearRect(x0 - 1, Y, en + 2, u.boy); c.clearRect(0, y + 1, u.en, u.boy); c.beginPath(); c.moveTo(x0 + kalin / 2, Y - 1); c.ellipse((x0 + x1 + 1) / 2, Y, (en - kalin) / 2, r, 0, Math.PI, 0, true); c.fillStyle = `rgb(${ten.join(',')})`; c.fill(); c.lineWidth = kalin; c.strokeStyle = `rgb(${cizgi.join(',')})`; c.stroke(); return { ...u, resim: t, on: Y + r - u.uc[1] - PARMAK * kolBoyu(u) };
}
/** Kol kağıdından. Okunamayan elin yerine aynı kolun gevşek eli geçer; bir sıranın hepsi bozuksa öbür sıranın kolları kullanılır. */
function yeniKollar(parca: (u: UzuvOlcusu & { no: number }) => Uzuv, kk: NonNullable<ReturnType<typeof kolKagidiOku>>): { yakin: Kollar<YakinEl>; uzak: Kollar<UzakEl> } {
  const ac = (l: Partial<Record<string, UzuvOlcusu & { no: number }>>) => Object.fromEntries(Object.entries(l).map(([ad, u]) => [ad, parca(u!)])) as Partial<Record<string, Kol>>, y = ac(kk.yakin), u = ac(kk.uzak), ilk = (l: Partial<Record<string, Kol>>) => l.rahat ?? l.sun ?? l.acik ?? l.isaret, yr = (ilk(y) ?? ilk(u))!, ur = (ilk(u) ?? ilk(y))!;
  if (y.kavra) y.kavra.on = y.kavra.boy - PAY - y.kavra.uc[1] - PARMAK * kolBoyu(y.kavra); else { const k = kavraYap(y.isaret); if (k) y.kavra = k; }
  return { yakin: { ...y, rahat: yr, ...(u.acik && { acik: { ...u.acik, ters: true } }) }, uzak: { ...u, rahat: ur, sirt: yr, ...(u.sun && { sun: { ...u.sun, tasir: true } }) } };
}
/** Eski gövde kağıdından: rahat, avuç ve işaret sağ elin sırtı, açık el sol avuçtur. Yumruk iki kolda da doğru durmaz, kullanılmaz. */
function eskiKollar(k: Partial<Record<El, Uzuv>> & { rahat: Uzuv }): { yakin: Kollar<YakinEl>; uzak: Kollar<UzakEl> } {
  const kavra = kavraYap(k.isaret); return { yakin: { rahat: k.rahat, ...(k.avuc && { sun: k.avuc }), ...(k.isaret && { isaret: k.isaret }), ...(kavra && { kavra }), ...(k.acik && { acik: { ...k.acik, ters: true } }) }, uzak: { rahat: k.rahat, sirt: k.rahat, ...(k.acik && { acik: k.acik, sun: k.acik }) } };
}

/** Tam boy çizimde ayağın yere bastığı satır. */
function tabanSatiri({ data: d, en, boy }: Ham): number { for (let y = boy - 1; y > 0; y--) { let n = 0; for (let x = 0; x < en; x++) if (d[(y * en + x) * 4 + 3]! > 128) n++; if (n > en * 0.02) return y + 1; } return boy; }
/** Sarkan elin ucu uyluğun bu oranına iner. */
const EL_UCU = 0.5;
/** Kolu karakterin boyuna uydurur: kemikler kısalır veya uzar, el aynı kalır. Fark azsa çizim olduğu gibi kalır. */
function kolBoyuUydur<K extends Kol>(u: K, oran: number): K {
  if (Math.abs(oran - 1) < 0.06) return u; const b = u.uc[1], y = b * oran, r = tuval(u.en, y + u.boy - b), c = kalem(r); c.imageSmoothingQuality = 'high'; c.drawImage(u.resim, 0, 0, u.en, b, 0, 0, u.en, y); c.drawImage(u.resim, 0, b, u.en, u.boy - b, 0, y, u.en, u.boy - b); const n = (p: Nokta): Nokta => [p[0], p[1] * oran]; return { ...u, resim: r, boy: r.height, kok: n(u.kok), orta: n(u.orta), uc: n(u.uc) };
}

/** Set klasöründe parça kağıtları yoksa null döner. Kağıt okunamıyorsa eksik parçaların adıyla hata verir. */
export async function kuklaYukle(oku: Oku): Promise<Kukla | null> {
  const [govdeR, refR, agizR, ifadeR, kolR, kayitB] = await Promise.all([ac(oku, DOSYALAR.govde), ac(oku, DOSYALAR.referans), ac(oku, DOSYALAR.agiz), ac(oku, DOSYALAR.ifade), ac(oku, KOL_KAGIDI), oku('kukla.json')]); if (!govdeR || !refR || !kayitB) return null;
  const kayit = kayitCoz(JSON.parse(await kayitB.text())); if (!kayit) throw new Error('kukla.json okunamadı.'); const kh = kolR && sil(kolR), kk = kh && kolKagidiOku(kh), h = sil(govdeR), tam = sil(refR), o = kagitOku(h, kk?.omuz, tabanSatiri(tam) - (kayit.bas.y + kayit.bas.boy)); if (Array.isArray(o)) throw new Error(`${DOSYALAR.govde} kağıdında bulunamadı: ${o.join(', ')}. Kağıdı yeniden çizdir.`);
  const { olcu, etiket, no } = o, yerel = (k: Kutu, [x, y]: Nokta): Nokta => [x - k.x + PAY, y - k.y + PAY], parca = (h: Ham, etiket: Uint16Array, no: number, u: UzuvOlcusu): Uzuv => { const resim = kes(h, etiket, no, u.kutu); return { resim, en: resim.width, boy: resim.height, kok: yerel(u.kutu, u.kok), orta: yerel(u.kutu, u.orta), uc: yerel(u.kutu, u.uc) }; }, uzuv = (ad: string, u: UzuvOlcusu) => parca(h, etiket, no[ad]!, u);
  const g = olcu.govde, gr = kes(h, etiket, no.govde!, g.kutu), gy = (p: Nokta) => yerel(g.kutu, p), bacak = (ad: 'yakinBacak' | 'uzakBacak') => { const u = uzuv(no[ad] ? ad : 'yakinBacak', olcu[ad]); return { ...u, uyluk: uylukOlc(u), topuk: olcu[ad].topuk, burun: olcu[ad].burun, taban: olcu[ad].taban }; };

  // Yüzler: konuşan setin yama hesabı kullanılır; ağız ve göz yalnız değişen yerleriyle gelir
  const { bas } = kayit, duz = sakinGoz(refR, bas), hizala = hizaci({ data: pikseller(duz).data, en: GOZ, boy: GOZ }, bas.gy + bas.boy * bas.olcek * 0.97), yerinde = new Map<string, HTMLCanvasElement>(), yuzler = [{ ad: 'kapali', tur: 'kapali' as const, ac: () => createImageBitmap(duz) }] as Parameters<typeof setKur>[0][number][];
  const gozler = ([[agizR, AGIZ_SIRASI], [ifadeR, IFADE_SIRASI]] as const).flatMap(([r, l]) => (r ? l.map((ad, i) => ({ ad, ifade: r === ifadeR || ad === 'goz', yuz: goz(r, i, hizala) })) : [])), kagitta = new Map<Sekil, HTMLCanvasElement>();
  // Kodla çizilen kağıtta bütün yüzler kesimle aynı yerdedir; resim aracı on iki başı pikseli pikseline aynı yere koyamaz. O zaman ağzın yeri tahmin edilmez, kağıttan olduğu gibi alınır
  const kesin = gozler.length >= AGIZ_SIRASI.length && !!agizR && gozler.every((x) => x.yuz?.tam);
  for (const { ad, ifade, yuz } of gozler) { if (!yuz) { console.warn(`Kukla yüzü ${ad}: başka bir baş çizilmiş`); continue; } if (!ifade) kagitta.set(ad as Sekil, yuz.g); const adi = ifade ? ad : `agiz-${ad}`; if (ifade || kesin) { yerinde.set(`yuz-${adi}`, yuz.g); yuzler.push({ ad: adi, tur: 'ifade', ac: () => createImageBitmap(yuz.g) }); } else yuzler.push({ ad, tur: 'agiz', ac: () => createImageBitmap(yuz.g) }); }
  const s = await setKur(yuzler); for (const x of s.sorunlar) if (!yerinde.has(x.ad)) console.warn(`Kukla yüzü ${x.ad}: ${x.neden}`);
  // Yüz zaten yerine oturdu. Setin hesabı onu bulamadıysa zemini burada silinir
  const oturt = (ad: string): HTMLCanvasElement | null => { let r: CanvasImageSource | undefined = s.pozlar.get(ad)?.resim; const g = yerinde.get(ad); if (!r && g) { const h = sil(g); r = tuval(GOZ, GOZ); kalem(r).putImageData(new ImageData(h.data as Uint8ClampedArray<ArrayBuffer>, GOZ, GOZ), 0, 0); } if (!r) return null; const t = tuval(YUZ, YUZ); kalem(t).drawImage(r, KENAR, KENAR); return t; };
  const sakin = oturt('kapali')!, ham = pikseller(sakin).data, satir = (y: number) => { let a = -1, b = -1; for (let x = 0; x < YUZ; x++) if (ham[(y * YUZ + x) * 4 + 3]! > 90) { if (a < 0) a = x; b = x; } return [a, b] as const; };
  const by = Math.round(KENAR + bas.gy + bas.boy * bas.olcek - 6), ilkBoyun = boyunBul(ham, YUZ, by, GOZ * 0.05), { cene } = ilkBoyun, basOlcek = 1 / bas.olcek, boyunN = gy(g.boyun), kok = kokOlc(gr, boyunN[1]), ten = kok && tenRengi(gr, kok);
  // Boynun önüne sarkan başörtüsü düğümü veya sakal başındır; boynun ölçüsü ve çizimi onun arkasında kalan tenden alınır
  const sus = ten && basSusu(ham, YUZ, ilkBoyun, ten), temiz = sus && susuSil(ham, YUZ, ilkBoyun, sus, ten[0]), boyun: Boyun = temiz ? { ...ilkBoyun, kenar: temiz.kenar, tavan: boyunBul(temiz.d, YUZ, by, GOZ * 0.05).tavan } : ilkBoyun, boyunYuzu = temiz ? tuval(YUZ, YUZ) : sakin; if (temiz) kalem(boyunYuzu).putImageData(new ImageData(temiz.d as Uint8ClampedArray<ArrayBuffer>, YUZ, YUZ), 0, 0);
  const [b0, b1] = boyun.kenar(by), boyunEni = b1 - b0;
  // Çenenin altı: boynun önünde kalan yüzün üçte birindeki en alt nokta
  const cb = boyun.kenar(cene)[1], cx = Math.round(cb + (Math.max(...Array.from({ length: YUZ }, (_, y) => satir(y)[1])) - cb) * 0.35); let cy = YUZ - 1; while (cy > 0 && ham[(cy * YUZ + cx) * 4 + 3]! < 128) cy--; const ceneUcu: Nokta = cx > cb + 4 && cy > YUZ * 0.2 ? [cx - (b0 + b1) / 2, cy - by] : [boyunEni * 0.35, cene - by];
  // Yüzün önü: en çok öne çıkan sütun ve o çıkıntının alt satırı. Eşya buranın önüne gelmez
  const sag = Array.from({ length: YUZ }, (_, y) => satir(y)[1]), uc = Math.max(...sag), onu: Nokta = [uc - (b0 + b1) / 2, sag.findLastIndex((x) => x > b1 + (uc - b1) * 0.6) - by];
  const gecis = gecisi(boyun, kok ? (boyunN[1] - kok.ust) / basOlcek : 0), govdeY = (y: number) => boyunN[1] + (y - by) * basOlcek;
  const on = kok && yakaAyir(gr, boyunN[0], boyunN[1], kok, Math.round(govdeY(gecis.bas))), gd = kok && pikseller(gr), od = on && pikseller(on), govdeX = (x: number) => Math.round(boyunN[0] + (x - (b0 + b1) / 2) * basOlcek), ustler = Array.from({ length: YUZ }, (_, x) => { const X = govdeX(x); if (!od || X < 0 || X >= od.width) return Infinity; for (let y = 0; y < od.height; y++) if (od.data[(y * od.width + X) * 4 + 3]! > 128) return by + (y - boyunN[1]) / basOlcek; return Infinity; }), yakaUstu = (x: number) => ustler[x]!;
  const boyunR = boyunKatmani(boyunYuzu, boyun, gecis, kok && ((y) => { const [a, b] = kok.kenar(govdeY(y)), m = (b0 + b1) / 2; return [m + (a - boyunN[0]) / basOlcek, m + (b - boyunN[0]) / basOlcek]; }), (x, y) => { if (!gd) return 0; const X = govdeX(x), Y = Math.round(govdeY(y)), p = (Y * gd.width + X) * 4 + 3, disi = X < 0 || Y < 0 || X >= gd.width || Y >= gd.height, y1 = disi || !od ? 0 : od.data[p]! / 255; return y < by ? Math.max(y1, 1 - (disi ? 0 : gd.data[p]! / 255)) : y1; }, on ? boyunEni * UZAMA : 0), agizY = KENAR + s.agiz[1], yap = (yuz: HTMLCanvasElement, cenede: Float32Array | null = null): Bas => ({ resim: basKatmani(yuz, ham, boyun, yakaUstu, cenede, sus && ten), boyunResmi: boyunR, en: YUZ, boy: YUZ, boyun: [(b0 + b1) / 2, by], cene, ceneUcu, onu, agizlar: {}, goz: null, kas: null });
  const ana = yap(sakin), kapaliGoz = oturt('yuz-goz'), baslar = new Map<Duygu, Bas>([['sakin', ana]]); if (kapaliGoz) ana.goz = gozYamasi(sakin, kapaliGoz, kesin ? YUZ : agizY);
  const kapaliVeri = kesin ? pikseller(kapaliGoz!).data : null, cenesi = (g: Uint8ClampedArray) => kapaliVeri && degisenYer(g, kapaliVeri, YUZ, 0, 3), agizKoy = (ad: Sekil, t: HTMLCanvasElement, cenede: Float32Array | null = null) => { const g = pikseller(kagitta.get(ad)!).data, { acik } = agizAcildi(ham, pikseller(t).data, g, YUZ, (p) => { const x = (p % YUZ) - KENAR, y = Math.floor(p / YUZ) - KENAR; return x < 0 || y < 0 || x >= GOZ || y >= GOZ ? -1 : y * GOZ + x; }); if (acik || !ACIK_AGIZLAR.includes(ad)) ana.agizlar[ad] = basKatmani(t, ham, boyun, yakaUstu, cenede, sus && ten); else console.warn(`Kukla yüzü ${ad}: ağız açılmıyor`); };
  if (kapaliVeri) { const l = [...kagitta.keys()].map((ad) => [ad, pikseller(oturt(`yuz-agiz-${ad}`)!).data] as const), ust = agizUstu(l.map(([, g]) => g), YUZ); for (const [ad, g] of l) { const t = tuval(YUZ, YUZ); kalem(t).putImageData(new ImageData(agziKoy(ham, g, degisenYer(g, kapaliVeri, YUZ, ust)) as Uint8ClampedArray<ArrayBuffer>, YUZ, YUZ), 0, 0); agizKoy(ad, t, cenesi(g)); } }
  for (const [ad, y] of Object.entries(s.pozlar.get('kapali')!.yamalar) as [Sekil, { resim: CanvasImageSource; x: number; y: number; tam?: boolean }][]) { const t = tuval(YUZ, YUZ), c = kalem(t); if (y.tam) c.drawImage(y.resim, KENAR, KENAR); else { c.drawImage(sakin, 0, 0); c.drawImage(y.resim, y.x + KENAR, y.y + KENAR); } agizKoy(ad, t); }
  const g0 = ana.goz, gozAlt = g0 ? g0.y + (g0.resim as HTMLCanvasElement).height - PAY_GOZ : agizY * 0.8, kasYeri = g0 ? { y: g0.y + PAY_GOZ, goz: g0.y + (g0.resim as HTMLCanvasElement).height * 0.55 } : null; ana.kas = kasYeri;
  for (const d of IFADE_SIRASI) {
    const yuz = oturt(`yuz-${d}`); if (!yuz) continue; const veri = pikseller(yuz).data, b = yap(yuz, cenesi(veri)); b.kas = kasYeri; baslar.set(d, b); if (g0 && d !== 'kahkaha') b.goz = yuzeKirp((d === 'saskin' && kapaliGoz && gozYamasi(yuz, kapaliGoz, g0.y + (g0.resim as HTMLCanvasElement).height * 1.25)) || (d === 'kizgin' ? kasAltinda(g0, veri, ham, pikseller(kapaliGoz!).data) : g0), veri);
    // İfadeli yüz konuşurken gözü ve kaşı kendinindir, ağzı ve çenesi konuşan sakin yüzden gelir. Resim ilk istendiğinde kurulur
    let kay: readonly [number, number] | null = null; for (const ad of ['kapali', ...Object.keys(ana.agizlar)] as Sekil[]) { let y: HTMLCanvasElement | null = null; Object.defineProperty(b.agizlar, ad, { enumerable: true, get: () => (y ??= konusanYuz(yuz, ham, (ana.agizlar[ad] ?? ana.resim) as HTMLCanvasElement, (kay ??= kaymaBul(veri, ham, gozAlt - 12, gozAlt + 22)), gozAlt - 4, gozAlt + 14, cene)) }); }
  }
  const yb = bacak('yakinBacak'), uzakta = <T extends Uzuv>(u: T): T => ({ ...u, resim: golgele(u.resim as HTMLCanvasElement) });
  const eller = kk ? yeniKollar((u) => parca(kh!, kk.etiket, u.no, u), kk) : eskiKollar(Object.fromEntries(Object.entries(olcu.kollar).map(([ad, u]) => [ad, uzuv(ad, u!)])) as Record<El, Uzuv>), rahat = eller.yakin.rahat, kolOrani = Math.max(0.72, Math.min(1.2, (g.kalcaYakin[1] - g.omuzYakin[1] + EL_UCU * (yb.orta[1] - yb.kok[1]) - (rahat.boy - PAY - rahat.uc[1])) / kolBoyu(rahat))), uydur = <E extends string>(l: Kollar<E>, f: (u: Kol) => Kol = (u) => u) => Object.fromEntries(Object.entries<Kol | undefined>(l).map(([ad, u]) => [ad, f(kolBoyuUydur(u!, kolOrani))])) as Kollar<E>;
  const k: Omit<Kukla, 'boy'> = { govde: { resim: gr, on, en: gr.width, boy: gr.height, boyun: boyunN, omuzYakin: gy(g.omuzYakin), omuzUzak: gy(g.omuzUzak), kalcaYakin: gy(g.kalcaYakin), kalcaUzak: gy(g.kalcaUzak) }, kollar: uydur(eller.yakin), uzakKollar: uydur(eller.uzak, uzakta), yakinBacak: yb, uzakBacak: uzakta(bacak('uzakBacak')), baslar: baslar as Kukla['baslar'], basOlcek };
  const b = k.yakinBacak; return { ...k, boy: b.uc[1] - b.kok[1] + b.taban + (k.govde.kalcaYakin[1] - k.govde.boyun[1]) + (ana.boyun[1] - KENAR - s.tepe) * basOlcek };
}
