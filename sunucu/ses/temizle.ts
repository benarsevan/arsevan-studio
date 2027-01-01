/** Kaydı temizler: uğultu ve gürültü azalır, S sesleri yumuşar, ses düzeyi eşitlenir, boşluklar kısalır. Hepsi bu bilgisayardaki FFmpeg ile yapılır; ham kayıt değişmez. */
import { setImmediate } from 'node:timers/promises';
import { HZ } from '../../src/ortak.ts';
import type { HaritaParcasi } from '../../src/ses/harita.ts';
import { ffmpegSes } from '../ffmpeg.ts';
import { cozumle, hizaKaymasi } from './cozumle.ts';
import { sinirla } from './dsp.ts';
import { duraklariKis, duraklariKisalt, konusmaYerleri } from './durak.ts';
import { ISLIK_SINIRI, isligiYumusat } from './islik.ts';
import { type Yukseklik, yukseklikOlc } from './yukseklik.ts';
import { HEDEF_LUFS, sonSuzgec, TAVAN_DBTP, zincirKur } from './zincir.ts';

/** Ağız ve sözler temiz sese göre kurulur; süzgeçler sesi bundan çok kaydırırsa sonuç kullanılmaz (0,5 ms). */
const EN_COK_KAYMA = HZ / 2000;
/** Duraklar konuşmanın bu kadar altına iner (dB). Tam sessizlik yapay durur. */
const DURAK_HEDEF = 58, DURAK_EN = 16;

/** Sesi süzgeçlerden geçirir ve çıkanı aynı çağrıda ölçer. framelog=verbose kare satırlarını gizler; quiet FFmpeg 5.1'de yoktur, süzgeç açılmaz. */
export async function suzOlc(x: Float32Array, suzgec: string, sinyal?: AbortSignal): Promise<Yukseklik & { ses: Float32Array }> {
  const { ses, yazi } = await ffmpegSes(x, `${suzgec},ebur128=peak=true:framelog=verbose`, sinyal), o = yazi.slice(yazi.lastIndexOf('Summary:')), sayi = (d: RegExp) => Number(d.exec(o)?.[1] ?? NaN); return { ses, lufs: sayi(/I:\s+(-?[\d.]+) LUFS/), tepe: sayi(/Peak:\s+(-?[\d.]+) dBFS/), lra: sayi(/LRA:\s+(-?[\d.]+) LU/) };
}
export interface Temiz { ses: Float32Array; harita: HaritaParcasi[]; suzgecler: string[] }
/** Kayıt temizlenemiyorsa hata verir; çağıran ham sesle devam eder. */
export async function temizle(ham: Float32Array, sinyal?: AbortSignal): Promise<Temiz> {
  /** Uzun hesaplar arasında sunucu öbür isteklere bakar; iş durdurulduysa burada biter. */
  const nefes = async () => { await setImmediate(); sinyal?.throwIfAborted(); };
  const y = yukseklikOlc(ham, HZ); await nefes(); const c = cozumle(ham, HZ); if (!(y.lufs > -65) || !c.konusmaOrani) throw new Error('Kayıtta konuşma bulunamadı');
  const suzgecler = zincirKur(c, y.lra, y.tepe - y.lufs), { ses: suzulen, lufs } = await suzOlc(ham, suzgecler.join(','), sinyal); if (Math.abs(suzulen.length - ham.length) > 1) throw new Error(`Sesin uzunluğu değişti: ${ham.length} yerine ${suzulen.length} örnek`);
  const kayma = hizaKaymasi(ham, suzulen, HZ); if (Math.abs(kayma) > EN_COK_KAYMA) throw new Error(`Ses ${kayma} örnek kaydı`);

  await nefes(); const ara = cozumle(suzulen, HZ), yerler = konusmaYerleri(suzulen, HZ); if (!yerler.length) throw new Error('Kayıtta konuşma bulunamadı');
  const kis = ara.araFarki === null ? 0 : sinirla(DURAK_HEDEF - ara.araFarki, 0, DURAK_EN), { ses: kisa, harita } = duraklariKisalt(duraklariKis(suzulen, HZ, yerler, kis), HZ, yerler);

  // S sesleri sıkıştırmadan sonra ölçülür; sıkıştırma onları öne çıkarır
  await nefes(); const ic = cozumle(kisa, HZ), ses = ic.islik > ISLIK_SINIRI ? isligiYumusat(kisa, HZ, ic.konusma) : kisa;
  // İlk tahmin durakları kısalmamış sesin düzeyidir; sınırlayıcı da sesi biraz kısar. Kalan fark ölçülüp yeniden verilir
  let kazanc = HEDEF_LUFS - lufs, son = ses; for (let i = 0; ; i++) { const o = await suzOlc(ses, sonSuzgec(kazanc, kisa.length), sinyal), fark = HEDEF_LUFS - o.lufs; son = o.ses; if (!Number.isFinite(fark) || o.tepe > TAVAN_DBTP + 0.7) throw new Error(`Ses düzeyi ayarlanamadı: ${o.lufs} LUFS, tepe ${o.tepe}`); if (Math.abs(fark) <= 0.3 || i === 2) break; kazanc += fark; }
  if (son.length !== kisa.length) throw new Error('Sesin uzunluğu değişti'); return { ses: son, harita, suzgecler };
}
