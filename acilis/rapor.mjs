/** Kişinin gönderebileceği SORUN-RAPORU.txt dosyasını yazar. Dosyada ses, resim, yazılan metin, kullanıcı adı ve klasör yolu bulunmaz. Program dosyayı hiçbir yere göndermez. */
import { existsSync, readdirSync, readFileSync, statfsSync, writeFileSync } from 'node:fs';
import { cpus, freemem, homedir, hostname, release, tmpdir, totalmem, userInfo, version } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { GUNLUK, KOK, PARCALAR } from './ekran.mjs';
import { veriYolu } from './kapi.mjs';
import { surumu, tarayiciBul } from './tarayici.mjs';

/** Dağıtılan pakette Arsevan-Studio.cmd dosyasının yanı, kaynak kodda ana klasör. */
const UST = basename(KOK) === 'program' && existsSync(join(KOK, '..', 'Arsevan-Studio.cmd')) ? dirname(KOK) : KOK;
export const RAPOR = join(UST, 'SORUN-RAPORU.txt');
/** Düzenli ifadede büyük küçük harf eşlemesi Türkçe ı ve İ için çalışmaz, dördü birbirinin yerine sayılır. */
const kacir = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[iıİI]/g, '[iıİI]'), dene = (f) => { try { return f(); } catch { return 'okunamadı'; } };

/** Kişisel bilgiyi siler. Program klasörü "<program>" olur, başka her tam yol satır veya tırnak sonuna kadar gider. */
export function ayikla(yazi, kisi = { ad: userInfo().username, ev: homedir(), makine: hostname() }) {
  let s = String(yazi).replaceAll('\r', '');
  const yol = (y, yerine) => { const parca = y.split(/[\\/]+/).filter(Boolean).flatMap((p) => [`(?:${kacir(p)}|${kacir(encodeURI(p))})`]); s = s.replace(new RegExp(parca.join('[\\\\/]+'), 'giu'), yerine); };
  yol(KOK, '<program>'); yol(UST, '<program>'); for (const y of [process.env.ARSEVAN_VERI, process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ArsevanStudio'), process.platform !== 'win32' && veriYolu()]) if (y) yol(y, '<kayıtlar>'); for (const y of [tmpdir(), kisi.ev]) if (y) yol(y, '<kişisel>');
  s = s.replace(/(?:file:\/\/\/)?\b[a-z]:[\\/][^"'\n]*/giu, '<yol>').replace(/\\\\[^\\\s"']+\\[^"'\n]*/gu, '<yol>').replace(/<kişisel>[^"'\n]*/gu, '<yol>');
  s = s.replace(/,?\s*\.{0,3}"[^\n]*"(?:\.{3})?\s*is not valid JSON/gu, ' (içerik yazılmadı) is not valid JSON');   // Node.js bu hatada dosyanın içinden parça gösterir
  for (const [k, yerine] of [[kisi.ad, '<kişi>'], [kisi.makine, '<bilgisayar>']]) if (k && k.length > 2) s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${kacir(k)}(?![\\p{L}\\p{N}])`, 'giu'), yerine); return s;
}
const gb = (b) => `${(b / 2 ** 30).toFixed(1).replace('.', ',')} GB`;
/** Raporu baştan yazar. Döner: yazıldı mı. */
export function raporYaz(durum) {
  const satirlar = dene(() => readFileSync(GUNLUK, 'utf8').trimEnd().split('\n')), l = Array.isArray(satirlar) ? satirlar : [], kodlar = l.filter((x) => /ARS-\d{3}/.test(x)).slice(-10), t = dene(tarayiciBul), var_ = (ad) => dene(() => readdirSync(PARCALAR)).includes?.(ad) ? 'var' : 'yok';
  const paket = dene(() => /assets\/index-([\w-]+)\.js/.exec(readFileSync(join(KOK, 'dist', 'index.html'), 'utf8'))?.[1] ?? 'yok');
  const metin = ['ARSEVAN STUDIO SORUN RAPORU', '', 'Bu dosyada sesin, resimlerin, yazdıkların, adın ve dosyalarının yeri yazmaz.', 'Program bu dosyayı kimseye göndermez. Yardım istiyorsan sen gönderirsin.', '',
    `Tarih: ${new Date().toLocaleString('tr-TR')}`, `Program: ${dene(() => JSON.parse(readFileSync(join(KOK, 'package.json'), 'utf8')).version)}, sayfa ${paket}`, `${process.platform === 'win32' ? 'Windows' : 'Sistem'}: ${version()} ${release()}`, `Bellek: ${gb(totalmem())}, boş ${gb(freemem())}`, `İşlemci: ${cpus()[0]?.model.trim() ?? 'bilinmiyor'}, ${cpus().length} çekirdek`, `Diskte boş yer: ${dene(() => { const s = statfsSync(KOK); return gb(s.bavail * s.bsize); })}`,
    `Tarayıcı: ${t?.ad ? `${t.ad} ${dene(() => surumu(t.yol))}` : 'Chrome ve Edge bulunamadı'}`, `Yardımcı programlar: Node.js ${process.versions.node}, FFmpeg klasörü ${var_('ffmpeg-9.1')}`, `Son durum: ${durum}`, '', 'Son hata kodları:', ...(kodlar.length ? kodlar : ['yok']), '', 'Programın son kayıtları:', ...l.slice(-60).map((x) => x.slice(0, 400)), ''].join('\n');
  try { writeFileSync(RAPOR, `\uFEFF${ayikla(metin).replaceAll('\n', '\r\n')}`); return true; } catch { return false; }
}
if (process.argv[2] === '--yaz') process.exit(raporYaz('Program kendiliğinden kapandı.') ? 0 : 1);
