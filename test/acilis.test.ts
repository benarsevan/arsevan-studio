/** Açılış: aynı klasördeki açık program bulunur, başka klasördeki kopyanın yerine geçilmez. */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { KOK } from '../acilis/ekran.mjs';
import { acikOlan, hazirOlsun, kilitle, kilitSor, kimlik, veriYolu } from '../acilis/kapi.mjs';
import { apiKur } from '../sunucu/api.ts';

const BU = 'C:/Deneme/yeni', OTEKI = 'C:/Deneme/eski', VERI = 'C:/Deneme/kayit'; let acik: Server[] = []; afterEach(async () => { for (const s of acik) { s.closeAllConnections(); await new Promise((r) => { s.close(r); }); } acik = []; });
/** Program yan yana on kapıya bakar. Öbür testler Windows'un geçici kapılarını (49152 ve üstü) kullanır; onlardan birine denk gelmesin diye burada aşağıdan, onar onar kapı alınır. */
const dinle = async (s: Server): Promise<number> => { for (let p = 20_000; p < 40_000; p += 10) if (await new Promise<boolean>((r) => { const olmadi = () => r(false); s.once('error', olmadi); s.listen(p, '127.0.0.1', () => { s.off('error', olmadi); r(true); }); })) return p; throw new Error('Boş kapı yok.'); };
const ac = async (durum: object) => { const s = createServer((_, y) => { y.end(JSON.stringify(durum)); }), p = await dinle(s); acik.push(s); return p; }, bak = (p: number) => acikOlan(p, { klasor: BU, veri: VERI }), biz = { uygulama: 'arsevan-studio' };
it.each([
  ['aynı klasör', { ...biz, klasor: kimlik(BU), kayit: kimlik(VERI), pencere: true }, { ayni: true, pencere: true }], ['başka klasör', { ...biz, klasor: kimlik(OTEKI), kayit: kimlik(VERI), pencere: true }, { ayni: false, pencere: true }],
  ['başka klasörde ajanın açtığı', { ...biz, klasor: kimlik(OTEKI), kayit: kimlik(VERI), pencere: false }, { ayni: false, pencere: false }], ['kimlik vermeyen eski sürüm', biz, { ayni: false, pencere: true }],
  ['kayıtları başka yerde duran kopya', { ...biz, klasor: kimlik(OTEKI), kayit: kimlik(OTEKI), pencere: true }, null], ['başka program', { uygulama: 'baska' }, null],
] as const)('%s', async (_ad, durum, beklenen) => { const p = await ac(durum); expect(await bak(p)).toEqual(beklenen && { adres: `http://127.0.0.1:${p}/`, ...beklenen }); });
it('klasör kimliği yolu ele vermez; büyük küçük harf ve eğik çizgi fark etmez', () => { expect(kimlik('C:/Deneme/Yeni')).toBe(kimlik('c:/deneme/yeni/')); if (process.platform === 'win32') expect(kimlik('C:/Deneme/Yeni')).toBe(kimlik('c:\\deneme\\yeni\\')); expect(kimlik(BU)).toMatch(/^[0-9a-f]{16}$/); expect(kimlik(BU)).not.toBe(kimlik(OTEKI)); });
/** Sistem, ortam değişkenleri ve ev klasörü dışarıdan verilir; yollar join ile kurulur ki test her sistemde aynı sonucu beklesin. */
const EV = join('/ev', 'deneme'), ev = () => EV, evYok = () => { throw new Error('Ev klasörüne bakılmamalıydı.'); }, DOLU = { LOCALAPPDATA: 'C:/Yerel', XDG_DATA_HOME: '/xdg' };
it("kayıt klasörü Windows'ta LOCALAPPDATA altındadır, o yoksa program klasöründedir", () => { expect(veriYolu({ platform: 'win32', env: DOLU, ev: evYok })).toBe(join('C:/Yerel', 'ArsevanStudio')); expect(veriYolu({ platform: 'win32', env: { XDG_DATA_HOME: '/xdg' }, ev: evYok })).toBe(join(KOK, 'ArsevanStudio')); });
it("kayıt klasörü macOS ve Linux'ta program klasörüne düşmez, ev klasöründe durur", () => {
  expect(veriYolu({ platform: 'darwin', env: DOLU, ev })).toBe(join(EV, 'Library', 'Application Support', 'ArsevanStudio')); expect(veriYolu({ platform: 'linux', env: DOLU, ev: evYok })).toBe(join('/xdg', 'ArsevanStudio'));
  for (const env of [{}, { XDG_DATA_HOME: '' }, { XDG_DATA_HOME: 'goreli/xdg' }]) expect(veriYolu({ platform: 'linux', env, ev })).toBe(join(EV, '.local', 'share', 'ArsevanStudio'));
});
it('ARSEVAN_VERI her sistemde önce gelir', () => { for (const platform of ['win32', 'darwin', 'linux']) expect(veriYolu({ platform, env: { ...DOLU, ARSEVAN_VERI: VERI }, ev: evYok })).toBe(VERI); });
it('program kendi klasörünün kimliğini verir', async () => { let api: ReturnType<typeof apiKur>; const s = createServer((i, y) => { void api(i, y); }); const port = await dinle(s); acik.push(s); api = apiKur({ port, veri: VERI }); expect(await acikOlan(port, { klasor: '.', veri: VERI })).toMatchObject({ ayni: true }); expect(await bak(port)).toMatchObject({ ayni: false }); });
it('program inerken gelen komut bir kez haber verir, program açılınca sürer; süre dolarsa boş döner', async () => {
  const cevaplar = ['', '', '', 'http://127.0.0.1:5280/'], yazilan: string[] = [], beklenen: number[] = [], o = { yaz: (m: string) => { yazilan.push(m); }, bekle: async (ms: number) => { beklenen.push(ms); } };
  expect(await hazirOlsun({ ...o, sor: async () => cevaplar.shift() })).toBe('http://127.0.0.1:5280/'); expect(yazilan).toHaveLength(1); expect(yazilan[0]).toContain('Program hazırlanıyor'); expect(beklenen).toHaveLength(3);
  yazilan.length = 0; expect(await hazirOlsun({ ...o, sor: async () => '', sinir: 31 })).toBe(''); expect(yazilan).toHaveLength(2); yazilan.length = 0; expect(await hazirOlsun({ ...o, sor: async () => null })).toBeNull(); expect(yazilan).toEqual([]);
});
it.skipIf(process.platform !== 'win32')('klasör kilidi tektir: alan hazırlanırken boş, açılınca adresini söyler; ikinci program kilidi alamaz', async () => {
  const ad = `\\\\.\\pipe\\arsevan-deneme-${process.pid}`; let adres = ''; expect(await kilitSor(ad)).toBeNull(); expect(await kilitle(() => adres, ad)).toBeNull(); expect(await kilitSor(ad)).toBe('');
  adres = 'http://127.0.0.1:5280/'; expect(await kilitle(() => 'ikinci', ad)).toBe(adres); expect(await kilitSor(ad)).toBe(adres);
});
it('başka klasördeki kopya açıkken çift tıklanan program açılmaz, ne yapılacağını yazar', async () => {
  const p = await ac(biz), c = spawn(process.execPath, ['baslat.mjs'], { env: { ...process.env, ARSEVAN_SISTEM: '1', ARSEVAN_TARAYICI: '0', ARSEVAN_PORT: String(p) }, timeout: 4000 }); let yazi = ''; c.stdout.on('data', (b) => { yazi += String(b); }); const kod = await new Promise((r) => { c.on('close', r); });
  expect(yazi).toContain("Arsevan Studio'nun başka klasördeki bir kopyası açık."); expect(yazi).toContain('Onun siyah penceresini kapat, sonra buradaki Arsevan-Studio dosyasına yeniden çift tıkla.'); expect(yazi).not.toContain('Birazdan tarayıcında'); expect(kod).toBe(43);
});
/** Bu iki test baslat.mjs'i aynı klasörde başlatır; klasör kilidini aynı anda istemesinler diye aynı dosyada, sırayla koşarlar. Klasöre yeni sürüm konup eskisi açık kaldıysa kişi ne yapacağını görür, yeni sekme açılmaz. */
it.skipIf(!existsSync('dist/index.html'))('aynı klasörde eski sürüm açıkken çift tıklanan program eskisini kapattırır', async () => {
  const sorulan: string[] = [], s = createServer((i, y) => { sorulan.push(i.url ?? ''); y.end(JSON.stringify({ uygulama: 'arsevan-studio', klasor: kimlik('.'), kayit: kimlik('C:/Deneme/kayit') })); }), port = await dinle(s);
  try {
    const c = spawn(process.execPath, ['baslat.mjs'], { env: { ...process.env, ARSEVAN_SISTEM: '1', ARSEVAN_TARAYICI: '0', ARSEVAN_VERI: 'C:/Deneme/kayit', ARSEVAN_PORT: String(port) }, timeout: 4000 }); let yazi = ''; c.stdout.on('data', (b) => { yazi += String(b); }); const kod = await new Promise((r) => { c.on('close', r); });
    expect(yazi).toContain('eskisi hâlâ açık.'); expect(yazi).toContain('Önce eski siyah pencereyi ve tarayıcıdaki sayfasını kapat.'); expect(kod).toBe(43); expect(sorulan).not.toContain('/api/canli/acik');
  } finally { s.closeAllConnections(); await new Promise((r) => { s.close(r); }); }
});
