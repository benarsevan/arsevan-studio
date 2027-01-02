/** Zamana bağlı yumuşak geçişler. Hepsi kapalı formüldür: aynı an hep aynı değeri verir, kareler herhangi bir sırayla çizilebilir. */
import { kis } from '../sahne/zaman.ts';

/** Sönümlü yayın hedefe varışı. t: hedef değiştiğinden beri geçen saniye. 0'dan başlar, bir kez hafifçe aşıp 1'de durur. */
export function yayla(t: number, frekans: number, sonum: number): number {
  if (t <= 0) return 0; const w = 2 * Math.PI * frekans; if (sonum >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - sonum * sonum); return 1 - Math.exp(-sonum * w * t) * (Math.cos(wd * t) + ((sonum * w) / wd) * Math.sin(wd * t));
}
export interface Basamak { ms: number; deger: number; /** bu basamağa varış hızının çarpanı, yazılmazsa 1 */ hiz?: number }
/** Basamaklı hedefi yayla izler. gecikme: uzuvlar aynı anda kalkmaz (ms). */
export function izle(l: readonly Basamak[], ms: number, frekans = 2.6, sonum = 0.72, gecikme = 0): number {
  let v = l[0]?.deger ?? 0; for (let i = 1; i < l.length; i++) { const { ms: an, deger, hiz = 1 } = l[i]!, fark = deger - l[i - 1]!.deger; if (fark) v += fark * yayla((ms - an - gecikme) / 1000, frekans * hiz, sonum); } return v;
}
/** Bir kez gelip geçen vuruş: hızlı çıkar, yavaş iner. */
export function vurus(t: number, cikis: number, inis: number): number { if (t <= 0) return 0; if (t < cikis) { const u = t / cikis; return u * u * (3 - 2 * u); } const u = kis((t - cikis) / inis); return 1 - u * u * (3 - 2 * u); }
/** Tohumlu sayı, 0-1. */
export function tohum(n: number): number { let r = Math.imul((n | 0) ^ 0x6d2b79f5, 0x2c1b3c6d); r = Math.imul(r ^ (r >>> 15), 0x297a2d39); r ^= r >>> 13; return (r >>> 0) / 4294967296; }
/** Hiç durmayan yavaş gezinme, -1 ile 1 arası. t: saniye. Eşit olmayan iki dalga toplanır; tekrar ettiği fark edilmez. */
export const gezin = (t: number, no: number): number => 0.62 * Math.sin(2 * Math.PI * (0.29 * t + tohum(no * 37 + 1))) + 0.38 * Math.sin(2 * Math.PI * (0.47 * t + tohum(no * 37 + 2)));
/** Yavaş ve düzensiz salınım, -1 ile 1 arası. */
export function salin(t: number, no: number): number { const i = Math.floor(t), u = t - i, y = u * u * (3 - 2 * u), a = tohum(i * 71 + no * 977), b = tohum((i + 1) * 71 + no * 977); return 2 * (a + (b - a) * y) - 1; }
