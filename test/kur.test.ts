/** Yeni sürümün yerine konması: kişinin dosyaları kalır, yarıda kesilen kurulum sürer, kurulamayan geri alınır. */
import { spawnSync } from 'node:child_process';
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
/** Kesilen kurulumun testlerine her türden bir dosya yeter; her test klasörü iki kez kurar. */
const AZ = (d: Dosyalar): Dosyalar => Object.fromEntries(['Arsevan-Studio.cmd', 'AGENTS.md', 'cizim/birakilan.mjs', 'sahneler/fis.js', 'program/acilis/kur.mjs', 'program/baslat.mjs'].filter((y) => d[y]).map((y) => [y, d[y]!])), HEPSI = (d: Dosyalar) => d;
/** Kurulu eski sürüm, kişinin dosyaları ve inip açılmış yeni sürüm. */
function hazirla(ad: string, sec = HEPSI): string {
  const k = join(kok, ad), is = join(k, IS); yaz(k, { ...sec(ESKI), 'program/parcalar/node-1.0.0/node.exe': 'eski node' }); icerikYaz(k, '0.4.0', '1.0.0'); yaz(k, sec(KISININ));
  yaz(join(is, 'paket'), { ...sec(YENI), 'program/parcalar/node-2.0.0/node.exe': 'yeni node' }); icerikYaz(join(is, 'paket'), '0.5.0', '2.0.0'); cpSync(join(is, 'paket/program/icerik.json'), join(is, 'yeni.json')); cpSync(join(k, 'program/icerik.json'), join(is, 'eski.json')); yaz(is, { 'kur.mjs': 'kur' }); return k;
}
const icerik = (d: Dosyalar, surum: string, node: string) => `${JSON.stringify({ surum, node, dosyalar: Object.fromEntries(Object.keys(d).sort().map((y) => [y, createHash('sha256').update(d[y]!).digest('hex')])) }, null, 1)}\n`;
const kurulu = (sec = HEPSI): Dosyalar => Object.fromEntries(Object.entries({ ...sec(YENI), ...sec(KISININ), 'AGENTS.md': 'yeni talimat', 'onceki-surum/0.4.0/AGENTS.md': 'benim talimatım', 'program/icerik.json': icerik(sec(YENI), '0.5.0', '2.0.0'), 'program/parcalar/node-1.0.0/node.exe': 'eski node', 'program/parcalar/node-2.0.0/node.exe': 'yeni node' }).sort()), KURULU = kurulu();
const kilitli = (kod = 'EPERM') => Object.assign(new Error('dosya kullanımda'), { code: kod });
beforeEach(() => { kok = mkdtempSync(join(tmpdir(), 'arsevan-kur-')); }); afterEach(() => rmSync(kok, { recursive: true, force: true }));

it('yeni sürüm yerine gelir; kişinin dosyaları ve değiştirdiği sahne kalır, değiştirdiği talimatın eskisi saklanır', () => { const k = hazirla('a'); expect(kur(join(k, IS))).toBe(true); expect(liste(k)).toEqual(KURULU); });
/** Kurulumun n. adımında bilgisayar kapanmış gibi: klasörün o anki kopyası. Her adım ayrı testtir, adım sayısı da denetlenir. */
function kesik(n: number, kilit?: string): { kopya: string; adim: number } {
  const k = hazirla('a', AZ), kopya = join(kok, 'kesik'); let adim = 0;
  kur(join(k, IS), { bekle: () => undefined, tasi: (a, b) => { if (adim++ === n) cpSync(k, kopya, { recursive: true }); if (kilit && a.includes('paket') && b.endsWith(kilit)) throw kilitli('ENOENT'); renameSync(a, b); } }); return { kopya, adim };
}
it.each([0, 1, 2, 3, 4, 5, 6])('%i. adımda kesilen kurulum sonraki açılışta tamamlanır', (n) => { const { kopya, adim } = kesik(n); expect(adim).toBe(7); expect(existsSync(join(kopya, 'program/baslat.mjs'))).toBe(true); expect(kur(join(kopya, IS))).toBe(true); expect(liste(kopya)).toEqual(kurulu(AZ)); });
it('kısa süre tutulan dosya beklenir ve kurulum sürer', () => { const k = hazirla('a'); let n = 0, bekledi = 0; expect(kur(join(k, IS), { bekle: () => { bekledi++; }, tasi: (a, b) => { if (b.endsWith('baslat.mjs') && n++ < 3) throw kilitli('EBUSY'); renameSync(a, b); } })).toBe(true); expect(bekledi).toBe(3); expect(liste(k)).toEqual(KURULU); });
it('bir dosya değişmezse hepsi eski hâline döner', () => {
  const k = hazirla('a'), once = liste(k), soz: string[] = []; let bekledi = 0; const oldu = kur(join(k, IS), { bekle: () => { bekledi++; }, gunluk: (x) => soz.push(x), tasi: (a, b) => { if (a.includes('paket') && b.endsWith('a-2.js')) throw kilitli(); renameSync(a, b); } });
  expect(oldu).toBe(false); expect(bekledi).toBe(120); expect(soz.join()).toContain('dosya kullanımda'); expect(liste(k)).toEqual(geriDonen(once));
});
it('tutulan dosya sonuna kadar bırakılmazsa geri dönüş ona takılmaz, program eski sürümle açılır', () => {
  const k = hazirla('a'), once = liste(k); expect(kur(join(k, IS), { bekle: () => undefined, tasi: (a, b) => { if (b.endsWith('baslat.mjs')) throw kilitli('EBUSY'); renameSync(a, b); } })).toBe(false); expect(liste(k)).toEqual(geriDonen(once));
});
it('yedek alınamazsa kurulum başlamaz, program eski sürümle açılır', () => { const k = hazirla('a'); rmSync(join(k, 'AGENTS.md')); mkdirSync(join(k, 'AGENTS.md')); const once = liste(k); expect(kur(join(k, IS), { bekle: () => undefined })).toBe(false); expect(liste(k)).toEqual(Object.fromEntries(Object.entries(once).filter(([y]) => !y.startsWith(IS)))); });
it('yedek alınırken kesilen kurulum baştan yedek alır', () => { const k = hazirla('a'); yaz(join(k, IS), { 'yedek/AGENTS.md': 'yarım', 'yedek/artik.txt': 'yarım', 'yedek.json.yarim': '{"hep' }); expect(kur(join(k, IS))).toBe(true); expect(liste(k)).toEqual(KURULU); });
it('yerine bozuk gelen dosya fark edilir, hepsi eski hâline döner', () => { const k = hazirla('a'), once = liste(k); expect(kur(join(k, IS), { tasi: (a, b) => { renameSync(a, b); if (a.includes('paket') && b.endsWith('takim.mjs')) writeFileSync(b, 'bozuk'); } })).toBe(false); expect(liste(k)).toEqual(geriDonen(once)); });
it('denetimden sonra kesilen kurulum geri dönmez, kişi bu arada dosya değiştirse de tamamlanır', () => { const { kopya } = kesik(6); expect(existsSync(join(kopya, IS, 'tamam'))).toBe(true); yaz(kopya, { 'AGENTS.md': 'sonra yazdığım' }); expect(kur(join(kopya, IS))).toBe(true); expect(liste(kopya)).toEqual({ ...kurulu(AZ), 'AGENTS.md': 'sonra yazdığım' }); });
it('daha önce saklanan dosyanın üzerine yazılmaz; programın değiştirilen dosyası da saklanır', () => {
  const k = hazirla('a'); yaz(k, { 'onceki-surum/0.4.0/AGENTS.md': 'ilk sakladığım', 'program/baslat.mjs': 'benim baslatım' }); expect(kur(join(k, IS))).toBe(true); const d = liste(k);
  expect(Object.fromEntries(Object.entries(d).filter(([y]) => y.startsWith('onceki-surum')))).toEqual({ 'onceki-surum/0.4.0/AGENTS.md': 'ilk sakladığım', 'onceki-surum/0.4.0-2/AGENTS.md': 'benim talimatım', 'onceki-surum/0.4.0/program/baslat.mjs': 'benim baslatım' }); expect(d['program/baslat.mjs']).toBe('yeni baslat');
});
it.runIf(process.platform === 'win32')('adının yalnız büyük küçük harfi değişen dosya silinmez', () => { const k = hazirla('a'), is = join(k, IS); renameSync(join(is, 'paket/cizim/takim.mjs'), join(is, 'paket/cizim/Takim.mjs')); icerikYaz(join(is, 'paket'), '0.5.0', '2.0.0'); cpSync(join(is, 'paket/program/icerik.json'), join(is, 'yeni.json')); expect(kur(is)).toBe(true); expect(readFileSync(join(k, 'cizim/takim.mjs'), 'utf8')).toBe('yeni takim'); expect(existsSync(join(k, 'onceki-surum/0.4.0/cizim'))).toBe(false); });
const geriDonen = (once: Dosyalar): Dosyalar => Object.fromEntries([...Object.entries(once).filter(([y]) => !y.startsWith(IS)), ['program/parcalar/node-2.0.0/node.exe', 'yeni node']].sort());
it.each([5, 6])('geri dönüş %i. adımda kesilirse sonraki açılışta tamamlanır', (n) => { const { kopya, adim } = kesik(n, 'icerik.json'); expect(adim).toBe(7); expect(kur(join(kopya, IS))).toBe(false); expect(liste(kopya)).toEqual(geriDonen(liste(hazirla('b', AZ)))); });
it('yeni sürüm açılınca eski parçalar ve güncelleme artıkları silinir, kullanılanlar kalır', () => {
  const p = join(kok, 'parcalar'); yaz(p, { 'node-1.0.0/node.exe': 'a', 'ffmpeg-1/ffmpeg.exe': 'a', 'ffmpeg-9.1/ffmpeg.exe': 'b', 'guncelleme/paket/x': 'a', 'indirme/arsevan-studio-0.5.0.zip': 'a', 'indirme/whisper-b5907.zip': 'b', 'isler/is.json': 'b' }); eskileriSil(p); eskileriSil(join(kok, 'yok'));
  expect(Object.keys(liste(p))).toEqual(['ffmpeg-9.1/ffmpeg.exe', 'indirme/whisper-b5907.zip', 'isler/is.json']);
});
it('açılış dosyası güncellenirken bozulmaz: programdan sonrası tek parantezdedir, içinde dosyaya dönen komut yoktur', () => {
  const s = readFileSync('Arsevan-Studio.cmd', 'utf8').replaceAll('\r\n', '\n'), b = /\n\(\n([\s\S]*?)\n\)\n/.exec(s)![1]!; expect(b).toContain('"%NODE%" baslat.mjs'); expect(b.trim().endsWith('exit /b 1')).toBe(true); expect(b).not.toMatch(/\bgoto\b|\bcall\b/i); expect(s.slice(s.indexOf('\n)\n') + 3)).not.toContain('%NODE%');
});
it.runIf(process.platform === 'win32')('komut dosyası programın sonucunu döner; dosyalar değişirken program açılmaz', () => {
  yaz(kok, { 'studio.cmd': readFileSync('studio.cmd', 'utf8'), 'program/studio.mjs': 'console.log(process.argv[3]); process.exit(Number(process.argv[2]));' }); const calistir = (kod: number, soz = '"a & b (c)"') => { const s = spawnSync(process.env.ComSpec!, ['/d', '/c', `.\\studio.cmd ${kod} ${soz}`], { cwd: kok, encoding: 'utf8', windowsVerbatimArguments: true, env: { ...process.env, PATH: `${dirname(process.execPath)};${process.env.PATH}` } }); return [s.status, s.stdout.trim(), s.stderr.trim()]; };
  expect(calistir(0)).toEqual([0, 'a & b (c)', '']); expect(calistir(0, 'boyu 5" oldu)')).toEqual([0, 'boyu', '']); expect(calistir(1)).toEqual([1, 'a & b (c)', '']); yaz(kok, { [`${IS}/kur.mjs`]: '' }); expect(calistir(0)).toEqual([1, '', expect.stringContaining('OLMADI: Program güncelleniyor.')]);
});
