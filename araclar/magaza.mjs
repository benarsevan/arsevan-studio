/** Microsoft Store'a yüklenecek cikti/Arsevan-Studio.msix dosyasını üretir: npm run magaza. ZIP'in içeriğini (npm run paketle) alır, açılış programını ekler. Windows SDK ister. Paket imzasızdır, Store kendisi imzalar. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { eskiSoz, magazaSozu, sdkBul, tanitim } from './magazaIci.mjs';

const kok = join(import.meta.dirname, '..'), cikti = join(kok, 'cikti'), yer = join(cikti, 'magaza'), paket = join(yer, 'paket'), msix = join(cikti, 'Arsevan-Studio.msix'), kaynak = join(kok, 'magaza');
const ol = (neden) => { console.error(`Store paketi üretilmedi: ${neden}`); process.exit(1); };
const calistir = (program, args, cwd = kok) => { const s = spawnSync(program, args, { cwd, encoding: 'utf8', windowsHide: true }); if (s.status !== 0) ol(`${program}\n${s.error?.message ?? `${s.stdout}${s.stderr}`}`); };
export const DERLEYICI = join(process.env.SystemRoot ?? 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
/** Açılış programını derler; test de bunu kullanır. */
export const acDerle = (hedef) => calistir(DERLEYICI, ['/nologo', '/target:exe', '/platform:x64', '/optimize+', '/codepage:65001', '/warnaserror+', `/win32icon:${join(kaynak, 'simge.ico')}`, `/out:${hedef}`, join(kaynak, 'Ac.cs')]);

function uret() {
  const sdkKok = join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Windows Kits', '10', 'bin'), sdk = existsSync(sdkKok) ? sdkBul(readdirSync(sdkKok), sdkKok) : ''; if (!sdk || !existsSync(join(sdk, 'makeappx.exe'))) ol('Windows SDK yok.');
  const p = spawnSync(process.execPath, [join(kok, 'araclar', 'paketle.mjs')], { cwd: kok, stdio: 'inherit' }); if (p.status !== 0) process.exit(1);
  rmSync(yer, { recursive: true, force: true }); rmSync(msix, { force: true }); mkdirSync(yer, { recursive: true }); cpSync(join(cikti, 'paket'), paket, { recursive: true }); cpSync(join(kaynak, 'gorsel'), join(yer, 'gorsel'), { recursive: true });

  rmSync(join(paket, 'program', 'icerik.json'));   // programın kendini güncellemesi bu listeyi ister, Store kopyasını Windows yeniler
  const paketJson = join(paket, 'program', 'package.json'), bilgi = { ...JSON.parse(readFileSync(paketJson, 'utf8')), magaza: true }; writeFileSync(paketJson, `${JSON.stringify(bilgi, null, 2)}\n`);
  const dosyalar = readdirSync(paket, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name)).sort(), ozet = createHash('sha256');
  for (const d of dosyalar) {
    const ad = relative(paket, d), kisiye = /\.(mjs|js|ts|cmd)$|^OKU\.txt$|^AGENTS\.md$/.test(ad) && !/[\\/]parcalar[\\/]/.test(ad);   // README.md ve belgeler ZIP'i anlatır, oldukları gibi kalır
    if (kisiye) { const once = readFileSync(d, 'utf8'), sonra = magazaSozu(once), kalan = eskiSoz(sonra); if (kalan) ol(`${ad} içinde ZIP'e özel söz kaldı, magazaIci.mjs dosyasına ekle: ${kalan}`); if (sonra !== once) writeFileSync(d, sonra); }
    ozet.update(ad).update(readFileSync(d));
  }
  writeFileSync(join(paket, 'program', 'magaza.json'), `${JSON.stringify({ surum: bilgi.version, ozet: ozet.digest('hex') })}\n`);

  const kimlik = JSON.parse(readFileSync(join(kaynak, 'kimlik.json'), 'utf8')); acDerle(join(yer, 'ArsevanStudio.exe')); writeFileSync(join(yer, 'AppxManifest.xml'), tanitim(kimlik, bilgi.version));
  // Görev çubuğundaki simge boyutları resources.pri dosyasından bulunur
  const ayar = join(cikti, 'pri.xml'); calistir(join(sdk, 'makepri.exe'), ['createconfig', '/cf', ayar, '/dq', 'tr-TR', '/o']); writeFileSync(ayar, readFileSync(ayar, 'utf8').replace(/<packaging>[\s\S]*?<\/packaging>/, ''));   // yoksa büyük simgeler ayrı dosyaya gider, tek pakette bulunamaz
  const gorselli = join(cikti, 'pri'); rmSync(gorselli, { recursive: true, force: true }); mkdirSync(gorselli); cpSync(join(yer, 'gorsel'), join(gorselli, 'gorsel'), { recursive: true }); cpSync(join(yer, 'AppxManifest.xml'), join(gorselli, 'AppxManifest.xml'));
  calistir(join(sdk, 'makepri.exe'), ['new', '/pr', gorselli, '/cf', ayar, '/mn', join(gorselli, 'AppxManifest.xml'), '/of', join(yer, 'resources.pri'), '/o']); rmSync(gorselli, { recursive: true, force: true }); rmSync(ayar, { force: true });
  calistir(join(sdk, 'makeappx.exe'), ['pack', '/d', yer, '/p', msix, '/o']);
  console.log(`\n${msix}\n${(statSync(msix).size / 1e6).toFixed(2)} MB, sürüm ${bilgi.version}.0${/Deneme/.test(kimlik.ad) ? "\nKimlik denemeliktir. Store'a yüklemeden önce magaza/kimlik.json dosyasına Partner Center'daki ad ve yayıncıyı yaz." : ''}`);
}
if (process.argv[1] === import.meta.filename) uret();
