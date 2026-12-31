/** Baş resminde boynu başın geri kalanından ayırır. Karakter sağa bakar: boyun sol yandadır, uzun yüzün çenesi boynun sağında kesim satırının altına inebilir. */

/** ust: çenenin altındaki ilk satır, cene: boynun büküldüğü ilk satır, alt: boynun gövdeye oturduğu satır, kenar: satırdaki sol ve sağ kenarı, tavan: sütunda boynun göründüğü ilk satır; üstünde çenenin çizgisi veya yele durur. */
export interface Boyun { ust: number; cene: number; alt: number; kenar: (y: number) => readonly [sol: number, sag: number]; tavan: (x: number) => number }
type Veri = Uint8ClampedArray;
const DOLU = 90;
/** Satırdaki dolu aralıklar. */
function araliklar(d: Veri, W: number, y: number): [number, number][] { const l: [number, number][] = []; for (let x = 0, a = -1; x <= W; x++) { const var_ = x < W && d[(y * W + x) * 4 + 3]! > DOLU; if (var_ && a < 0) a = x; if (!var_ && a >= 0) { l.push([a, x - 1]); a = -1; } } return l; }
/** Boynu kesim satırından yukarı izler. Satırda birkaç parça varsa boyun, soldan ilk geniş parçadır; saç ucu dardır, çene sağdadır. enAz: boynun en az boyu. */
export function boyunBul(d: Veri, W: number, alt: number, enAz: number): Boyun {
  const son = alt - 6, hepsi = araliklar(d, W, son), ilk = hepsi.find(([a, b]) => b - a > W * 0.07) ?? hepsi[0] ?? [0, W - 1], en = ilk[1] - ilk[0], kenarlar: (readonly [number, number])[] = []; let once: readonly [number, number] = ilk;
  kenarlar[son] = ilk; let y = son; for (; y > W * 0.3; y--) { const r = araliklar(d, W, y - 1).map((p) => [p, Math.min(p[1], once[1]) - Math.max(p[0], once[0])] as const).sort((p, q) => q[1] - p[1])[0]; if (!r || r[1] <= 0 || r[0][1] - r[0][0] > en * 1.3) break; once = r[0]; kenarlar[y - 1] = once; }
  // Boynun üstü çenenin altında başlar; ölçülen satırın yukarısında son kenar sürer
  const ust = y;
  const kenar = (s: number) => kenarlar[Math.max(ust, Math.min(son, Math.floor(s)))]!, sinir = Math.max(1, Math.round(ust - W * 0.25)), koyu = (p: number) => d[p * 4]! + d[p * 4 + 1]! + d[p * 4 + 2]! < 200, cizgi = (p: number) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!koyu(p + j * W + i)) return false; return true; };
  // Boynun içi alttan yukarı dolar ve kalın dış çizgide durur: kısa boyunda çene boynun sütunlarına iner
  const ic = new Uint8Array(W * (son + 1)), sira: number[] = [], tepe = new Float64Array(W).fill(Infinity), ekle = (x: number, s: number) => { const p = s * W + x; if (s < sinir || s > son || ic[p] || d[p * 4 + 3]! < 128 || cizgi(p)) return; const [a, b] = kenar(s); if (x < a - 1 || x > b + 1) return; ic[p] = 1; tepe[x] = Math.min(tepe[x]!, s); sira.push(p); };
  for (let x = Math.max(1, ilk[0]); x <= Math.min(W - 2, ilk[1]); x++) ekle(x, son); while (sira.length) { const p = sira.pop()!, x = p % W, s = (p - x) / W; ekle(x - 1, s); ekle(x + 1, s); ekle(x, s - 1); ekle(x, s + 1); }
  // Boynun kendi dış çizgisine değen sütun ölçü vermez, en yakın iç sütuna uyar
  const gecerli = Array.from(tepe, (t, x) => t < Infinity && x > kenar(t)[0] + YAN + 5 && x < kenar(t)[1] - YAN - 5), tavanlar = Array.from(tepe, (_, x) => { for (let i = 0; i < W; i++) for (const n of [x - i, x + i]) if (gecerli[n]) return tepe[n]!; return -Infinity; });
  return { alt, ust, tavan: (x) => tavanlar[x] ?? -Infinity, kenar, cene: Math.min(alt - enAz, alt - (alt - ust) * 0.62) };
}
/** Boynun kenarının dışında kalan ve boynun başka türlü çizilmiş kenarı sayılan pay. */
const YAN = 9, INCE = 24;
/** Baş eğilince boynun baştaki ucu yakanın üstüne binmesin diye bırakılan boşluk. */
const DONME = 16;
/** Rengin tona göre farkı; gölge ve ışık aynı ton sayılır. */
const tonFarki = (d: Veri, i: number, [r, g, b]: Renk): number => { const t = d[i]! + d[i + 1]! + d[i + 2]! || 1, u = r + g + b || 1; return Math.abs(d[i]! / t - r / u) + Math.abs(d[i + 1]! / t - g / u) + Math.abs(d[i + 2]! / t - b / u); };
export type Renk = readonly [r: number, g: number, b: number];
/** Bundan çok ayrılan renk ten değildir. */
const BASKA_TON = 0.13, /** süsün dış çizgisinin en çok kalınlığı, başın enine oranla */ CIZGI = 0.028;
/** Baştan boynun önüne sarkan süs: başörtüsünün düğümü, uzun sakal, öne düşen saç. Boyun gibi silinmez, başla birlikte döner. ten: gövdedeki boynun renkleri; göğse inen beyaz tüy gövdede de sürer, süs değildir. Başa değmeyen kolye ve yaka süs sayılmaz. Süs yoksa null; varsa 1 olan pikseller süstür. */
export function basSusu(d: Veri, W: number, { ust, cene, alt, kenar, tavan }: Boyun, ten: readonly Renk[]): Float32Array | null {
  const y0 = Math.max(0, Math.round(ust - W * 0.05)), y1 = Math.min(d.length / 4 / W, alt + 7), isik = (p: number) => d[p * 4]! + d[p * 4 + 1]! + d[p * 4 + 2]!, dolu = (p: number) => d[p * 4 + 3]! > 128, tur = new Uint8Array(W * y1); let tenli = 0, baska = 0;
  for (let y = y0; y < y1; y++) { const [a, b] = kenar(y); for (let x = Math.max(1, a - YAN); x <= Math.min(W - 2, b + YAN); x++) { const p = y * W + x; if (!dolu(p) || isik(p) < 200) continue; const o = ten.every((r) => tonFarki(d, p * 4, r) > BASKA_TON); if (o) tur[p] = 1; if (y >= cene && y < alt) o ? baska++ : tenli++; } }
  // Boynun kendisi tene benzemiyorsa iki kağıt başka renkte çizilmiştir; neyin süs olduğu bilinmez
  if (!baska || tenli < baska * 0.4) return null;
  const sus = new Float32Array(W * (d.length / 4 / W)), en = kenar(alt - 7)[1] - kenar(alt - 7)[0]; let cephe: number[] = [], n = 0;
  for (let y = y0; y < y1; y++) for (let x = 1; x < W - 1; x++) { if (tur[y * W + x] !== 1) continue; const l = [y * W + x]; tur[l[0]!] = 2; let tepe = y, altta = 0; for (let i = 0; i < l.length; i++) { const p = l[i]!, Y = Math.floor(p / W); tepe = Math.min(tepe, Y); if (Y > Math.max(cene, tavan(p % W))) altta++; for (const q of [p - 1, p + 1, p - W, p + W]) if (tur[q] === 1) { tur[q] = 2; l.push(q); } } if (tepe >= cene || altta < en) continue; for (const p of l) sus[p] = 1; cephe.push(...l); n += altta; }
  if (!n) return null;
  // Süsün koyu dış çizgisi ve yumuşak kenarı da süstür
  for (let k = Math.round(W * CIZGI); k > 0; k--) { const yeni: number[] = []; for (const p of cephe) for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= y0 * W && q < y1 * W && !sus[q] && d[q * 4 + 3]! > 8 && isik(q) < 260) { sus[q] = 1; yeni.push(q); } cephe = yeni; }
  return sus;
}
/** Süsün arkasında kalan boyun: süs silinir, yeri iki yanındaki tenle dolar. Boynun süsle örtülen kenarı altındaki satırlardan sürer. */
export function susuSil(d: Veri, W: number, { alt, kenar }: Boyun, sus: Float32Array, ten: Renk): { d: Veri; kenar: Boyun['kenar'] } {
  const v = d.slice(), H = d.length / 4 / W, son = Math.min(H, alt + 7), kenarlar: [number, number][] = [], ilk = sus.indexOf(1), y0 = Math.floor(ilk / W), dolu = (x: number, y: number) => d[(y * W + x) * 4 + 3]! > DOLU, kirli = (x: number, y: number) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (sus[(Math.min(H - 1, y + j)) * W + x + i]) return true; return false; }, CIZ = Math.round(W * CIZGI);
  let sag = -1, sol = -1, sagY = son - 1, solY = son - 1; for (let y = son - 1; y >= y0; y--) { const [a, b] = kenar(y), A = Math.round(a), B = Math.round(b); if (sol < 0 || (!kirli(A, y) && Math.abs(A - sol) < 6)) { sol = A; solY = y; } if (sag < 0 || (!kirli(B, y) && Math.abs(B - sag) < 6)) { sag = B; sagY = y; } kenarlar[y] = [sol, sag];
    const isikli = (x: number) => { const i = (y * W + x) * 4; return !kirli(x, y) && dolu(x, y) && d[i]! + d[i + 1]! + d[i + 2]! > 260 && tonFarki(d, i, ten) < BASKA_TON; }, renk = (x: number, yon: 1 | -1): Renk | null => { for (let n = 0; x > sol && x < sag; x += yon) if (isikli(x) && ++n > 2) { const i = (y * W + x) * 4; return [d[i]!, d[i + 1]!, d[i + 2]!]; } return null; };
    for (let x = Math.max(2, sol - 3 * YAN); x < Math.min(W - 2, sag + 6 * YAN); x++) { if (!kirli(x, y)) continue; const i = (y * W + x) * 4; if (x < sol || x > sag) { v[i + 3] = 0; continue; }
      const kopya = x < sol + CIZ ? (solY * W + x) * 4 : x > sag - CIZ ? (sagY * W + x) * 4 : -1; if (kopya >= 0) { for (let j = 0; j < 4; j++) v[i + j] = d[kopya + j]!; continue; }
      let l = x, r = x; while (l > sol && kirli(l, y)) l--; while (r < sag && kirli(r, y)) r++; const L = renk(l, -1) ?? renk(r, 1) ?? ten, R = renk(r, 1) ?? L, t = (x - l) / Math.max(1, r - l), h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, tane = (h - Math.floor(h) - 0.5) * 12; for (let j = 0; j < 3; j++) v[i + j] = L[j]! + (R[j]! - L[j]!) * t + tane; v[i + 3] = 255; } }
  return { d: v, kenar: (y) => kenarlar[Math.max(y0, Math.min(son - 1, Math.floor(y)))] ?? kenar(y) };
}
/** Yüzden boynu siler, d değişir. sakin: aynı düzendeki sakin baş. Boynun sütunlarında çenenin altı yavaşça saydamlaşır, aşağısı boyun katmanından gelir; tavanın üstü başındır, kalır; ağzı açılan yüzün boynun önüne düşen çenesi kalır. yaka: sütunda kumaşın başladığı satır; baştaki boyun kumaşın üstüne taşmaz. cenede: çenenin veya sakalın kesin bilinen yeri, 0-1; boynun önünde de silinmez. */
export function boynuSil(d: Veri, sakin: Veri, W: number, { ust, cene, alt, kenar, tavan }: Boyun, yaka: (x: number) => number = () => Infinity, cenede: Float32Array | null = null): void {
  const y0 = Math.floor(Math.min(ust - 12, cene)), H = d.length / 4 / W - y0, T = W + 1, gecis = (alt - cene) * 0.45, say = (dolu: (p: number) => boolean) => { const top = new Int32Array(T * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0, n = 0; x < W; x++) { if (dolu(y * W + x)) n++; top[(y + 1) * T + x + 1] = top[y * T + x + 1]! + n; } return (x: number, y: number, R: number) => { const a = Math.max(0, x - R), b = Math.min(W, x + R + 1), u = Math.max(0, y - R), n = Math.min(H, y + R + 1); return (top[n * T + b]! - top[u * T + b]! - top[n * T + a]! + top[u * T + a]!) / ((b - a) * (n - u)); }; };
  // Sakin yüzden farklı ve geniş yer çenedir; ince çizgi, boynun başka türlü çizilmiş kenarıdır ve atılır
  const kaynak = d.slice(y0 * W * 4), alti = sakin.subarray(y0 * W * 4), fark = say((p) => { let n = 0; for (let j = 0; j < 4; j++) n += Math.abs(kaynak[p * 4 + j]! - alti[p * 4 + j]!); return kaynak[p * 4 + 3]! > 128 && n > 170; }), govde = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kaynak[(y * W + x) * 4 + 3]! > 128 && fark(x, y, 6) > 0.6) govde[y * W + x] = 1; const genis = say((p) => !!govde[p]);
  // Boynun kesildiği satırlarda yalnız yandaki çeneye bağlı yer kalır
  const bagli = new Uint8Array(W * H), sira: number[] = []; for (let y = 0; y < H; y++) { const b = kenar(y + y0)[1]; for (let x = b + INCE; x < W; x++) if (kaynak[(y * W + x) * 4 + 3]! > 128) { bagli[y * W + x] = 1; sira.push(y * W + x); } } while (sira.length) { const p = sira.pop()!, x = p % W; for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < bagli.length && !bagli[q] && govde[q]) { bagli[q] = 1; sira.push(q); } } const yakin = say((p) => !!bagli[p]);
  for (let y = 0; y < H; y++) {
    const Y = y + y0, [a, b] = kenar(Y), sonlar = (x: number) => Math.min(cene + gecis, Math.max(ust - 6, yaka(x) - DONME)); for (let x = 0; x < W; x++) {
      const p = y * W + x, i = (Y * W + x) * 4 + 3; if (!d[i]) continue; const acik = Math.max(cenede?.[Y * W + x] ?? 0, Math.min(1, genis(x, y, 8) * 8)); if (x >= a - YAN && x <= b + YAN) { if (Y < tavan(x)) continue; const son = sonlar(x), bas = Math.max(y0, son - gecis), solma = Math.max(0, Math.min(1, 1 - (Y - bas) / Math.max(1, son - bas))); d[i] = d[i]! * Math.max(solma, Y < alt - 16 ? acik : Math.min(acik, Math.max(cenede?.[Y * W + x] ?? 0, yakin(x, y, 4) * 4))); continue; }
      // Boynun yanı: sakin başta da olan veya geniş olan yer başındır
      if (x < a - INCE || x > b + INCE || alti[p * 4 + 3]! > 20 || Y < cene + gecis) continue; d[i] = d[i]! * acik;
    }
  }
}
