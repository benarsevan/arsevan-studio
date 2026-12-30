/** Tarayıcı bulma: macOS ve Linux'ta kurulu Chrome, Edge veya Chromium bulunur; hiçbiri yoksa varsayılan tarayıcı açılır. */
import { EventEmitter } from 'node:events';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { sayfaAc, surumu, tarayiciBul } from '../acilis/tarayici.mjs';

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
it.skipIf(process.platform === 'win32')('sürüm Windows dışında klasöre bakılmadan boş döner', () => { expect(surumu(join(import.meta.dirname, 'olmayan-klasor', 'chrome'))).toBe(''); });
/** Tarayıcıyı bulan ve programı başlatan işlev dışarıdan verilir, sahte sürecin olayları elle yollanır. Program dosyasının klasörü vardır ki Windows'ta sürüm okunurken hata çıkmasın. */
const ADRES = 'http://127.0.0.1:5280/', UYGULAMA = paket('/Applications', 'Google Chrome'); afterEach(() => { vi.unstubAllEnvs(); });
const ac = () => { const l: { komut: string; args: string[]; surec: EventEmitter }[] = []; sayfaAc(ADRES, { bul: () => ({ ad: 'Chrome', yol: join(import.meta.dirname, 'chrome'), uygulama: UYGULAMA }), baslat: (komut, args) => { const surec = Object.assign(new EventEmitter(), { unref: () => undefined }); l.push({ komut, args, surec }); return surec; } }); return l; };
it('macOS: sayfa open -a ile açılır; open hata koduyla biterse veya başlayamazsa varsayılan tarayıcı bir kez açılır', () => {
  vi.stubEnv('ARSEVAN_TARAYICI', ''); let l = ac(); expect(l.map((x) => [x.komut, x.args])).toEqual([['open', ['-a', UYGULAMA, ADRES]]]); l[0]!.surec.emit('exit', 0); expect(l).toHaveLength(1);
  l = ac(); l[0]!.surec.emit('exit', 1); expect(l).toHaveLength(2); expect(l[1]!.args.at(-1)).toBe(ADRES);
  l = ac(); l[0]!.surec.emit('error', new Error('open yok')); l[0]!.surec.emit('exit', 1); expect(l).toHaveLength(2); expect(l[1]!.args.at(-1)).toBe(ADRES);
});
