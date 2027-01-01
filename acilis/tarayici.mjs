/** Sayfayı kişinin tarayıcısında yeni bir sekmede açar. Program Chrome ve Edge ile denendi; varsayılan başka bir tarayıcıysa bilgisayardaki Chrome veya Edge kullanılır. İkisi de yoksa varsayılan tarayıcı açılır. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { gunluk } from './ekran.mjs';

const windows = process.platform === 'win32', SISTEM = process.env.SystemRoot ?? 'C:\\Windows';
const TARAYICILAR = { Chrome: ['Google', 'Chrome', 'Application', 'chrome.exe'], Edge: ['Microsoft', 'Edge', 'Application', 'msedge.exe'] };
const yolu = (ad) => ['ProgramW6432', 'ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].map((k) => process.env[k]).filter(Boolean).map((k) => join(k, ...TARAYICILAR[ad])).find(existsSync) ?? '';
/** Varsayılan tarayıcı bu ikisinden biriyse o seçilir, çünkü kişinin sohbet hesabı büyük olasılıkla orada açıktır. */
const varsayilan = () => spawnSync(join(SISTEM, 'System32', 'reg.exe'), ['query', 'HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice', '/v', 'ProgId'], { encoding: 'utf8', windowsHide: true }).stdout ?? '';

const MAC = { Chrome: 'Google Chrome', Edge: 'Microsoft Edge', Chromium: 'Chromium' }, LINUX = { Chrome: ['google-chrome', 'google-chrome-stable'], Edge: ['microsoft-edge', 'microsoft-edge-stable'], Chromium: ['chromium', 'chromium-browser'] };
/** Windows dışında program dosyasının arandığı yerler: macOS'ta Applications klasörleri, Linux'ta PATH. */
const adaylar = (ad, platform, env, ev) => (platform === 'darwin' ? ['/Applications', join(ev(), 'Applications')].map((k) => join(k, `${MAC[ad]}.app`, 'Contents', 'MacOS', MAC[ad])) : LINUX[ad].flatMap((a) => (env.PATH ?? '').split(':').filter(Boolean).map((k) => join(k, a))));

/** Döner: { ad, yol }. Chrome ve Edge yoksa null. macOS ve Linux'ta varsayılan tarayıcıya bakılmaz; sırayla Chrome, Edge, Chromium aranır. macOS'ta uygulama (.app klasörü) da döner. */
export function tarayiciBul({ platform = process.platform, env = process.env, ev = homedir, varMi = existsSync } = {}) {
  if (platform !== 'win32') { for (const ad of ['Chrome', 'Edge', 'Chromium']) { const yol = adaylar(ad, platform, env, ev).find((y) => varMi(y)); if (yol) return { ad, yol, ...(platform === 'darwin' && { uygulama: join(yol, '..', '..', '..') }) }; } return null; }
  const sira = /MSEdge/i.test(varsayilan()) ? ['Edge', 'Chrome'] : ['Chrome', 'Edge'];
  for (const ad of sira) { const yol = yolu(ad); if (yol) return { ad, yol }; } return null;
}
/** Firefox ve onun tabanını kullanan Zen: yalnız macOS ve Linux'ta, öbürlerinin hiçbiri yoksa kullanılır. */
const firefoxlar = (platform, env, ev) => (platform === 'darwin' ? ['/Applications', join(ev(), 'Applications')].map((k) => ({ ad: 'Firefox', yol: join(k, 'Firefox.app', 'Contents', 'MacOS', 'firefox') })) : [['Firefox', 'firefox'], ['Zen', 'zen-browser']].flatMap(([ad, a]) => (env.PATH ?? '').split(':').filter(Boolean).map((k) => ({ ad, yol: join(k, a) }))));
/** Görünmeyen sayfa için: Windows'ta hazır gelen Edge, sonra Chrome. macOS ve Linux'ta kurulu olanlar sırayla Chrome, Edge, Chromium; hiçbiri yoksa Firefox. Program dosyasının yolu döner. firefox: açılış seçenekleri başkadır. */
export const edgeOnce = ({ platform = process.platform, env = process.env, ev = homedir, varMi = existsSync } = {}) => { const l = (platform === 'win32' ? ['Edge', 'Chrome'].map((ad) => ({ ad, yol: yolu(ad) })).filter((t) => t.yol) : ['Chrome', 'Edge', 'Chromium'].map((ad) => ({ ad, yol: adaylar(ad, platform, env, ev).find((y) => varMi(y)) ?? '' })).filter((t) => t.yol)); if (l.length || platform === 'win32') return l; const f = firefoxlar(platform, env, ev).find((t) => varMi(t.yol)); return f ? [{ ...f, firefox: true }] : []; };
/** Program birden kapanınca geride kalan görünmeyen tarayıcıyı kapatır. Yalnız programı kapanmış, aynı numarayla ve bu profille duran tarayıcı kapatılır. Döner: kapandı mı. macOS ve Linux'ta komut satırı ps ile okunur; 1 ve altındaki numara süreç değil sistem veya süreç grubudur, dokunulmaz. */
export function kalaniKapat(tarayici, program, profil, { platform = process.platform, calistir = spawnSync, oldur = (no, sinyal) => process.kill(no, sinyal) } = {}) {
  const w = platform === 'win32'; if (!Number.isInteger(tarayici) || tarayici <= (w ? 4 : 1) || !Number.isInteger(program) || (!w && program <= 1)) return false; try { oldur(program, 0); return false; } catch (h) { if (h.code !== 'ESRCH') return false; }
  const satir = (w ? calistir(join(SISTEM, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${tarayici}').CommandLine`], { encoding: 'utf8', windowsHide: true, timeout: 10_000 }) : calistir('ps', ['-ww', '-o', 'command=', '-p', String(tarayici)], { encoding: 'utf8', timeout: 10_000 })).stdout ?? '';
  if (!(w ? satir.toLowerCase().includes(`--user-data-dir=${profil}`.toLowerCase()) : [`--user-data-dir=${profil}`, `--profile ${profil}`].some((x) => satir.split(x).slice(1).some((kalan) => /^(\s|$)/.test(kalan))))) return false; try { oldur(tarayici); return true; } catch { return false; }
}
/** Kurulu sürüm, programın yanındaki klasörün adıdır. Windows dışında klasöre bakılmaz, boş söz döner. */
export const surumu = (yol) => (windows ? readdirSync(dirname(yol)).filter((a) => /^\d+(\.\d+)+$/.test(a)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) ?? '' : '');

/** Her çağrı yeni bir sekme açar; çağıran önce açık sekme var mı diye sunucuya sorar (sunucu/canli.ts). ARSEVAN_TARAYICI=0 sayfayı açmaz, yalnız günlüğe yazar. ARSEVAN_TARAYICI_EK paket denemesi içindir: tarayıcıya "|" ile ayrılmış ek seçenekler verir. */
export function sayfaAc(adres, { bul = tarayiciBul, baslat = spawn } = {}) {
  if (process.env.ARSEVAN_TARAYICI === '0') { gunluk('Sekme açılacaktı'); return; }
  const ac = (yol, args, olmazsa) => { const c = baslat(yol, args, { detached: true, stdio: 'ignore', cwd: windows ? SISTEM : undefined }); c.on('error', (h) => { gunluk(`Tarayıcı açılamadı: ${h.message}`); olmazsa?.(); }); c.unref(); return c; };
  const genel = () => ac(windows ? join(SISTEM, 'explorer.exe') : process.platform === 'darwin' ? 'open' : 'xdg-open', [adres]), t = bul(); gunluk(`Yeni sekme: ${t ? `${t.ad} ${surumu(t.yol)}` : 'varsayılan tarayıcı'}`); if (!t) { genel(); return; }
  // macOS: mikrofon izni terminale değil tarayıcıya sorulsun diye program dosyası doğrudan çalıştırılmaz. open başlayamazsa veya hata koduyla biterse varsayılan tarayıcı bir kez açılır
  if (t.uygulama) { let acildi = false; const yedek = () => { if (!acildi) { acildi = true; genel(); } }; ac('open', ['-a', t.uygulama, adres], yedek).on('exit', (kod) => { if (kod !== 0 && !acildi) { gunluk(`Tarayıcı açılamadı: open ${kod} koduyla bitti`); yedek(); } }); return; }
  ac(t.yol, ['--no-first-run', '--no-default-browser-check', ...(process.env.ARSEVAN_TARAYICI_EK ?? '').split('|').filter(Boolean), adres], genel);
}
/** Klasörü dosya gezgininde açar. ARSEVAN_TARAYICI=0 açmaz, yalnız günlüğe yazar. */
export function klasorAc(yol) { gezgin([yol]); }
/** Dosyanın klasörünü açar, dosyayı seçili gösterir. Gezgin tırnağı yalnız yolun çevresinde anlar, bu yüzden satır olduğu gibi verilir; Windows'ta dosya adında tırnak olamaz. */
export function dosyaGoster(yol) { if (windows) gezgin([`/select,"${yol}"`], true); else gezgin(process.platform === 'darwin' ? ['-R', yol] : [dirname(yol)]); }
function gezgin(args, aynen = false) {
  if (process.env.ARSEVAN_TARAYICI === '0') { gunluk('Klasör açılacaktı'); return; }
  const c = spawn(windows ? join(SISTEM, 'explorer.exe') : process.platform === 'darwin' ? 'open' : 'xdg-open', args, { detached: true, stdio: 'ignore', cwd: windows ? SISTEM : undefined, windowsVerbatimArguments: aynen }); c.on('error', (h) => gunluk(`Klasör açılamadı: ${h.message}`)); c.unref();
}
