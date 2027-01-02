/** Microsoft Store paketi: açılış programı kişinin klasörüne kurar, yeniler ve kişinin dosyalarına dokunmaz. */
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { acDerle } from '../araclar/magaza.mjs';
import { eskiSoz, magazaSozu, sdkBul, tanitim } from '../araclar/magazaIci.mjs';

it('Store sözünde çift tıklama ve ZIP kalmaz', () => {
  expect(magazaSozu("'Sonra buradaki Arsevan-Studio dosyasına yeniden çift tıkla.'")).toBe("'Sonra Başlat menüsünden Arsevan Studio’yu yeniden aç.'");
  expect(magazaSozu('Kişiden bu klasördeki Arsevan-Studio dosyasına bir kez çift tıklamasını iste')).toBe('Kişiden Başlat menüsünden Arsevan Studio’yu bir kez açmasını iste');
  for (const ad of ['Arsevan-Studio.cmd', 'studio.cmd', 'studio.mjs', 'acilis/OKU.txt', 'acilis/sozler.mjs', 'acilis/indir.mjs', 'src/hatalar.ts', 'sunucu/ajan.ts', 'src/ajan/isci.ts']) expect([ad, eskiSoz(magazaSozu(readFileSync(join(import.meta.dirname, '..', ad), 'utf8')))]).toEqual([ad, '']);
  expect(magazaSozu(readFileSync(join(import.meta.dirname, '..', 'acilis/OKU.txt'), 'utf8'))).not.toContain('Yeni sürüm çıktı, güncelle');
  expect(eskiSoz('echo Arsevan-Studio dosyasına tıkla')).not.toBe('');
});
it('tanıtım dosyası sürümü ve kimliği yazar, bozuk sürümü kabul etmez', () => {
  const t = tanitim({ ad: 'A.B', yayinci: 'CN="X" & Y', yayinciAdi: 'Arsevan' }, '1.2.3'); expect(t).toContain('Version="1.2.3.0"'); expect(t).toContain('Publisher="CN=&quot;X&quot; &amp; Y"'); expect(() => tanitim({ ad: 'A', yayinci: 'B', yayinciAdi: 'C' }, '1.2')).toThrow('Sürüm');
});
it('en yeni Windows SDK seçilir', () => { expect(sdkBul(['x64', '10.0.9000.0', '10.0.26100.0', '10.0.22621.0'], 'k')).toBe(join('k', '10.0.26100.0', 'x64')); expect(sdkBul(['x64'], 'k')).toBe(''); });

describe.runIf(process.platform === 'win32')('açılış programı', () => {
  let kok: string, kaynak: string, ev: string, hedef: string; const yaz = (y: string, ic: string) => { mkdirSync(dirname(y), { recursive: true }); writeFileSync(y, ic); }, oku = (ad: string) => readFileSync(join(hedef, ad), 'utf8');
  const surum = (ic: string, kod = 7) => { rmSync(kaynak, { recursive: true, force: true }); yaz(join(kaynak, 'Arsevan-Studio.cmd'), `@exit /b ${kod}\r\n`); yaz(join(kaynak, 'AGENTS.md'), ic); yaz(join(kaynak, 'sahneler', 'fis.js'), ic); yaz(join(kaynak, 'program', 'baslat.mjs'), ic); yaz(join(kaynak, 'program', 'magaza.json'), ic); };
  const ac = () => spawnSync(join(kok, 'ArsevanStudio.exe'), { env: { ...process.env, USERPROFILE: ev }, encoding: 'utf8', input: '', timeout: 4000 });
  beforeAll(() => { kok = mkdtempSync(join(tmpdir(), 'arsevan-magaza-')); acDerle(join(kok, 'ArsevanStudio.exe')); kaynak = join(kok, 'paket'); }, 20_000); afterAll(() => rmSync(kok, { recursive: true, force: true }));
  beforeEach(() => { ev = join(kok, 'Ömer & ğüşİ'); hedef = join(ev, 'ArsevanStudio'); rmSync(ev, { recursive: true, force: true }); mkdirSync(ev); surum('bir'); });

  it('programı kurar, açar ve çıkış kodunu verir', () => { const s = ac(); expect(s.stdout).toContain('Program hazırlanıyor.'); expect(s.status).toBe(7); expect(oku('program/baslat.mjs')).toBe('bir'); });
  it('yeni sürüm programı yeniler; kişinin dosyaları, sahnesi ve işleri durur', () => {
    ac(); for (const ad of ['videolar/a.mp4', 'sahneler/benim.js', 'program/parcalar/isler/is.json']) yaz(join(hedef, ad), 'kişinin'); yaz(join(hedef, 'sahneler/fis.js'), 'kişinin'); yaz(join(hedef, 'program/eski.mjs'), 'eski'); yaz(join(hedef, 'program/parcalar/node-1/node.exe'), 'eski');
    surum('iki', 0); expect(ac().status).toBe(0);
    for (const ad of ['videolar/a.mp4', 'sahneler/benim.js', 'sahneler/fis.js', 'program/parcalar/isler/is.json']) expect(oku(ad)).toBe('kişinin'); for (const ad of ['AGENTS.md', 'program/baslat.mjs', 'program/magaza.json']) expect(oku(ad)).toBe('iki'); for (const ad of ['program/eski.mjs', 'program/parcalar/node-1/node.exe']) expect(existsSync(join(hedef, ad))).toBe(false);
  });
  it('aynı sürümde silinen veya yarım kalan program dosyasını tamamlar, kişinin değiştirdiği talimatı ezmez', () => { ac(); rmSync(join(hedef, 'Arsevan-Studio.cmd')); yaz(join(hedef, 'program/baslat.mjs'), 'b'); yaz(join(hedef, 'AGENTS.md'), 'kişinin notu'); expect(ac().status).toBe(7); expect(oku('program/baslat.mjs')).toBe('bir'); expect(oku('AGENTS.md')).toBe('kişinin notu'); });
  it('program açıkken dosyaları değiştirmez, kapanınca yeniler', async () => {
    ac(); const node = join(hedef, 'program/parcalar/node-1/node.exe'); mkdirSync(dirname(node), { recursive: true }); copyFileSync(join(process.env.SystemRoot!, 'System32', 'sort.exe'), node); const acik = spawn(node, { stdio: ['pipe', 'ignore', 'ignore'] }); await new Promise((r) => { acik.once('spawn', r); });
    surum('iki'); expect(ac().status).toBe(7); expect(oku('program/baslat.mjs')).toBe('bir'); const bitti = new Promise((r) => { acik.once('exit', r); }); acik.stdin.end(); await bitti; ac(); expect(oku('program/baslat.mjs')).toBe('iki'); expect(existsSync(node)).toBe(false);
  });
  it('program içindeki kısayol klasörün gösterdiği yerden dosya silmez', () => { ac(); const baska = join(ev, 'baska'); yaz(join(baska, 'a.txt'), 'kişinin'); symlinkSync(baska, join(hedef, 'program', 'kisayol'), 'junction'); surum('iki'); ac(); expect(oku('program/baslat.mjs')).toBe('iki'); expect(readFileSync(join(baska, 'a.txt'), 'utf8')).toBe('kişinin'); });
  it('aynı adlı başka klasöre dokunmaz, yanına kurar', () => { yaz(join(hedef, 'AGENTS.md'), 'ZIP kopyası'); expect(ac().status).toBe(7); expect(oku('AGENTS.md')).toBe('ZIP kopyası'); expect(existsSync(join(ev, 'ArsevanStudio-2', 'program', 'baslat.mjs'))).toBe(true); });
});
