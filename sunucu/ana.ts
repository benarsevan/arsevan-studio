/** Uygulamanın sunucusu: dist klasöründeki sayfayı ve /api adreslerini yalnız 127.0.0.1 üzerinden verir. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { YENIDEN_AC } from '../acilis/ekran.mjs';
import { kilitle, kilitSor } from '../acilis/kapi.mjs';
import { hataSozu } from '../src/hatalar.ts';
import { Ajan } from './ajan.ts';
import { apiKur, ayarOku, dosyaVer } from './api.ts';
import { Canli } from './canli.ts';
import { basliklar, BELIRTEC, CSP } from './guvenlik.ts';
import { ISLER, KLASOR } from './klasor.ts';

const TUR: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
const ayar = ayarOku(), dist = join(import.meta.dirname, '../dist'), surum = createHash('sha256').update(await readFile(join(dist, 'index.html')).catch(() => '')).digest('hex').slice(0, 16), canli = new Canli(join(ayar.veri, 'acik-sekme'), surum), ajan = new Ajan(ayar.port, ISLER, canli);
/** Komut satırının açtığı program: siyah penceresi yoktur, işi ve açık sekmesi kalmayınca kendisi kapanır. */
const AJANLA = process.env.ARSEVAN_AJAN === '1', BOSTA = 600_000;
/** Güncelleme hazır. Siyah pencere açıksa kurulumu ve yeni sürümü baslat.mjs açar. Yoksa Arsevan-Studio dosyası yeni bir pencerede açılır, aynı işi o yapar. */
const yenidenAc = () => {
  if (!AJANLA) process.exit(YENIDEN_AC); const { ARSEVAN_AJAN: _, FFMPEG: __, ...env } = process.env;
  const cmd = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe'); spawn(cmd, ['/d', '/s', '/c', `"start "Arsevan Studio" "${cmd}" /d /c .\\Arsevan-Studio.cmd"`], { cwd: KLASOR, env, detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true }).unref(); process.exit(0);
};
const api = apiKur({ ...ayar, ajan, canli, /* cevap sayfaya ulaşsın */ yenidenAc: () => { setTimeout(yenidenAc, 200); } });
if (AJANLA) setInterval(() => { if (canli.acik) ajan.son = Date.now(); else if (!ajan.mesgul && Date.now() - ajan.son > BOSTA) process.exit(0); }, 15_000);
const sunucu = createServer((i, y) => {
  void (async () => {
    basliklar(y); if (!i.url?.startsWith('/api/ajan/')) ajan.son = Date.now(); if (await api(i, y)) return; const yol = new URL(i.url ?? '/', 'http://yerel').pathname; if (i.method !== 'GET' && i.method !== 'HEAD') { y.statusCode = 405; y.end(); return; }
    if (yol === '/' || yol === '/index.html') { y.setHeader('Content-Type', 'text/html; charset=utf-8'); y.setHeader('Content-Security-Policy', CSP); y.setHeader('Cache-Control', 'no-store'); y.end((await readFile(join(dist, 'index.html'), 'utf8')).replace('%BELIRTEC%', BELIRTEC).replace('%SISTEM%', process.platform)); return; }
    const m = /^\/((?:assets\/)?[\w-]+(?:\.[\w-]+)*\.(?:js|css|svg|png|jpg|webp|woff2|wav))$/.exec(yol); if (!m) { y.statusCode = 404; y.end(); return; } if (yol.startsWith('/assets/')) y.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); await dosyaVer(i, y, join(dist, m[1]!), TUR[extname(yol)]!);
  })().catch((h: Error) => { console.error('Beklenmeyen hata:', h.message); if (!y.headersSent) { y.statusCode = 500; y.end(); } else y.destroy(); });
});
sunucu.requestTimeout = 0;
sunucu.on('error', (h: NodeJS.ErrnoException) => { const [m, c] = hataSozu('ARS-103', process.platform); console.error(h.code === 'EADDRINUSE' ? `ARS-103: ${m} (${ayar.port}) ${c}` : `Sunucu açılamadı: ${h.message}`); process.exit(1); });
sunucu.listen(ayar.port, '127.0.0.1', async () => {
  // Çift tıklanan programın kilidini baslat.mjs tutar. Komutun açtığı kopya kilidi alamazsa klasörde başka program vardır: işi ona bırakır
  if (AJANLA && (await kilitle(() => `http://127.0.0.1:${ayar.port}/`)) !== null && typeof (await kilitSor()) === 'string') { console.log('Bu klasörde program zaten var, ikinci kopya açılmadı.'); process.exit(0); }
  void ajan.basla().catch((h: Error) => console.error(`Komutlar dinlenemiyor: ${h.message}`)); console.log(`Arsevan Studio hazır: http://127.0.0.1:${ayar.port}/`); });
