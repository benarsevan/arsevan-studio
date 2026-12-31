/** Boynu baştan ayırma: kesim yalnız boynun sütunlarındadır, sağdaki uzun çene kesim satırının altına inince de bütün kalır. */
import { describe, expect, it } from 'vitest';
import { basSusu, boyunBul, boynuSil, susuSil } from '../src/kukla/boyun.ts';

const W = 200, ALT = 170, TEN = [200, 160, 120], AGIZ = [120, 30, 30];
type Kutu = readonly [x0: number, y0: number, x1: number, y1: number, renk?: number[]];
/** Kutulardan yapılmış baş: kafa, soldaki boyun, istenirse çene. */
const cizim = (...kutular: Kutu[]) => { const d = new Uint8ClampedArray(W * W * 4); for (const [x0, y0, x1, y1, renk = TEN] of [[30, 20, 180, 100], [40, 100, 90, W], ...kutular] as Kutu[]) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([...renk, 255], (y * W + x) * 4); return d; };
const sil = (yuz: Uint8ClampedArray, sakin: Uint8ClampedArray) => { const d = yuz.slice(); boynuSil(d, sakin, W, boyunBul(sakin, W, ALT, 12)); return (x: number, y: number) => d[(y * W + x) * 4 + 3]!; };

describe('boyun', () => {
  it('sütunlarını kesim satırından bulur; soldaki saç ucunu ve sağdaki çeneyi boyun saymaz', () => {
    const b = boyunBul(cizim([20, 100, 28, 185], [120, 100, 180, 190]), W, ALT, 12); expect(b.kenar(ALT)).toEqual([40, 89]); expect(b.kenar(130)).toEqual([40, 89]); expect(b.ust).toBeGreaterThanOrEqual(98); expect(b.ust).toBeLessThanOrEqual(102); expect(b.cene).toBeGreaterThan(b.ust); expect(b.cene).toBeLessThan(ALT);
  });
  it('kesim satırının altına inen çene silinmez ve soldurulmaz, boyun silinir', () => {
    const sakin = cizim([120, 100, 180, 190]), a = sil(sakin, sakin); for (const [x, y] of [[122, 150], [150, 160], [150, 172], [178, 188]] as const) expect(a(x, y), `çene ${x},${y}`).toBe(255); for (const [x, y] of [[41, 165], [65, 172], [88, 190]] as const) expect(a(x, y), `boyun ${x},${y}`).toBe(0);
  });
  it('açılan ağzın boynun önüne düşen çenesi de kesim satırında kalır', () => {
    const sakin = cizim([120, 100, 180, 130]), a = sil(cizim([70, 100, 180, 190, AGIZ]), sakin); for (const [x, y] of [[85, 150], [86, 165], [100, 178], [150, 188]] as const) expect(a(x, y), `çene ${x},${y}`).toBeGreaterThan(250); expect(a(50, 172)).toBe(0);
  });
  it('kısa boyunda çene boynun sütunlarına iner; çizgisi başta kalır, altındaki boyun silinir', () => {
    const CIZGI = [20, 18, 16], sakin = cizim([30, 100, 180, 140], [30, 140, 180, 148, CIZGI]), b = boyunBul(sakin, W, ALT, 12), a = sil(sakin, sakin); expect(b.tavan(65)).toBeGreaterThanOrEqual(146); expect(b.tavan(65)).toBeLessThanOrEqual(150); for (const y of [120, 142, 146]) expect(a(65, y), `çene ${y}`).toBe(255); expect(a(65, 172)).toBe(0);
  });
  it('yakanın önünde baştan kalan boyun durmaz', () => {
    const sakin = cizim(), d = sakin.slice(), b = boyunBul(sakin, W, ALT, 12); boynuSil(d, sakin, W, b, (x) => (x < 60 ? 125 : Infinity)); const yer = (x: number, y: number) => d[(y * W + x) * 4 + 3]!; expect(yer(45, 126)).toBe(0); expect(yer(80, 126)).toBeGreaterThan(200); expect(yer(45, 60)).toBe(255);
  });
  describe('baştan boynun önüne sarkan süs', () => {
    const FULAR = [180, 50, 85], CIZGI = [20, 18, 16], KOYU = [150, 118, 88], ten = [200, 160, 120] as const, BEYAZ = [235, 232, 228] as const, dugum: Kutu[] = [[52, 96, 78, 160, CIZGI], [56, 90, 74, 156, FULAR]], bul = (d: Uint8ClampedArray) => { const b = boyunBul(d, W, ALT, 12); return { b, sus: basSusu(d, W, b, [ten]) }; };
    it('düğüm bütün hâliyle başta kalır, çevresindeki boyun silinir', () => {
      const d = cizim(...dugum), { b, sus } = bul(d); for (const [x, y] of [[65, 150], [54, 140], [65, 158]] as const) expect(sus![y * W + x], `düğüm ${x},${y}`).toBe(1); expect(sus![150 * W + 44]).toBe(0);
      const v = d.slice(); boynuSil(v, d, W, b, undefined, sus); const a = (x: number, y: number) => v[(y * W + x) * 4 + 3]!; expect(a(65, 150)).toBe(255); expect(a(65, 154)).toBe(255); expect(a(44, 168)).toBe(0);
    });
    it('düğümün arkası tenle dolar', () => {
      const d = cizim(...dugum), { b, sus } = bul(d), t = susuSil(d, W, b, sus!, ten); for (const y of [120, 140, 155]) for (let j = 0; j < 3; j++) expect(Math.abs(t.d[(y * W + 65) * 4 + j]! - TEN[j]!)).toBeLessThan(10); expect(t.kenar(140)).toEqual([40, 89]);
    });
    it('boynun gölgesi, kolye ve tenle aynı renkteki çene süs sayılmaz', () => { for (const d of [cizim(), cizim([40, 100, 60, W, KOYU]), cizim([45, 145, 85, 158, FULAR]), cizim([60, 100, 180, 160])]) expect(bul(d).sus).toBeNull(); });
    it('göğse inen beyaz tüy gövdede de varsa boynundur', () => { const d = cizim([55, 90, 75, W, [...BEYAZ]]), b = boyunBul(d, W, ALT, 12); expect(basSusu(d, W, b, [ten])).not.toBeNull(); expect(basSusu(d, W, b, [ten, BEYAZ])).toBeNull(); });
    it('boyun gövdeden başka renkte çizilmişse hiçbir yer süs sayılmaz', () => { const d = cizim([40, 100, 90, W, FULAR]); expect(bul(d).sus).toBeNull(); });
  });
});
