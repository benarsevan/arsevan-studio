/** Çizim dosyasını ve istediği dosyaları okur, kapalı kutuya gidecek paketi yapar. Çizimi yapay zekâ yazar, bu yüzden burada hiç çalışmaz:
 * görünmeyen sayfanın içindeki kutuda çalışır (sunucu/cizimKutusu.ts), orada internet, dosya ve programın sayfası yoktur. */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative } from 'node:path';

const EN_COK_DOSYA = 60, EN_COK_BOY = 4e6;
/** Satır başındaki import ve export … from. Kaçırılan bir yazım kutuda dosya bulamaz, dışarı çıkamaz. */
const BAG = /((?:^|;)\s*(?:import|export)\b[^;'"]*?\bfrom\s*|(?:^|;)\s*import\s*)(["'])([^"'\n]+)\2/gm;
/** Çizim hangi klasöre kopyalanırsa kopyalansın "cizim" klasöründeki araçları bulur. Başka yerden yalnız çizimin kendi klasörü ve "dosyalar" okunur.
 * Döner: { dosyalar, yollar, ana, takim }. Dosyalar istenen önce gelecek biçimde sıralıdır, bağları "kutu:<sıra>" olur. */
export function cizimPaketi({ dosya, klasor, takimli = false }) {
  const cizim = join(klasor, 'cizim'), kokler = [cizim, dirname(dosya), join(klasor, 'dosyalar')].filter((k) => existsSync(k)).map((k) => realpathSync(k)), sira = new Map(), dosyalar = [], yollar = []; let boy = 0;
  const icinde = (yol) => { const g = realpathSync(yol); return kokler.some((k) => { const r = relative(k, g); return !!r && !isAbsolute(r) && r.split(/[\\/]/)[0] !== '..'; }); };
  const bul = (ad, soran) => { const kapali = () => { throw new Error(`"${ad.slice(0, 80)}" burada açılamaz. Çizim yalnız "cizim" klasöründeki dosyaları kullanır`); }; if (!/^\.{1,2}\/.*\.mjs$/.test(ad)) kapali(); const arac = join(cizim, basename(ad)); if (existsSync(arac)) return arac; const yol = join(dirname(soran), ad); if (!existsSync(yol)) throw new Error(`"${ad}" dosyası yok`); if (!icinde(yol)) kapali(); return yol; };
  const al = (yol) => {
    const var_ = sira.get(yol); if (var_ === -1) throw new Error(`"${basename(yol)}" dolaylı olarak kendisini istiyor`); if (var_ !== undefined) return var_; sira.set(yol, -1); const m = readFileSync(yol, 'utf8').replace(/^\uFEFF/, ''); boy += m.length; if (sira.size > EN_COK_DOSYA || boy > EN_COK_BOY) throw new Error('Çizimin dosyaları çok büyük');
    const metin = m.replace(BAG, (_, once, t, ad) => `${once}${t}kutu:${al(bul(ad, yol))}${t}`); dosyalar.push({ ad: basename(yol), metin }); yollar.push(yol); sira.set(yol, dosyalar.length - 1); return dosyalar.length - 1;
  };
  const takim = takimli ? al(join(cizim, 'takim.mjs')) : -1; return { ana: al(dosya), takim, dosyalar, yollar };
}
/** Yazım hatasının yeri. Node dosyayı çalıştırmadan okur. */
export function yazimYeri(yollar) { for (const y of yollar) { const s = spawnSync(process.execPath, ['--check', y], { encoding: 'utf8', windowsHide: true, timeout: 10_000 }), n = s.status ? /\.mjs:(\d+)/.exec(s.stderr)?.[1] : ''; if (n) return `${basename(y)}:${n}`; } return ''; }
