/** Siyah pencere ve günlük dosyası: ekrana yalnız kısa Türkçe açıklama düşer, ayrıntı parcalar/gunluk.log dosyasına yazılır. */
import { appendFileSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const KOK = join(import.meta.dirname, '..'), PARCALAR = join(KOK, 'parcalar'), GUNLUK = join(PARCALAR, 'gunluk.log');
export function gunluk(yazi) {
  try {
    mkdirSync(PARCALAR, { recursive: true }); if ((statSync(GUNLUK, { throwIfNoEntry: false })?.size ?? 0) > 1e6) rmSync(GUNLUK);
    appendFileSync(GUNLUK, `[${new Date().toLocaleString('tr-TR')}] ${String(yazi).trimEnd()}\n`);
  } catch { /* günlük yazılamıyorsa program yine açılır */ }
}
const temizle = () => { if (process.stdout.isTTY) process.stdout.write('\x1b[2J\x1b[3J\x1b[H'); };
/** Ekranı siler, başlığı ve verilen satırları yazar. */
export function ekran(...satirlar) { temizle(); console.log(['', 'ARSEVAN STUDIO', '', ...satirlar].map((s) => (s ? `  ${s}` : '')).join('\n')); }
/** Açıklamayı yazar ve çıkar. 43 kodu, Arsevan-Studio.cmd dosyasına "açıklama yazıldı, pencereyi açık tut" der. */
export async function cik(...satirlar) { ekran(...satirlar); await new Promise((r) => { process.stdout.write('', r); }); process.exit(43); }
/** Sunucunun bu kodla kapanması "güncelleme hazır, dosyaları değiştir ve yeniden aç" demektir. */
export const YENIDEN_AC = 44;
/** Hatada çıkar: önce sorun raporunu yazar, dosyanın adını da söyler. */
export async function dur(...satirlar) { gunluk(satirlar.join(' ')); const yazildi = await import('./rapor.mjs').then((m) => m.raporYaz(satirlar.join(' ')), () => false); await cik(...satirlar, ...(yazildi ? ['', RAPOR_SOZU] : [])); }
/** Hazır programın indirildiği yer ve sorunların yazıldığı herkese açık sayfa. Aynı sözler Arsevan-Studio.cmd, README.md ve OKU.txt dosyalarında da durur; test/paket.test.ts karşılaştırır. */
export const INDIRME_ADRESI = 'https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip', RAPOR_ADRESI = 'https://github.com/benarsevan/arsevan-studio/issues';
/** Kaynak kodu indiren kişinin siyah pencerede gördüğü söz. */
export const KAYNAK_SOZU = ['Bu klasörde programın kaynak kodu var. Hazır program daha çabuk açılır, buradan indir:', INDIRME_ADRESI, 'Bununla devam edersen de açılır, ilk hazırlık birkaç dakika sürer.'];
export const RAPOR_SOZU = `Sorun sürerse ${RAPOR_ADRESI} adresine yaz, bu klasördeki SORUN-RAPORU.txt dosyasını da ekle. GitHub hesabı gerekir, yazdığını herkes görür.`;

const MB = (b) => Math.round(b / 1e6);
/** Tek satırlık ilerleme çubuğu. Dosyaya yönlendirilmiş çıktıda yalnız son hâlini yazar. */
export function cubuk(toplam) {
  const bas = performance.now(); let ilk = null;
  return {
    yaz(inen) {
      if (!process.stdout.isTTY) return; ilk ??= inen; const oran = Math.min(1, inen / toplam), dolu = Math.round(oran * 30), hiz = (inen - ilk) / ((performance.now() - bas) / 1000), kalan = hiz > 0 ? (toplam - inen) / hiz : 0;
      const sure = performance.now() - bas < 3000 || !kalan ? '' : kalan > 90 ? `, yaklaşık ${Math.round(kalan / 60)} dakika kaldı` : `, yaklaşık ${Math.max(5, Math.ceil(kalan / 5) * 5)} saniye kaldı`;
      process.stdout.write(`\r  ${'#'.repeat(dolu)}${'-'.repeat(30 - dolu)}  ${MB(inen)} / ${MB(toplam)} MB${sure}\x1b[K`);
    },
    bitir() { console.log(process.stdout.isTTY ? '' : `  ${MB(toplam)} / ${MB(toplam)} MB`); },
  };
}
