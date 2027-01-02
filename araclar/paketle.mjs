/** Dağıtılacak cikti/Arsevan-Studio.zip dosyasını üretir: npm run paketle. Sayfayı derler, yalnız çalışırken gereken dosyaları toplar, içeriği denetler. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { NODE, parcaIndir } from '../acilis/indir.mjs';
import { IC_ADLAR, icAdlar, icerikYaz, icSorunu, istekler, izle, kirikBaglar, klasorFarki } from './paketIci.mjs';

const kok = join(import.meta.dirname, '..'), cikti = join(kok, 'cikti'), paket = join(cikti, 'paket'), program = join(paket, 'program'), zip = join(cikti, 'Arsevan-Studio.zip');
const calistir = (args) => { const s = spawnSync(process.execPath, args, { cwd: kok, stdio: 'inherit' }); if (s.status !== 0) { console.error(`Paket üretilmedi: ${args[0]} başarısız.`); process.exit(1); } };
calistir([join(kok, 'araclar', 'kart.mjs')]); calistir([join(kok, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit']); calistir([join(kok, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn']);

/** Çalışırken okunan dosyalar: sunucudan ve iki açılış dosyasından başlar, göreli import'ları izler. */
const { dosyalar: gereken, eksik: yok } = izle(kok); if (yok.length) { console.error(`Paket üretilmedi, eksik dosya:\n${yok.join('\n')}`); process.exit(1); }

/** Kişinin göreceği çizim takımı; kendi karakterini ve sahnesini bununla çizdirir. Klasör olduğu gibi girer, içinde yalnız küçük metin dosyaları olur. */
const cizimsiz = ['takim.mjs', 'ortak.mjs', 'sahne.mjs', ...['col', 'dukkan', 'salon', 'sokak', 'ofis', 'esya', 'yan'].map((x) => `ornek/${x}.mjs`)].map((x) => `cizim/${x}`).filter((x) => !existsSync(join(kok, x))); if (cizimsiz.length) { console.error(`Paket üretilmedi, çizim takımı eksik:\n${cizimsiz.join('\n')}`); process.exit(1); }
rmSync(paket, { recursive: true, force: true }); rmSync(zip, { force: true }); mkdirSync(program, { recursive: true });
const koy = (kaynak, hedef) => { mkdirSync(dirname(hedef), { recursive: true }); cpSync(join(kok, kaynak), hedef, { recursive: true }); };
koy('Arsevan-Studio.cmd', join(paket, 'Arsevan-Studio.cmd')); koy('acilis/OKU.txt', join(paket, 'OKU.txt')); for (const y of ['studio.cmd', 'README.md', 'LICENSE', 'LISANSLAR.md', 'belgeler', 'AGENTS.md', 'CIZIM.md', 'CLAUDE.md', 'GEMINI.md', 'sahneler/OKU.md', 'sahneler/fis.js', 'sahneler/bildirim.js', 'cizim']) koy(y, join(paket, y));
for (const y of gereken.map((g) => relative(kok, g)).concat('dist', ...readdirSync(join(kok, 'acilis')).filter((a) => a.endsWith('.mjs')).map((a) => join('acilis', a)))) koy(y, join(program, y));
rmSync(join(program, 'dist', '.iz'), { force: true }); if (!readFileSync(join(program, 'dist', 'index.html'), 'utf8').includes('pencere.js')) rmSync(join(program, 'dist', 'pencere.js'), { force: true });   // sayfanın çağırmadığı eski dosya
koy('node_modules/@fontsource-variable/shantell-sans/LICENSE', join(program, 'lisanslar', 'Shantell-Sans-OFL.txt'));
/** Node.js paketin içinde gelir. Açılış dosyası onu kendisi indirince Windows Defender o dosyayı truva atı sanıp siliyordu. */
if (await parcaIndir(NODE, { kok }) !== 'tamam') { console.error('Paket üretilmedi: Node.js inmedi.'); process.exit(1); }
const nodeAdi = `node-v${NODE.surum}-win-x64`, nodeKlasoru = join(program, 'parcalar', `node-${NODE.surum}`), TAR = join(process.env.SystemRoot, 'System32', 'tar.exe'); mkdirSync(nodeKlasoru, { recursive: true });
if (spawnSync(TAR, ['-xf', join(kok, 'parcalar', 'indirme', `node-${NODE.surum}.zip`), '--strip-components=1', `${nodeAdi}/node.exe`, `${nodeAdi}/LICENSE`], { cwd: nodeKlasoru, stdio: 'inherit' }).status !== 0) { console.error('Paket üretilmedi: Node.js açılamadı.'); process.exit(1); }
const { name, version, type, engines } = JSON.parse(readFileSync(join(kok, 'package.json'), 'utf8')); writeFileSync(join(program, 'package.json'), `${JSON.stringify({ name, private: true, version, type, engines }, null, 2)}\n`);
icerikYaz(paket, version, NODE.surum);

/** Kişisel yol ve geliştirme dosyası pakete girmez. Girerse paket üretilmez. Komutların istediği dosya pakette yoksa da üretilmez. */
const dosyalar = readdirSync(paket, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name)), sorunlar = [], ORNEK = /^cizim[\\/]ornek[\\/][^\\/]+\.mjs$/;
sorunlar.push(...izle(program).eksik.map((e) => `eksik dosya: ${e}`), ...izle(paket, dosyalar.map((d) => relative(paket, d)).filter((d) => /^cizim[\\/].*\.mjs$/.test(d) && !ORNEK.test(d))).eksik.map((e) => `eksik dosya: ${e}`));
// Örnek kişinin dosyalar klasörüne kopyalanır; istediği dosya oradan bakılınca bulunmalı
for (const d of dosyalar.filter((x) => ORNEK.test(relative(paket, x)))) for (const y of istekler(d)) { const hedef = join(paket, 'dosyalar', relative(dirname(d), y)); if (!existsSync(hedef)) sorunlar.push(`eksik dosya: ${relative(paket, hedef)} (${relative(paket, d)} istiyor)`); }
const adlar = icAdlar(kok); if (!adlar) console.warn(`Uyarı: ${IC_ADLAR} yok, iç ad denetimi yapılmadı.`);
const kisisel = [userInfo().username, kok, kok.replaceAll('\\', '/'), kok.replaceAll('\\', '\\\\')];
for (const d of dosyalar.filter((x) => !x.startsWith(nodeKlasoru))) {
  const ad = relative(paket, d); if (/(^|[\\/])(node_modules|\.git|test|taslaklar|parcalar)([\\/]|$)|\.(map|log|env)$|\.test\./i.test(ad)) sorunlar.push(`geliştirme dosyası: ${ad}`);
  const s = icSorunu(readFileSync(d), kisisel, adlar ?? []); if (s) sorunlar.push(`${s}: ${ad}`);
}
sorunlar.push(...kirikBaglar(paket, dosyalar.map((d) => relative(paket, d)).filter((d) => d.endsWith('.md') && !d.startsWith('program'))).map((x) => `açılmayan bağlantı: ${x}`));
sorunlar.push(...klasorFarki(join(kok, 'cizim'), join(paket, 'cizim')).map((x) => `çizim takımı kaynakla aynı değil, ${x}`));
for (const d of dosyalar) { const ad = relative(paket, d); if (/^cizim[\\/]/.test(ad) && (!/\.(mjs|md)$/.test(ad) || statSync(d).size > 200_000 || /[\\/](uret|denetle|uyum|parcalar)\.mjs$/.test(ad))) sorunlar.push(`çizim takımında fazla dosya: ${ad}`); }
for (const c of ['Arsevan-Studio.cmd', 'studio.cmd']) if (/[^\r]\n/.test(readFileSync(join(paket, c), 'latin1'))) sorunlar.push(`${c} satır sonları CRLF değil, Windows dosyayı yanlış okur`);
for (const c of ['Arsevan-Studio.cmd', 'studio.cmd']) if (!readFileSync(join(kok, c), 'utf8').includes(`node-${NODE.surum}\\node.exe`)) sorunlar.push(`Node.js sürümü ${c} ile acilis/indir.mjs dosyasında farklı`);
if (statSync(join(kok, 'AGENTS.md')).size > 12_288) sorunlar.push('AGENTS.md 12 KB sınırını aşıyor');
if (sorunlar.length) { console.error(`Paket üretilmedi:\n${sorunlar.join('\n')}`); process.exit(1); }

const s = spawnSync(TAR, ['-a', '-cf', '../Arsevan-Studio.zip', ...readdirSync(paket)], { cwd: paket, stdio: 'inherit' }); if (s.status !== 0) process.exit(1);
console.log(`${dosyalar.map((d) => relative(paket, d)).join('\n')}\n\n${zip}\n${dosyalar.length} dosya, ${(statSync(zip).size / 1e6).toFixed(2)} MB\nSHA-256 ${createHash('sha256').update(readFileSync(zip)).digest('hex')}`);
