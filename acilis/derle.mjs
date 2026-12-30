/** Sayfayı (dist) hazırlar. Dağıtılan ZIP'te sayfa hazır gelir ve burada iş yoktur. Kaynak koddan açılınca paketleri kurar ve sayfayı derler. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { dur, ekran, gunluk, KAYNAK_SOZU, KOK, PARCALAR } from './ekran.mjs';

const KAYNAK = ['src', 'public', 'ornek', 'kahramanlar', 'index.html', 'vite.config.ts', 'package-lock.json'];
/** Kaynak dosyaların özeti. Biri değişince sayfa yeniden derlenir. */
function kaynakIzi() {
  const h = createHash('sha256'), gez = (y) => { const s = statSync(y, { throwIfNoEntry: false }); if (!s) return; if (s.isDirectory()) for (const ad of readdirSync(y).sort()) gez(join(y, ad)); else h.update(relative(KOK, y)).update('\0').update(readFileSync(y)); };
  for (const k of KAYNAK) gez(join(KOK, k)); return h.digest('hex');
}
const esit = (yol, iz) => existsSync(yol) && readFileSync(yol, 'utf8') === iz;
/** Komutu çalıştırır, bütün çıktısını günlüğe yazar. Döner: başarıyla bitti mi. */
const calistir = (args, env) => new Promise((r) => { const s = spawn(process.execPath, args, { cwd: KOK, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); s.stdout.on('data', gunluk); s.stderr.on('data', gunluk); s.on('error', (h) => { gunluk(h.message); r(false); }); s.on('close', (k) => r(k === 0)); });
/** Kurulu Node.js'in npm'i: Windows'ta node'un yanında, macOS ve Linux'ta bir üstteki lib klasöründe durur. */
const npmYolu = () => { const node = dirname(process.execPath), npm = ['node_modules', 'npm', 'bin', 'npm-cli.js'], yan = join(node, ...npm); return (process.platform !== 'win32' && [yan, join(node, '..', 'lib', ...npm)].find(existsSync)) || yan; };

export async function sayfaHazirla(sistem) {
  const sayfa = join(KOK, 'dist', 'index.html'); if (!existsSync(join(KOK, 'vite.config.ts'))) { if (!existsSync(sayfa)) await dur('Programın bazı dosyaları eksik.', 'ZIP dosyasını yeniden indir, sağ tıkla ve "Tümünü ayıkla" de.'); return; }
  const iz = kaynakIzi(), izDosyasi = join(KOK, 'dist', '.iz'); if (existsSync(sayfa) && esit(izDosyasi, iz)) return;
  const kilit = createHash('sha256').update(readFileSync(join(KOK, 'package-lock.json'))).digest('hex'), kurulum = join(KOK, 'node_modules', '.arsevan-kurulum');
  if (!esit(kurulum, kilit)) {
    const { npmHazirla, yerVarMi } = await import('./indir.mjs'), npm = sistem ? process.env.npm_execpath ?? npmYolu() : await npmHazirla(), onbellek = join(PARCALAR, 'npm-onbellek'), args = [npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--no-update-notifier', '--cache', onbellek]; await yerVarMi(600e6);
    ekran('İlk açılış hazırlanıyor, bu yalnız bir kez olur. Bu pencere açık kalsın.', '', ...KAYNAK_SOZU);
    // --use-system-ca: internet trafiğini denetleyen virüs programlarının sertifikası Windows'ta kayıtlıdır, Node.js onu ancak böyle görür.
    const tamam = await calistir(args, { NODE_OPTIONS: '--use-system-ca' });
    if (!tamam) await dur('İnternete ulaşılamadı veya hazırlık yarıda kaldı.', 'Bağlantını kontrol et, sonra Arsevan-Studio dosyasını yeniden aç.'); writeFileSync(kurulum, kilit); rmSync(onbellek, { recursive: true, force: true });
  }
  ekran('Sayfa hazırlanıyor.'); if (!(await calistir([join(KOK, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn']))) await dur('Sayfa hazırlanamadı.', 'Arsevan-Studio dosyasını yeniden aç.'); writeFileSync(izDosyasi, iz);
}
