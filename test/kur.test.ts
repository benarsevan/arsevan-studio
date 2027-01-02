/** Yeni sürümün yerine konması: kişinin dosyaları kalır, yarıda kesilen kurulum sürer, kurulamayan geri alınır. */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { kur } from '../acilis/kur.mjs';
import { eskileriSil } from '../acilis/indir.mjs';
import { icerikYaz } from '../araclar/paketIci.mjs';

type Dosyalar = Record<string, string>;
const ESKI: Dosyalar = { 'Arsevan-Studio.cmd': 'eski cmd', 'AGENTS.md': 'eski talimat', 'cizim/takim.mjs': 'eski takim', 'cizim/birakilan.mjs': 'artık yok', 'sahneler/fis.js': 'eski fiş', 'sahneler/bildirim.js': 'eski bildirim', 'program/baslat.mjs': 'eski baslat', 'program/dist/assets/a-1.js': 'eski sayfa' };
const YENI: Dosyalar = { 'Arsevan-Studio.cmd': 'yeni cmd', 'AGENTS.md': 'yeni talimat', 'cizim/takim.mjs': 'yeni takim', 'sahneler/fis.js': 'yeni fiş', 'sahneler/bildirim.js': 'yeni bildirim', 'program/baslat.mjs': 'yeni baslat', 'program/acilis/kur.mjs': 'kur', 'program/dist/assets/a-2.js': 'yeni sayfa' };
/** Kişinin dosyaları; son ikisi programın dosyasıdır, kişi değiştirmiştir. */
const KISININ: Dosyalar = { 'dosyalar/kayit.wav': 'ses', 'karakterler/cem/yuruyor.png': 'resim', 'videolar/video.mp4': 'video', 'sahneler/benim.js': 'benim sahnem', 'program/parcalar/ffmpeg-9.1/ffmpeg.exe': 'ffmpeg', 'sahneler/fis.js': 'benim fişim', 'AGENTS.md': 'benim talimatım' };
let kok = ''; const yaz = (k: string, d: Dosyalar) => { for (const [y, ic] of Object.entries(d)) { mkdirSync(dirname(join(k, y)), { recursive: true }); writeFileSync(join(k, y), ic); } };
const IS = 'program/parcalar/guncelleme', liste = (k: string): Dosyalar => Object.fromEntries(readdirSync(k, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name)).map((y) => [relative(k, y).replaceAll('\\', '/'), readFileSync(y, 'utf8')] as const).sort());
/** Kurulu eski sürüm, kişinin dosyaları ve inip açılmış yeni sürüm. */
function hazirla(ad: string): string {
  const k = join(kok, ad), is = join(k, IS); yaz(k, { ...ESKI, 'program/parcalar/node-1.0.0/node.exe': 'eski node' }); icerikYaz(k, '0.4.0', '1.0.0'); yaz(k, KISININ);
  yaz(join(is, 'paket'), { ...YENI, 'program/parcalar/node-2.0.0/node.exe': 'yeni node' }); icerikYaz(join(is, 'paket'), '0.5.0', '2.0.0'); cpSync(join(is, 'paket/program/icerik.json'), join(is, 'yeni.json')); cpSync(join(k, 'program/icerik.json'), join(is, 'eski.json')); yaz(is, { 'kur.mjs': 'kur' }); return k;
}
const icerik = (d: Dosyalar, surum: string, node: string) => `${JSON.stringify({ surum, node, dosyalar: Object.fromEntries(Object.keys(d).sort().map((y) => [y, createHash('sha256').update(d[y]!).digest('hex')])) }, null, 1)}\n`;
const KURULU = Object.fromEntries(Object.entries({ ...YENI, ...KISININ, 'AGENTS.md': 'yeni talimat', 'onceki-surum/0.4.0/AGENTS.md': 'benim talimatım', 'program/icerik.json': icerik(YENI, '0.5.0', '2.0.0'), 'program/parcalar/node-1.0.0/node.exe': 'eski node', 'program/parcalar/node-2.0.0/node.exe': 'yeni node' }).sort());
const kilitli = (kod = 'EPERM') => Object.assign(new Error('dosya kullanımda'), { code: kod });
beforeEach(() => { kok = mkdtempSync(join(tmpdir(), 'arsevan-kur-')); }); afterEach(() => rmSync(kok, { recursive: true, force: true }));

it('yeni sürüm yerine gelir; kişinin dosyaları ve değiştirdiği sahne kalır, değiştirdiği talimatın eskisi saklanır', () => { const k = hazirla('a'); expect(kur(join(k, IS))).toBe(true); expect(liste(k)).toEqual(KURULU); });
it('kurulum hangi adımda kesilirse kesilsin sonraki açılışta tamamlanır', () => {
  const k = hazirla('a'); let n = 0; const anlar: string[] = [], an = () => { const y = join(kok, `kesik-${n++}`); cpSync(k, y, { recursive: true }); anlar.push(y); };
  kur(join(k, IS), { tasi: (a, b) => { an(); renameSync(a, b); } }); expect(anlar.length).toBeGreaterThan(8); for (const y of anlar) { expect(existsSync(join(y, 'program/baslat.mjs')), y).toBe(true); expect(kur(join(y, IS)), y).toBe(true); expect(liste(y), y).toEqual(KURULU); }
});
it('kısa süre tutulan dosya beklenir ve kurulum sürer', () => { const k = hazirla('a'); let n = 0, bekledi = 0; expect(kur(join(k, IS), { bekle: () => { bekledi++; }, tasi: (a, b) => { if (b.endsWith('baslat.mjs') && n++ < 3) throw kilitli('EBUSY'); renameSync(a, b); } })).toBe(true); expect(bekledi).toBe(3); expect(liste(k)).toEqual(KURULU); });
it('bir dosya değişmezse hepsi eski hâline döner; dönüş de yarıda kesilirse sürer', () => {
  const k = hazirla('a'), once = liste(k), beklenen = Object.fromEntries([...Object.entries(once).filter(([y]) => !y.startsWith(IS)), ['program/parcalar/node-2.0.0/node.exe', 'yeni node']].sort()), anlar: string[] = [], soz: string[] = []; let n = 0;
  const oldu = kur(join(k, IS), { bekle: () => undefined, gunluk: (x) => soz.push(x), tasi: (a, b) => { if (a.includes('paket') && b.endsWith('a-2.js')) throw kilitli(); if (a.includes('yedek')) { const y = join(kok, `geri-${n++}`); cpSync(k, y, { recursive: true }); anlar.push(y); } renameSync(a, b); } });
  expect(oldu).toBe(false); expect(soz.join()).toContain('dosya kullanımda'); expect(liste(k)).toEqual(beklenen); expect(anlar.length).toBeGreaterThan(5); for (const y of anlar) { expect(kur(join(y, IS)), y).toBe(false); expect(liste(y), y).toEqual(beklenen); }
});
it('yeni sürüm açılınca eski parçalar ve güncelleme artıkları silinir, kullanılanlar kalır', () => {
  const p = join(kok, 'parcalar'); yaz(p, { 'node-1.0.0/node.exe': 'a', 'ffmpeg-1/ffmpeg.exe': 'a', 'ffmpeg-9.1/ffmpeg.exe': 'b', 'guncelleme/paket/x': 'a', 'indirme/arsevan-studio-0.5.0.zip': 'a', 'indirme/whisper-b5907.zip': 'b', 'isler/is.json': 'b' }); eskileriSil(p); eskileriSil(join(kok, 'yok'));
  expect(Object.keys(liste(p))).toEqual(['ffmpeg-9.1/ffmpeg.exe', 'indirme/whisper-b5907.zip', 'isler/is.json']);
});
it('açılış dosyası güncellenirken bozulmaz: programdan sonrası tek parantezdedir, içinde dosyaya dönen komut yoktur', () => {
  const s = readFileSync('Arsevan-Studio.cmd', 'utf8').replaceAll('\r\n', '\n'), b = /\n\(\n([\s\S]*?)\n\)\n/.exec(s)![1]!; expect(b).toContain('"%NODE%" baslat.mjs'); expect(b.trim().endsWith('exit /b 1')).toBe(true); expect(b).not.toMatch(/\bgoto\b|\bcall\b/i); expect(s.slice(s.indexOf('\n)\n') + 3)).not.toContain('%NODE%');
});
