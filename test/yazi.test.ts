import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parcaIndir, yaziHazirMi } from '../acilis/indir.mjs';
import { benzerlik, type Kelime, metinYap, oturt } from '../src/ses/kelime.ts';
import { sozleriCikar, Yazici, zamanla } from '../sunucu/yazi.ts';

const D: Kelime[] = [{ soz: 'Şemsiyemi', bas: 100, son: 700 }, { soz: 'evde', bas: 700, son: 1000 }, { soz: 'unuttuğum', bas: 1000, son: 1500 }, { soz: 'için', bas: 1500, son: 1800 }, { soz: 'hızlandım.', bas: 1800, son: 2400 }], zaman = (l: Kelime[]) => l.map((k) => [k.bas, k.son]);
describe('söz zamanları', () => {
  it('bir söz düzelince ötekilerin zamanı değişmez', () => { const y = oturt(D, 'Şemsiyemi evde unuttuğum için ıslandım!'); expect(y.at(-1)).toEqual({ soz: 'ıslandım!', bas: 1800, son: 2400 }); expect(zaman(y)).toEqual(zaman(D)); });
  it('eklenen söz komşusunun içine girer, sonrakiler yerinde kalır', () => { const y = oturt(D, 'Şemsiyemi yine evde unuttuğum için hızlandım.'); expect(y).toHaveLength(6); expect(y[0]!.bas).toBe(100); expect(y[1]!.son).toBe(700); expect(y[1]!.bas).toBeGreaterThan(300); expect(zaman(y).slice(2)).toEqual(zaman(D).slice(1)); });
  it('silinen söz ötekileri oynatmaz', () => { expect(zaman(oturt(D, 'Şemsiyemi unuttuğum için hızlandım.'))).toEqual(zaman(D).filter((_, i) => i !== 1)); });
  it('kişinin önceden yazdığı yazı kalır, zamanlar ona oturur', () => { const y = oturt(D, 'şemsiyemi, evde unuttuğum için ıslandım'); expect(metinYap(y)).toBe('şemsiyemi, evde unuttuğum için ıslandım'); expect(y.map((k) => k.bas)).toEqual(D.map((k) => k.bas)); });
  it('bambaşka ve daha uzun yazıda da zaman geri gitmez, sesin dışına çıkmaz', () => { for (const m of ['bir iki üç dört beş altı yedi sekiz dokuz on', 'x', 'evde evde evde evde evde evde evde']) { const y = oturt(D, m); expect(metinYap(y)).toBe(m); y.forEach((k, i) => { expect(k.son).toBeGreaterThanOrEqual(k.bas); expect(k.bas).toBeGreaterThanOrEqual(i ? y[i - 1]!.bas : 100); expect(k.son).toBeLessThanOrEqual(2400); }); } });
  it('boş yazıda veya duyulan yokken söz çıkmaz', () => { expect(oturt(D, ' ')).toEqual([]); expect(oturt([], 'söz')).toEqual([]); });
  it('okunan yazı benzer, başka yazı benzemez', () => { expect(benzerlik(D, 'Şemsiyemi evde unuttuğum için ıslandım')).toBeGreaterThan(0.85); expect(benzerlik(D, 'Kedim bugün hiç uyumadı')).toBeLessThan(0.6); });
});
describe('duyulan sözler', () => {
  const t = (text: string, t_dtw: number) => ({ text: Buffer.from(text).toString('latin1'), t_dtw, offsets: { from: 0 } });
  it('iki parçaya bölünen Türkçe harf birleşir, müzik notu atılır', () => { const s = Buffer.from('ş'), json = JSON.stringify({ transcription: [{ tokens: [t('[_BEG_]', -1), t(' ', 20), { ...t('', 24), text: s.subarray(0, 1).toString('latin1') }, { ...t('', 25), text: s.subarray(1).toString('latin1') }, t('ey', 30), t(',', 34), t(' [', 40), t('Müzik', 41), t(']', 42), t(' iki', 60)] }] }); expect(sozleriCikar(json)).toEqual([{ soz: 'şey,', an: 200 }, { soz: 'iki', an: 600 }]); });
  it('cümlenin ilk sözü konuşmanın başına oturur, boşluktaki söz atılır', () => { const y = zamanla([{ soz: 'Bir', an: 640 }, { soz: 'iki.', an: 1100 }, { soz: 'Üç', an: 4170 }, { soz: 'dört.', an: 4600 }, { soz: 'Altyazı', an: 9000 }], [{ bas: 500, son: 1500 }, { bas: 4000, son: 5000 }]); expect(y).toEqual([{ soz: 'Bir', bas: 500, son: 950 }, { soz: 'iki.', bas: 950, son: 1500 }, { soz: 'Üç', bas: 4000, son: 4450 }, { soz: 'dört.', bas: 4450, son: 5000 }]); });
});
describe.runIf(process.platform === 'win32')('parça indirme', () => {
  const VERI = Buffer.alloc(300_000, 'arsevan'), ozet = createHash('sha256').update(VERI).digest('hex'); let kok: string, s: Server, port: number, istekler: string[], yanit: 'saglam' | 'kes' | 'bozuk';
  beforeEach(async () => {
    kok = await mkdtemp(join(tmpdir(), 'arsevan-ğş-')); istekler = []; yanit = 'saglam'; s = createServer((i, y) => {
      if (i.url !== '/x') { y.statusCode = 404; y.end(); return; }   // yan yana koşan başka testin kapı yoklaması indirmenin yanıtını harcamasın
      const bas = Number(/^bytes=(\d+)-/.exec(i.headers.range ?? '')?.[1] ?? 0); istekler.push(i.headers.range ?? ''); if (yanit === 'bozuk') { y.end(Buffer.alloc(VERI.length, 'x')); return; } if (bas) y.writeHead(206, { 'Content-Range': `bytes ${bas}-${VERI.length - 1}/${VERI.length}`, 'Content-Length': VERI.length - bas }); else y.writeHead(200, { 'Content-Length': VERI.length });
      if (yanit === 'kes') { yanit = 'saglam'; y.write(VERI.subarray(bas, bas + 120_000), () => setImmediate(() => y.destroy())); } else y.end(VERI.subarray(bas));
    }); await new Promise<void>((r) => { s.listen(0, '127.0.0.1', r); }); port = (s.address() as AddressInfo).port;
  });
  afterEach(async () => { s.closeAllConnections(); await new Promise((r) => { s.close(r); }); await rm(kok, { recursive: true, force: true, maxRetries: 5 }); });
  const parca = (p = port) => ({ ad: 'deneme', surum: '1', uzanti: 'bin', boyut: VERI.length, ozet, adres: `http://127.0.0.1:${p}/x` }), yol = () => join(kok, 'parcalar', 'indirme', 'deneme-1.bin');
  it('yarıda kesilince kaldığı yerden sürer', async () => { yanit = 'kes'; expect(await parcaIndir(parca(), { kok })).toBe('tamam'); expect(istekler[0]).toBe(''); expect(istekler[1]).toMatch(/^bytes=[1-9]\d*-$/); expect((await readFile(yol())).equals(VERI)).toBe(true); });
  it('bozuk dosya kullanılmaz ve diskte kalmaz', async () => { yanit = 'bozuk'; expect(await parcaIndir(parca(), { kok })).toBe('bozuk'); expect(istekler).toHaveLength(2); expect(existsSync(yol())).toBe(false); });
  it('internet yokken inen kısım durur', async () => { const kapali = await new Promise<number>((r) => { const k = createServer(); k.listen(0, '127.0.0.1', () => { const { port: n } = k.address() as AddressInfo; k.close(() => r(n)); }); }); const dur = new AbortController(); yanit = 'kes'; expect((await fetch(`http://127.0.0.1:${port}/api/durum`)).status).toBe(404); expect(istekler).toEqual([]); const ilk = parcaIndir(parca(), { kok, sinyal: dur.signal, basla: (once) => { if (once) dur.abort(); } }); expect(await ilk).toBe('durdu'); const { size } = await stat(yol()); expect(size).toBeGreaterThan(0); expect(await parcaIndir(parca(kapali), { kok })).toBe('internet'); expect((await stat(yol())).size).toBe(size); }, 15_000);   // GitHub'ın Windows'unda kapalı kapıya her bağlanma 2 saniye sürer, dört deneme 8 saniye eder
  it('sayfa sonucu kod olarak görür; hazır değilken yazıya dökmez', async () => { yanit = 'bozuk'; const y = new Yazici({ kok, parcalar: [parca(), parca()] }); expect(y.indir().iniyor).toBe(true); await expect.poll(() => y.durum().iniyor, { interval: 20, timeout: 4000 }).toBe(false); expect(y.durum()).toMatchObject({ hazir: false, hata: 'ARS-702' }); expect(yaziHazirMi(kok)).toBe(false); await expect(y.dok(new Float32Array(10), new AbortController().signal)).rejects.toMatchObject({ kod: 'ARS-703' }); });
});
