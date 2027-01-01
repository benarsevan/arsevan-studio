/** Tarayıcı bulma: macOS ve Linux'ta kurulu Chrome, Edge veya Chromium bulunur; hiçbiri yoksa varsayılan tarayıcı açılır. */
import { EventEmitter } from 'node:events';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { edgeOnce, kalaniKapat, sayfaAc, surumu, tarayiciBul } from '../acilis/tarayici.mjs';

/** Sistem, PATH, ev klasörü ve kurulu dosyalar dışarıdan verilir; yollar join ile kurulur ki test Windows'ta da aynı sonucu beklesin. */
const EV = join('/ev', 'deneme'), PATH = '/usr/local/bin:/usr/bin', paket = (kok: string, ad: string) => join(kok, `${ad}.app`), mac = (kok: string, ad: string) => join(paket(kok, ad), 'Contents', 'MacOS', ad), komut = (ad: string) => join('/usr/bin', ad);
const bul = (platform: string, kurulu: string[], env: Record<string, string> = { PATH }) => tarayiciBul({ platform, env, ev: () => EV, varMi: (y) => kurulu.includes(y) });
it('macOS: iki Applications klasöründe sırayla Chrome, Edge, Chromium aranır; program dosyası ve uygulama klasörü döner', () => {
  const evde = join(EV, 'Applications'), chrome = mac('/Applications', 'Google Chrome'), edge = mac(evde, 'Microsoft Edge'), chromium = mac('/Applications', 'Chromium');
  expect(bul('darwin', [chromium, edge, chrome])).toEqual({ ad: 'Chrome', yol: chrome, uygulama: paket('/Applications', 'Google Chrome') }); expect(bul('darwin', [chromium, edge])).toEqual({ ad: 'Edge', yol: edge, uygulama: paket(evde, 'Microsoft Edge') });
  expect(bul('darwin', [chromium])).toEqual({ ad: 'Chromium', yol: chromium, uygulama: paket('/Applications', 'Chromium') }); expect(bul('darwin', [mac(evde, 'Google Chrome'), chrome])).toEqual({ ad: 'Chrome', yol: chrome, uygulama: paket('/Applications', 'Google Chrome') });
});
it("Linux: PATH içindeki klasörlerde aranır, sıra yine Chrome, Edge, Chromium'dur; uygulama klasörü dönmez", () => {
  expect(bul('linux', [komut('chromium'), komut('microsoft-edge'), komut('google-chrome-stable')])).toStrictEqual({ ad: 'Chrome', yol: komut('google-chrome-stable') }); expect(bul('linux', [komut('chromium-browser'), komut('microsoft-edge-stable')])).toEqual({ ad: 'Edge', yol: komut('microsoft-edge-stable') });
  expect(bul('linux', [join('/usr/local/bin', 'chromium')])).toEqual({ ad: 'Chromium', yol: join('/usr/local/bin', 'chromium') }); expect(bul('linux', [komut('google-chrome-stable'), komut('google-chrome')])).toEqual({ ad: 'Chrome', yol: komut('google-chrome') });
});
it('kurulu tarayıcı yoksa null döner', () => { expect(bul('darwin', [])).toBeNull(); expect(bul('linux', [])).toBeNull(); expect(bul('linux', [join('/opt', 'google-chrome')])).toBeNull(); expect(bul('linux', [komut('google-chrome')], {})).toBeNull(); });
it("görünmeyen sayfa için macOS ve Linux'ta kurulu tarayıcıların hepsi sırayla Chrome, Edge, Chromium döner; hiçbiri yoksa liste boştur", () => {
  const gor = (platform: string, kurulu: string[]) => edgeOnce({ platform, env: { PATH }, ev: () => EV, varMi: (y) => kurulu.includes(y) }), chrome = mac('/Applications', 'Google Chrome'), chromium = mac(join(EV, 'Applications'), 'Chromium');
  expect(gor('darwin', [chromium, chrome])).toEqual([{ ad: 'Chrome', yol: chrome }, { ad: 'Chromium', yol: chromium }]); expect(gor('linux', [komut('chromium'), komut('microsoft-edge')])).toEqual([{ ad: 'Edge', yol: komut('microsoft-edge') }, { ad: 'Chromium', yol: komut('chromium') }]); expect(gor('darwin', [])).toEqual([]); expect(gor('linux', [])).toEqual([]);
});
it("Firefox ve Zen yalnız macOS ve Linux'ta, Chrome, Edge ve Chromium'un hiçbiri yoksa kullanılır", () => {
  const gor = (platform: string, kurulu: string[]) => edgeOnce({ platform, env: { PATH }, ev: () => EV, varMi: (y) => kurulu.includes(y) }), ff = mac('/Applications', 'Firefox').replace(/Firefox$/, 'firefox');
  expect(gor('linux', [komut('firefox'), komut('chromium')])).toEqual([{ ad: 'Chromium', yol: komut('chromium') }]); expect(gor('linux', [komut('zen-browser'), komut('firefox')])).toEqual([{ ad: 'Firefox', yol: komut('firefox'), firefox: true }]); expect(gor('linux', [komut('zen-browser')])).toEqual([{ ad: 'Zen', yol: komut('zen-browser'), firefox: true }]); expect(gor('darwin', [ff])).toEqual([{ ad: 'Firefox', yol: ff, firefox: true }]);
});
/** Süreç soran ve kapatan işlevler dışarıdan verilir, gerçek bir sürece dokunulmaz. acik: program hâlâ çalışıyor. */
const PROFIL = join('/veri', 'isci'), SATIR = `chromium --user-data-dir=${PROFIL} --headless=new`;
const kalan = (platform: string, satir: string, o: { tarayici?: number; program?: number; acik?: boolean } = {}) => { const sorulan: [string, string[]][] = [], kapanan: number[] = [], kapandi = kalaniKapat(o.tarayici ?? 4168, o.program ?? 77, PROFIL, { platform, calistir: (k, a) => { sorulan.push([k, a]); return { stdout: satir }; }, oldur: (no, sinyal) => { if (sinyal !== 0) kapanan.push(no); else if (!o.acik) throw Object.assign(new Error('süreç yok'), { code: 'ESRCH' }); } }); return { kapandi, sorulan, kapanan }; };
it("macOS ve Linux: kalan tarayıcı PowerShell'siz, ps ile tanınır; yalnız programı kapanmış ve bu profille duran tarayıcı kapatılır", () => {
  for (const platform of ['darwin', 'linux']) {
    expect(kalan(platform, SATIR)).toEqual({ kapandi: true, sorulan: [['ps', ['-ww', '-o', 'command=', '-p', '4168']]], kapanan: [4168] }); expect(kalan(platform, SATIR, { acik: true })).toEqual({ kapandi: false, sorulan: [], kapanan: [] });
    for (const satir of ['', SATIR.replace(PROFIL, join('/baska', 'isci')), SATIR.replace(PROFIL, `${PROFIL}-abc123`), SATIR.toUpperCase()]) expect(kalan(platform, satir)).toMatchObject({ kapandi: false, kapanan: [] }); expect(kalan(platform, `chromium --user-data-dir=${PROFIL}\n`).kapanan).toEqual([4168]);
    const f = `/usr/lib/firefox/firefox --no-remote --profile ${PROFIL} --headless http://127.0.0.1:5280/`; expect(kalan(platform, f).kapanan).toEqual([4168]); expect(kalan(platform, f.replace(PROFIL, `${PROFIL}-abc123`)).kapanan).toEqual([]);
    for (const [tarayici, program] of [[1, 77], [0, 77], [-4168, 77], [1.5, 77], [4168, 1], [4168, 0], [4168, -77]]) expect(kalan(platform, SATIR, { tarayici, program })).toEqual({ kapandi: false, sorulan: [], kapanan: [] });
  }
});
it("Windows: kalan tarayıcı yine PowerShell ile sorulur, profil büyük küçük harfe bakılmadan tanınır, 4 ve altındaki numaraya dokunulmaz", () => {
  const s = kalan('win32', SATIR.toUpperCase()); expect(s).toMatchObject({ kapandi: true, kapanan: [4168] }); expect(s.sorulan[0]![0]).toMatch(/powershell\.exe$/); expect(s.sorulan[0]![1].at(-1)).toContain('ProcessId=4168'); expect(kalan('win32', SATIR, { tarayici: 4 })).toEqual({ kapandi: false, sorulan: [], kapanan: [] });
});
it.skipIf(process.platform === 'win32')('sürüm Windows dışında klasöre bakılmadan boş döner', () => { expect(surumu(join(import.meta.dirname, 'olmayan-klasor', 'chrome'))).toBe(''); });
/** Tarayıcıyı bulan ve programı başlatan işlev dışarıdan verilir, sahte sürecin olayları elle yollanır. Program dosyasının klasörü vardır ki Windows'ta sürüm okunurken hata çıkmasın. */
const ADRES = 'http://127.0.0.1:5280/', UYGULAMA = paket('/Applications', 'Google Chrome'); afterEach(() => { vi.unstubAllEnvs(); });
const ac = () => { const l: { komut: string; args: string[]; surec: EventEmitter }[] = []; sayfaAc(ADRES, { bul: () => ({ ad: 'Chrome', yol: join(import.meta.dirname, 'chrome'), uygulama: UYGULAMA }), baslat: (komut, args) => { const surec = Object.assign(new EventEmitter(), { unref: () => undefined }); l.push({ komut, args, surec }); return surec; } }); return l; };
it('macOS: sayfa open -a ile açılır; open hata koduyla biterse veya başlayamazsa varsayılan tarayıcı bir kez açılır', () => {
  vi.stubEnv('ARSEVAN_TARAYICI', ''); let l = ac(); expect(l.map((x) => [x.komut, x.args])).toEqual([['open', ['-a', UYGULAMA, ADRES]]]); l[0]!.surec.emit('exit', 0); expect(l).toHaveLength(1);
  l = ac(); l[0]!.surec.emit('exit', 1); expect(l).toHaveLength(2); expect(l[1]!.args.at(-1)).toBe(ADRES);
  l = ac(); l[0]!.surec.emit('error', new Error('open yok')); l[0]!.surec.emit('exit', 1); expect(l).toHaveLength(2); expect(l[1]!.args.at(-1)).toBe(ADRES);
});
