/** Yeni sürümün inmesi: özeti ve içi doğru olmayan paket kurulmaz. İndirme ve ZIP için Windows'un kendi araçları kullanılır. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { icerikYaz } from '../araclar/paketIci.mjs';
import { Guncelleme } from '../sunucu/guncelle.ts';
import { paketBul, type Surum } from '../sunucu/surum.ts';

const OZET = 'a'.repeat(64), cevap = (ek: object = {}) => ({ tag_name: 'v0.5.0', assets: [{ name: 'Baska.zip' }, { name: 'Arsevan-Studio.zip', size: 48e6, digest: `sha256:${OZET}`, browser_download_url: 'https://kotu.ornek/x.zip', ...ek }] });
it('inecek dosyanın adresi cevaptan alınmaz; boyutu veya özeti olmayan sürüm kendiliğinden kurulmaz', () => {
  expect(paketBul(cevap(), '0.5.0')).toEqual({ ad: 'arsevan-studio', surum: '0.5.0', boyut: 48e6, ozet: OZET, adres: 'https://github.com/benarsevan/arsevan-studio/releases/download/v0.5.0/Arsevan-Studio.zip' });
  for (const ek of [{ digest: null }, { digest: 'sha256:kisa' }, { digest: `md5:${OZET}` }, { size: 0 }, { size: 9e9 }, { size: '48' }, { name: 'x.zip' }]) expect(paketBul(cevap(ek), '0.5.0')).toBeNull(); expect(paketBul(null, '0.5.0')).toBeNull();
});

let kok = '', s: Server, adres = ''; const yaz = (k: string, d: Record<string, string>) => { for (const [y, ic] of Object.entries(d)) { mkdirSync(dirname(join(k, y)), { recursive: true }); writeFileSync(join(k, y), ic); } };
beforeEach(async () => { kok = mkdtempSync(join(tmpdir(), 'arsevan-guncelle-')); s = createServer((_, y) => { y.end(readFileSync(join(kok, 'yeni.zip'))); }); await new Promise<void>((r) => { s.listen(0, '127.0.0.1', r); }); adres = `http://127.0.0.1:${(s.address() as AddressInfo).port}/`; });
afterEach(async () => { s.closeAllConnections(); await new Promise((r) => { s.close(r); }); rmSync(kok, { recursive: true, force: true }); });
/** Kurulu program ve inecek ZIP. boz: paketin içini ZIP'ten önce değiştirir. */
function kurulu(o: { boz?: (paket: string) => void; ozet?: string; sistem?: string } = {}): Guncelleme {
  const p = join(kok, 'program'), paket = join(kok, 'yeni'); yaz(p, { 'baslat.mjs': 'eski' }); icerikYaz(kok, '0.4.0', '1'); yaz(paket, { 'AGENTS.md': 'yeni', 'program/acilis/kur.mjs': 'kur', 'program/parcalar/node-2/node.exe': 'node' }); icerikYaz(paket, '0.5.0', '2'); o.boz?.(paket);
  let zip = Buffer.from('zip değil'); if (process.platform === 'win32') { spawnSync(join(process.env.SystemRoot!, 'System32', 'tar.exe'), ['-a', '-cf', '../yeni.zip', 'AGENTS.md', 'program'], { cwd: paket }); zip = readFileSync(join(kok, 'yeni.zip')); }
  const parca = { ad: 'arsevan-studio', surum: '0.5.0', boyut: zip.length, ozet: o.ozet ?? createHash('sha256').update(zip).digest('hex'), adres }; return new Guncelleme({ kok: p, sistem: o.sistem ?? 'win32', surum: { calisan: '0.4.0', paket: parca, bak: () => Promise.resolve('0.5.0') } as unknown as Surum });
}
const bitsin = async (g: Guncelleme) => { await g.indir(); return vi.waitFor(async () => { const d = await g.durum(); if (d.hal === 'iniyor') throw new Error('sürüyor'); return d; }, { timeout: 15_000, interval: 20 }); };
it('kaynak koddan çalışan program ve macOS kendini güncellemez', async () => { expect(await kurulu({ sistem: 'darwin' }).indir()).toMatchObject({ yeni: '0.5.0', kurar: false, hal: 'bos' }); const g = kurulu(); rmSync(join(kok, 'program/icerik.json')); expect(await g.indir()).toMatchObject({ kurar: false, hal: 'bos' }); expect(() => g.kur()).toThrow('ARS-903'); });
it.runIf(process.platform === 'win32')('doğru paket iner ve hazırlanır; çalışan dosyalar kurulana kadar değişmez', async () => {
  const g = kurulu(), is = join(kok, 'program/parcalar/guncelleme'); expect(await bitsin(g)).toMatchObject({ hal: 'hazir', hata: null, kurar: true }); expect(readFileSync(join(kok, 'program/baslat.mjs'), 'utf8')).toBe('eski'); expect(existsSync(join(is, 'kur.mjs'))).toBe(false);
  expect(JSON.parse(readFileSync(join(is, 'eski.json'), 'utf8')).surum).toBe('0.4.0'); expect(JSON.parse(readFileSync(join(is, 'yeni.json'), 'utf8')).surum).toBe('0.5.0'); g.kur(); expect(readFileSync(join(is, 'kur.mjs'), 'utf8')).toBe('kur');
});
it.runIf(process.platform === 'win32').each([
  ['özeti tutmayan ZIP', { ozet: OZET }, 'ARS-901'], ['içinde değişmiş dosya olan paket', { boz: (p: string) => writeFileSync(join(p, 'AGENTS.md'), 'başka') }, 'ARS-903'], ['dosyası eksik paket', { boz: (p: string) => rmSync(join(p, 'program/parcalar'), { recursive: true }) }, 'ARS-903'],
  ['klasörün dışını gösteren liste', { boz: (p: string) => { const y = join(p, 'program/icerik.json'), j = JSON.parse(readFileSync(y, 'utf8')); j.dosyalar['../../../baslat.mjs'] = createHash('sha256').update('eski').digest('hex'); writeFileSync(y, JSON.stringify(j)); } }, 'ARS-903'],
] as const)('%s kurulmaz', async (_, o, hata) => { const g = kurulu(o); expect(await bitsin(g)).toMatchObject({ hal: 'bos', hata }); expect(() => g.kur()).toThrow('ARS-903'); expect(readFileSync(join(kok, 'program/baslat.mjs'), 'utf8')).toBe('eski'); });
