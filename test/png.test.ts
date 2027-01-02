/** Firefox yarım inmiş PNG'yi hata vermeden açar; program dosyanın sonuna kadar indiğine kendisi bakar. */
import { afterEach, expect, it, vi } from 'vitest';
import { pngAc } from '../src/ice-al/png.ts';

const parca = (ad: string, n: number): number[] => [0, 0, n >> 8, n & 255, ...Buffer.from(ad), ...Array<number>(n).fill(7), 0, 0, 0, 0], TAM = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...parca('IHDR', 13), ...parca('IDAT', 600), ...parca('IEND', 0)]);
afterEach(() => { vi.unstubAllGlobals(); });
it('tarayıcı açsa da yarım PNG açılmaz; bütün PNG ve sonunda fazladan bayt olan PNG açılır', async () => {
  vi.stubGlobal('createImageBitmap', async () => ({ width: 64, height: 96 }));
  for (const n of [8, 20, 400, TAM.length - 12, TAM.length - 1]) await expect(pngAc(new Blob([TAM.slice(0, n)])), `${n} bayt`).rejects.toMatchObject({ kod: 'ARS-404' });
  for (const b of [[TAM], [TAM, new Uint8Array(40)]]) expect(await pngAc(new Blob(b))).toMatchObject({ en: 64, boy: 96 });
});
