import { EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';

const sahte = vi.hoisted(() => ({ yerler: { videolar: '', calisma: '', sahneler: '', dosyalar: '' }, oku: vi.fn(), ac: vi.fn(), kalan: vi.fn(() => true), tarayicilar: [{ ad: 'Edge', yol: 'edge' }, { ad: 'Chrome', yol: 'chrome' }] as { ad: string; yol: string; firefox?: boolean }[] }));
vi.mock('node:child_process', async (asil) => ({ ...(await asil<typeof import('node:child_process')>()), spawn: sahte.ac }));
vi.mock('../acilis/tarayici.mjs', () => ({ edgeOnce: () => sahte.tarayicilar, sayfaAc: () => true, kalaniKapat: sahte.kalan }));
vi.mock('../sunucu/klasor.ts', async (asil) => ({ ...(await asil<object>()), YERLER: sahte.yerler, dosyaListesi: async () => [] }));
vi.mock('../sunucu/ffmpeg.ts', async (asil) => ({ ...(await asil<object>()), oku: sahte.oku }));
const { Ajan } = await import('../sunucu/ajan.ts');
afterEach(() => { vi.useRealTimers(); });

it('açılan sayfa uzun bir işe başlayınca açılış süresi dolduğunda kapatılmaz', async () => {
  const kok = await mkdtemp(join(tmpdir(), 'arsevan-sayfa-')), isler = join(kok, 'isler'), kapat = vi.fn(); await mkdir(isler); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  try {
    const acildi = new Promise<void>((r) => { sahte.ac.mockImplementation(() => { r(); return Object.assign(new EventEmitter(), { exitCode: null, kill: kapat }); }); }), a = new Ajan(1, isler), sonuc = a.al('1', { komut: 'video' });
    await acildi; const is = (await a.iste(new AbortController().signal))!; expect(is.komut).toBe('video');
    await vi.advanceTimersByTimeAsync(60_000); expect(kapat).not.toHaveBeenCalled(); expect(sahte.ac).toHaveBeenCalledTimes(1);
    await a.sonuc({ id: is.id, s: { tamam: true, metin: 'video hazır' } }); expect((await sonuc).metin).toBe('video hazır');
  } finally { await rm(kok, { recursive: true, force: true }); }
});

it('profil başka süreçteyse kalan tarayıcı kapatılır, sayfa ayrı profille açılır, komut kişiye iş çıkarmadan sürer', async () => {
  const kok = await mkdtemp(join(tmpdir(), 'arsevan-sayfa-')), isler = join(kok, 'isler'), ana = join(kok, 'isci'), profiller: string[] = [], hata = vi.spyOn(console, 'error').mockImplementation(() => undefined); await mkdir(isler); await writeFile(join(kok, 'isci.json'), JSON.stringify({ tarayici: 4168, program: 77 })); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  try {
    const acildi = new Promise<void>((r) => { sahte.ac.mockReset().mockImplementation((_yol: string, args: string[]) => { const p = args.find((x) => x.startsWith('--user-data-dir='))!.slice(16); profiller.push(p); if (p !== ana) r(); return Object.assign(new EventEmitter(), { pid: 5, exitCode: p === ana ? 21 : null, kill: vi.fn() }); }); }), a = new Ajan(1, isler), sonuc = a.al('1', { komut: 'sirada' });
    await acildi; expect(sahte.kalan).toHaveBeenCalledExactlyOnceWith(4168, 77, ana); expect(profiller).toHaveLength(2); expect(profiller[0]).toBe(ana); expect(profiller[1]).toMatch(/isci-[0-9a-f]{6}$/);
    const is = (await a.iste(new AbortController().signal))!; await a.sonuc({ id: is.id, s: { tamam: true, metin: 'yeni video' } }); expect(await sonuc).toMatchObject({ tamam: true, metin: 'yeni video' });
  } finally { hata.mockRestore(); await rm(kok, { recursive: true, force: true }); }
});

it('Firefox kendi seçenekleri ve ayar dosyasıyla açılır; profili doluysa ayrı profille açılır', async () => {
  const kok = await mkdtemp(join(tmpdir(), 'arsevan-sayfa-')), isler = join(kok, 'isler'), ana = join(kok, 'isci'), acilan: string[][] = [], hata = vi.spyOn(console, 'error').mockImplementation(() => undefined), once = sahte.tarayicilar; await mkdir(isler); sahte.tarayicilar = [{ ad: 'Firefox', yol: 'firefox', firefox: true }];
  try {
    const acildi = new Promise<void>((r) => { sahte.ac.mockReset().mockImplementation((_yol: string, args: string[]) => { acilan.push(args); if (acilan.length > 1) r(); return Object.assign(new EventEmitter(), { pid: 5, exitCode: acilan.length > 1 ? null : 0, kill: vi.fn() }); }); }), a = new Ajan(1, isler), sonuc = a.al('1', { komut: 'sirada' }); await acildi;
    expect(acilan[0]).toEqual(['--no-remote', '--profile', ana, '--headless', 'http://127.0.0.1:1/?isci=1']); expect(acilan).toHaveLength(2); expect(acilan[1]![2]).toMatch(/isci-[0-9a-f]{6}$/); for (const x of acilan) expect(await readFile(join(x[2]!, 'user.js'), 'utf8')).toContain('user_pref("media.autoplay.default", 0);');
    const is = (await a.iste(new AbortController().signal))!; await a.sonuc({ id: is.id, s: { tamam: true, metin: 'oldu' } }); expect((await sonuc).metin).toBe('oldu');
  } finally { sahte.tarayicilar = once; hata.mockRestore(); await rm(kok, { recursive: true, force: true }); }
});

it('video çıktıysa kontrol kareleri çıkmasa da "olmadı" denmez; klasöre konamayan video için ne yapılacağı yazar', async () => {
  const kok = await mkdtemp(join(tmpdir(), 'arsevan-sayfa-')), isler = join(kok, 'isler'), yol = join(kok, 'son.mp4'); await mkdir(isler); await writeFile(yol, 'mp4'); Object.assign(sahte.yerler, { videolar: join(kok, 'videolar'), calisma: join(kok, 'calisma') }); sahte.ac.mockReset().mockImplementation(() => Object.assign(new EventEmitter(), { exitCode: null, kill: vi.fn() })); sahte.oku.mockRejectedValue(new Error('ffmpeg 1: bozuk'));
  try {
    const a = new Ajan(1, isler), yap = async (id: string, video: string) => { const cevap = a.al(id, { komut: 'video' }), is = (await a.iste(new AbortController().signal))!; await a.sonuc({ id: is.id, s: { tamam: true, metin: '3 söz.', video: { yol: video, ad: 'Cem.mp4' } } }); return cevap; };
    const iyi = await yap('1', yol); expect(iyi.tamam).toBe(true); expect(iyi.metin).toContain('Video hazır: videolar/Cem.mp4. Yalnız kontrol kareleri çıkarılamadı: ffmpeg 1: bozuk'); expect(await readFile(join(kok, 'videolar', 'Cem.mp4'), 'utf8')).toBe('mp4');
    const kotu = await yap('2', join(kok, 'yok.mp4')); expect(kotu.tamam).toBe(false); expect(kotu.metin).toMatch(/^Video yapıldı, "videolar" klasörüne konamadı/); expect(kotu.metin).toContain('Video baştan yapılmaz.');
  } finally { await rm(kok, { recursive: true, force: true }); }
});

it('son işten 2 dakika sonra görünmeyen sayfa kapanır; arada gelen iş süreyi baştan başlatır, sonraki iş eskisi kapanınca yenisini açar', async () => {
  const kok = await mkdtemp(join(tmpdir(), 'arsevan-sayfa-')), isler = join(kok, 'isler'), acilan: (EventEmitter & { exitCode: number | null; kill: ReturnType<typeof vi.fn> })[] = []; await mkdir(isler); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  try {
    let haber: () => void = () => undefined; const acilis = () => new Promise<void>((r) => { haber = r; }); sahte.ac.mockReset().mockImplementation(() => { const c = Object.assign(new EventEmitter(), { exitCode: null, kill: vi.fn() }); acilan.push(c); haber(); return c; });
    const a = new Ajan(1, isler), sor = () => a.iste(new AbortController().signal), yap = async (is: Promise<{ id: string } | null>, sonuc: Promise<unknown>) => { await a.sonuc({ id: (await is)!.id, s: { tamam: true, metin: 'oldu' } }); await sonuc; };
    let acildi = acilis(); const bir = a.al('1', { komut: 'kontrol' }); await acildi; await yap(sor(), bir); const bekleyen = sor(); await vi.advanceTimersByTimeAsync(20_000); expect(acilan[0]!.kill).not.toHaveBeenCalled();
    const iki = a.al('2', { komut: 'kontrol' }); await yap(bekleyen, iki); void sor(); await vi.advanceTimersByTimeAsync(110_000); expect(acilan[0]!.kill).not.toHaveBeenCalled(); await vi.advanceTimersByTimeAsync(11_000); expect(acilan[0]!.kill).toHaveBeenCalledTimes(1);
    // Kapanmakta olan sayfanın son isteği işi alamaz; yeni sayfa eskisi bitince açılır
    acildi = acilis(); const uc = a.al('3', { komut: 'kontrol' }); expect(await sor()).toBeNull(); expect(acilan).toHaveLength(1); acilan[0]!.exitCode = 0; acilan[0]!.emit('exit'); await acildi; expect(acilan).toHaveLength(2); await yap(sor(), uc); expect(acilan[1]!.kill).not.toHaveBeenCalled();
  } finally { await rm(kok, { recursive: true, force: true }); }
});

it("iş programın sistemini taşır; görünmeyen tarayıcı yalnız Windows'ta SystemRoot klasöründe açılır; sunucunun yazdığı komut sisteme göredir", async () => {
  const kok = await mkdtemp(join(tmpdir(), 'arsevan-sayfa-')), isler = join(kok, 'isler'); await mkdir(isler); vi.stubEnv('SystemRoot', 'C:\\Windows'); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  try {
    for (const [no, [sistem, cwd, sirada]] of ([['darwin', undefined, './studio.sh sirada'], ['linux', undefined, './studio.sh sirada'], ['win32', 'C:\\Windows', '.\\studio.cmd sirada']] as const).entries()) {
      const acildi = new Promise<void>((r) => { sahte.ac.mockReset().mockImplementation(() => { r(); return Object.assign(new EventEmitter(), { exitCode: null, kill: vi.fn() }); }); }), a = new Ajan(1, isler, null, Date.now, sistem), sonuc = a.al('1', { komut: 'sirada' });
      await acildi; const is = (await a.iste(new AbortController().signal))!; expect(is.sistem).toBe(sistem); expect(sahte.ac.mock.lastCall![2].cwd).toBe(cwd);
      // Kişi iş sürerken başka videoya geçer: sunucu "önce sirada" der
      await vi.advanceTimersByTimeAsync(100); await a.gec(String(no + 1).repeat(16), false); await a.sonuc({ id: is.id, s: { tamam: true, metin: 'oldu' } }); expect((await sonuc).metin).toMatch(/^(Kişi ekranda bu videoya geçti, komut bu videoda çalıştı\.\n)?oldu\n/); expect((await sonuc).metin.endsWith(`Sonraki komutlar o videoda çalışır. Önce: ${sirada}`)).toBe(true);
    }
  } finally { vi.unstubAllEnvs(); await rm(kok, { recursive: true, force: true }); }
});
