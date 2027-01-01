import { readFileSync } from 'node:fs';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { projeCoz } from '../src/ortak.ts';
import { wavYaz } from '../src/ses/wav.ts';
import { kalanSure } from '../src/uretim/kalan.ts';
import { i420Yaz, isciSayisi, olcuKur, PAKET } from '../src/uretim/kare.ts';
import { oku } from '../sunucu/ffmpeg.ts';
import { yerineKoy } from '../sunucu/taslak.ts';
import { VideoIsleri } from '../sunucu/video.ts';

/** Başka bir programın (virüs tarayıcısı, yedekleme) tuttuğu dosya; kez kadar yazma ve ad değiştirme boşa çıkar. */
const tutulan = vi.hoisted(() => ({ ad: '', kez: 0 }));
vi.mock('node:fs/promises', async (asil) => { const m = await asil<typeof import('node:fs/promises')>(), bak = (y: string) => { if (tutulan.kez > 0 && y.endsWith(tutulan.ad)) { tutulan.kez--; throw Object.assign(new Error('EPERM: operation not permitted'), { code: 'EPERM' }); } }; return { ...m, rename: async (a: string, b: string) => { bak(b); await m.rename(a, b); }, writeFile: async (y: string, v: string | Buffer) => { bak(y); await m.writeFile(y, v); } }; });

const rgba = (en: number, boy: number, renk: (x: number, y: number) => readonly [number, number, number]) => { const k = new Uint8ClampedArray(en * boy * 4); for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) k.set([...renk(x, y), 255], (y * en + x) * 4); return k; };
describe('sıkıştırılmamış kare', () => {
  it('bilinen renkler BT.709 sınırlı aralıktaki karşılığını verir', () => { for (const [renk, yuv] of [[[0, 0, 0], [16, 128, 128]], [[255, 255, 255], [235, 128, 128]], [[255, 0, 0], [63, 102, 240]], [[0, 255, 0], [173, 42, 26]], [[0, 0, 255], [32, 240, 118]]] as const) { const c = new Uint8Array(24); i420Yaz(rgba(4, 4, () => renk), 4, 4, c); expect([c[0], c[15], c[16], c[19], c[20], c[23]]).toEqual([yuv[0], yuv[0], yuv[1], yuv[1], yuv[2], yuv[2]]); } });
  it('düz yer için kısa yol, uzun hesapla aynı sonucu verir', () => { for (let n = 0; n < 200; n++) { const r = [(n * 37) % 256, (n * 91) % 256, (n * 151) % 256] as const, duz = new Uint8Array(24), kirik = new Uint8Array(24); i420Yaz(rgba(4, 4, () => r), 4, 4, duz); i420Yaz(rgba(4, 4, (x) => (x === 3 ? [r[0] ^ 1, r[1], r[2]] : r)), 4, 4, kirik); expect([kirik[0], kirik[16], kirik[20]]).toEqual([duz[0], duz[16], duz[20]]); } });
  it('renk örneği soldaki pikselin hizasındadır: yatayda 1-2-1', () => { const c = new Uint8Array(24); i420Yaz(rgba(4, 4, (x) => (x === 1 ? [0, 0, 255] : [0, 0, 0])), 4, 4, c); expect([c[16], c[17]]).toEqual([156, 156]); });
  it('şerit şerit çevirmek bütün kareyle aynıdır', () => { const en = 16, boy = 24, k = rgba(en, boy, (x, y) => [(x * 13 + y * 7) % 256, (x * y) % 256, (y * 29) % 256]), tam = new Uint8Array(3 + en * boy * 1.5), parca = new Uint8Array(3 + en * boy * 1.5); i420Yaz(k, en, boy, tam, 3); for (let y = 0; y < boy; y += 8) i420Yaz(k.slice(y * en * 4, (y + 8) * en * 4), en, boy, parca, 3, y); expect(parca).toEqual(tam); });
});
it('az bellekte ve az çekirdekte daha az işçi açılır; ölçü kendiliğinden düşmez', () => {
  expect([isciSayisi(16, 8, 1.5), isciSayisi(16, undefined, 1.5), isciSayisi(8, 8, 1.5), isciSayisi(2, 8, 1.5)]).toEqual([3, 3, 2, 1]);
  expect([isciSayisi(16, 6, 1.5), isciSayisi(16, 4, 1.5), isciSayisi(16, 4, 1), isciSayisi(4, 4, 1.5)]).toEqual([2, 1, 2, 1]);
});
describe('kalan süre', () => {
  it('ilk saniyelerde bilinmez, sonra hıza göre azalır', () => { const k = kalanSure(1000); expect(k(10, 0)).toBeNull(); expect(k(30, 1000)).toBeNull(); const a = k(100, 4500)!, b = k(500, 24_500)!; expect(a).toBeGreaterThan(45); expect(a).toBeLessThan(55); expect(b).toBeLessThan(a); expect(k(1000, 49_500)).toBeGreaterThanOrEqual(1); });
  it('hız değişince son saniyelere uyar', () => { const k = kalanSure(1000); let an = 0, son = 0; for (let i = 1; i <= 20; i++) { an += 1000; son = k(i * 10, an) ?? 0; } for (let i = 1; i <= 20; i++) { an += 1000; son = k(200 + i * 20, an) ?? 0; } expect(son).toBeGreaterThan(20); expect(son).toBeLessThan(30); });
});
describe('ham kareyle video', () => {
  const ORNEK = projeCoz(JSON.parse(readFileSync('ornek/proje.json', 'utf8')), 'a'.repeat(16)), KARE = 6, BUYUK = olcuKur(1.5), KUCUK = olcuKur(1); let kok: string; beforeEach(async () => { kok = await mkdtemp(join(tmpdir(), 'arsevan-uretim-')); }); afterEach(async () => { await rm(kok, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); });
  const ses = Buffer.from(wavYaz(Float32Array.from({ length: (KARE / 24) * 48_000 }, (_, i) => 0.4 * Math.sin(i / 20)), 48_000)), paket = (n: number, { en, boy, bayt } = BUYUK) => { const b = Buffer.alloc(n * bayt, 128); for (let k = 0; k < n; k++) b.fill(180, k * bayt, k * bayt + en * boy); return b; };
  it('birkaç kare tek istekte gider; ölçü, kare sayısı ve renk bilgisi doğru çıkar', async () => {
    const v = new VideoIsleri(kok), id = await v.baslat(ORNEK, 24, KARE, 'ham'); await v.ses(id, ses); expect(await v.kare(id, 0, paket(PAKET))).toBe(PAKET); expect(await v.kare(id, PAKET, paket(KARE - PAKET))).toBe(KARE); const { rapor } = await v.bitir(id); expect(rapor).toMatchObject({ gecti: true, en: 1080, boy: 1920, kareler: KARE, fps: 24 });
    const y = await oku('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=color_range,color_space,color_transfer,color_primaries', '-of', 'default=nk=1:nw=1', v.cikti(id)]); expect(y.trim().split(/\s+/)).toEqual(['tv', 'bt709', 'bt709', 'bt709']); expect(await readdir(join(kok, 'gecici'))).toEqual([]);
  });
  it('seçilen ölçü yalnız o videoya uygulanır; başka ölçünün karesi kabul edilmez', async () => {
    const v = new VideoIsleri(kok), id = await v.baslat(ORNEK, 24, PAKET, 'ham', 1); await v.ses(id, ses); await expect(v.kare(id, 0, paket(1, BUYUK).subarray(1))).rejects.toMatchObject({ kod: 'ARS-501' }); expect(await v.kare(id, 0, paket(PAKET, KUCUK))).toBe(PAKET); expect((await v.bitir(id)).rapor).toMatchObject({ en: 720, boy: 1280, kareler: PAKET });
    for (const olcek of [2, 0, '1', null]) await expect(v.baslat(ORNEK, 24, KARE, 'ham', olcek)).rejects.toMatchObject({ kod: 'ARS-501' });
  });
  it.each(['.mp4', 'son.json'])('biten videonun %s dosyasını başka program kısa süre tutarsa video kaybolmaz, program yeniden açılınca da bulunur', async (ad) => {
    const bekle = vi.fn(async () => undefined), v = new VideoIsleri(kok, Date.now, (a, b) => yerineKoy(a, b, undefined, bekle)), id = await v.baslat(ORNEK, 24, PAKET, 'ham', 1); await v.ses(id, ses); await v.kare(id, 0, paket(PAKET, KUCUK)); Object.assign(tutulan, { ad, kez: 3 });
    const gunluk = vi.spyOn(console, 'error').mockImplementation(() => undefined), sonuc = await v.bitir(id).catch((h: Error) => h.message), soz = gunluk.mock.calls.length; gunluk.mockRestore(); tutulan.kez = 0;
    expect({ sonuc, soz }).toMatchObject({ sonuc: { rapor: { gecti: true } }, soz: 0 }); expect(await new VideoIsleri(kok).sonVideo(ORNEK.id)).toMatchObject({ id }); expect(bekle.mock.calls).toEqual([[5], [10], [20]]);
  });
  it('video yarıda durdurulunca FFmpeg hemen kapanır', async () => { const v = new VideoIsleri(kok), id = await v.baslat(ORNEK, 24, KARE, 'ham', 1); await v.ses(id, ses); await v.kare(id, 0, paket(PAKET, KUCUK)); await new Promise((r) => { setTimeout(r, 1000); }); const bas = performance.now(); await v.iptal(id); expect(performance.now() - bas).toBeLessThan(3000); expect(v.mesgul).toBe(false); });
  it('yarım kare, sırası bozuk paket ve fazla kare kabul edilmez', async () => { const v = new VideoIsleri(kok), id = await v.baslat(ORNEK, 24, KARE, 'ham'); await v.ses(id, ses); for (const [sira, b] of [[0, Buffer.alloc(BUYUK.bayt - 1)], [0, Buffer.alloc(0)], [1, paket(1)], [0, paket(KARE + 1)]] as const) await expect(v.kare(id, sira, b)).rejects.toMatchObject({ kod: 'ARS-501' }); await v.iptal(id); expect(await readdir(join(kok, 'gecici'))).toEqual([]); await expect(v.baslat(ORNEK, 24, KARE, 'bmp')).rejects.toMatchObject({ kod: 'ARS-501' }); });
});
