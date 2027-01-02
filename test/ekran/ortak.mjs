/** Ekran testinin ortak bölümü: ayrı bağlantı noktası ve veri klasörüyle derlenmiş uygulamayı açar. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { chromium, firefox } from 'playwright-core';
/** Gruplar aynı anda koşar; her biri o anda boş olan bir bağlantı noktası alır. */
export const GRUPLAR = ['genis', 'dar', 'kendi', 'sesler', 'icerik', 'koruma', 'cekim', 'kurgu', 'canli'], GRUP = process.argv[2] ?? '';
export const PORT = await new Promise((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); }), ADRES = `http://127.0.0.1:${PORT}/`;
export async function sunucuAc(veri, kok = process.cwd()) {
  const s = spawn(process.execPath, ['sunucu/ana.ts'], { cwd: kok, env: { ...process.env, ARSEVAN_PORT: String(PORT), ARSEVAN_VERI: veri, ARSEVAN_TARAYICI: '0', ARSEVAN_GUNCELLEME: '0' }, stdio: ['ignore', 'pipe', 'pipe'] }); let gunluk = ''; process.on('exit', () => s.kill());
  await new Promise((tamam, hata) => { const z = setTimeout(() => hata(new Error(`Sunucu açılmadı: ${gunluk}`)), 15_000), al = (b) => { gunluk += b; if (gunluk.includes('hazır')) { clearTimeout(z); tamam(); } }; s.stdout.on('data', al); s.stderr.on('data', al); });
  return { gunluk: () => gunluk, kapat: () => new Promise((t) => { s.once('exit', t); s.kill(); }) };
}
/** ARSEVAN_EKRAN=firefox testleri Firefox'ta koşar; önce bir kez: npx playwright-core install firefox */
export const FIREFOX = process.env.ARSEVAN_EKRAN === 'firefox';
const FIREFOX_AYARLARI = { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0, 'dom.events.testing.asyncClipboard': true };
export const tarayiciAc = async (ek = []) => { if (FIREFOX) return firefox.launch({ firefoxUserPrefs: FIREFOX_AYARLARI }); const args = ['--autoplay-policy=no-user-gesture-required', ...ek]; try { return await chromium.launch({ channel: 'chrome', args }); } catch { return chromium.launch({ channel: 'msedge', args }); } };
