/** "Sıradaki adım" kutusunun sözleri. Hangi adımda olunduğunu sunucu söyler; burada yalnız ekrana çevrilir. */
import { DOSYALAR, KOL_KAGIDI } from './kukla/kaynak.ts';

export const ADIMLAR = ['karakter', 'cizim', 'hikaye', 'ses', 'sahne', 'video'] as const; export type AdimAdi = (typeof ADIMLAR)[number];
export interface AdimDurumu {
  adim: AdimAdi; kimde: 'kisi' | 'yardimci'; /** adımın çizimleri; sayılacak çizim yoksa ikisi de 0 */ gelen: number; toplam: number;
  /** geldi, komut daha bakmadı */ bakiliyor?: boolean; /** seçilecek karakter çizimlerinin yan yana resmi ne zaman yazıldı (ms); resim yoksa gelmez */ secenek?: number; /** yeniden çizilecekler. cizim: dosyanın adı; ekranda okunur adı görünür */ bozuk: { cizim: string; neden: string }[]; /** yardımcıya yazılacak cümle; boşsa buradaki kullanılır */ yaz: string;
}
/** Ekrandaki hâli. dugme: kişinin tek düğmesi ve açtığı ekran. */
export interface AdimSozu { no: number; baslik: string; soz: string; sorunlu: boolean; yaz: string; dugme: { yazi: string; ekran: number } | null }

/** Çizimlerin kişiye söylenen adları. Kağıtların dosya adı src/kukla/kaynak.ts içindedir. */
const KAGIT: Record<string, string> = { referans: 'yandan duruşu', govde: 'gövdesi ve bacakları', kol: 'kolları', agiz: 'ağızları', ifade: 'yüz ifadeleri' }, BASKA: Record<string, string> = { kapali: 'yüzü', boy: 'tam boyu' };
const DOSYA = /[\p{L}\p{N}_/\\-]+\.(?:png|jpe?g|webp|json)/giu;
export function cizimAdi(dosya: string): string {
  const ad = dosya.split(/[\\/]/).at(-1)!.toLowerCase(), kagit = Object.entries({ ...DOSYALAR, kol: KOL_KAGIDI }).find(([, d]) => d === ad)?.[0]; if (kagit) return KAGIT[kagit] ?? 'bir çizimi';
  const yalin = ad.replace(/\.\w+$/, ''); return BASKA[yalin] ?? (/[._\d-]/.test(ad) ? 'bir çizimi' : dosya);
}
/** Cümledeki dosya adlarını okunur adlarıyla değiştirir. */
export const sade = (x: string) => x.replace(DOSYA, (d) => cizimAdi(d)).replace(/\s+/g, ' ').trim();
const buyuk = (x: string) => x.charAt(0).toLocaleUpperCase('tr') + x.slice(1), nokta = (x: string) => (/[.!?]$/.test(x) ? x : `${x}.`), OKU = 'AGENTS.md dosyasını oku.', KENDIN = 'Beklemek istemezsen videonu aşağıdan hemen yap.';

/** Yapay zekâ bağlıyken adım onun yaptığı işi söyler; kişiye yapıştıracak cümle gerekmez. */
const SURUYOR: Partial<Record<AdimAdi, [baslik: string, soz: string]>> = { karakter: ['Karakterin çiziliyor', ''], hikaye: ['Hikâyeni anlat', 'ChatGPT’ye yazman yeter.'], ses: ['Sesin düzenleniyor', ''], sahne: ['Sahnelerin çiziliyor', ''] };
/** ekran: açık ekran; kişi zaten oradaysa düğme yerine ne yapacağı yazar. "Karakterim" açıkken null. kalan: bir bölümü kaydeden kişinin kaydetmediği bölümler. bagli: yapay zekâ şu an çalışıyor. agizda: kişi ağzı gösterdiği ekranda. iceride: yapay zekâ programın kendi sohbetinde. */
export function adimSozu(a: AdimDurumu, ekran: number | null = null, kalan = 0, bagli = false, agizda = false, iceride = false): AdimSozu {
  const no = ADIMLAR.indexOf(a.adim) + 1, kisi = a.kimde === 'kisi', say = !a.toplam ? 'Çizimler geldikçe burada sayılır.' : `${a.gelen}/${a.toplam} çizim geldi${a.bakiliyor ? ', sonuncusuna bakılıyor' : ''}.`, y = (baslik: string, soz: string, yaz: string, dugme: AdimSozu['dugme'] = null): AdimSozu => ({ no, baslik, soz, sorunlu: false, yaz: kisi ? '' : a.yaz.trim() || yaz, dugme: kisi && dugme?.ekran !== ekran ? dugme : null });
  const [ilk, ...oteki] = a.bozuk; if (ilk) return { ...y(`${buyuk(cizimAdi(ilk.cizim))} yeniden çizilecek`, [nokta(buyuk(sade(ilk.neden))), oteki.length ? `${oteki.length} çizim daha bozuk.` : ''].filter(Boolean).join(' '), `${OKU} Karakterimin bozuk ${oteki.length ? 'çizimlerini' : 'çizimini'} yeniden çiz.`), sorunlu: true };
  const suren = bagli && !kisi && SURUYOR[a.adim]; if (suren) return a.adim === 'karakter' && a.secenek ? y('Üç çizimden birini seç', iceride ? 'Sohbette söyle.' : 'ChatGPT’de yaz.', a.yaz) : y(suren[0], (iceride && a.adim === 'hikaye' ? 'Sohbete yazman yeter.' : suren[1]) || (a.toplam ? say : ''), `${OKU} Kaldığın yerden devam et.`);
  switch (a.adim) {
    case 'karakter': return kisi ? /* resmi kondu, ağzı gösterilmedi */ { ...y('Karakterinin ağzını göster', agizda ? 'Resimde ağzına bir kez tıkla.' : '', ''), dugme: agizda ? null : { yazi: 'Ağzını göster', ekran: 0 } } : y('Karakterini anlat', ekran === 0 ? 'İstersen aşağıdan hazır birini seç.' : '', `${OKU} Karakterimi anlatacağım, bana çiz.`);
    case 'cizim': return y('Karakterin çiziliyor', say, `${OKU} Karakterimin kalan çizimlerini yap.`);
    case 'hikaye': return kisi ? y('Hikâyeni yaz', ekran === 2 ? 'Ne diyeceğini aşağıya yaz.' : '', '', { yazi: 'Hikâyemi yaz', ekran: 2 }) : y('Hikâyeni anlat', ekran === 2 ? 'İstersen aşağıda kendin kaydet.' : '', `${OKU} Hikâyemi anlatacağım, konuşma metnini yaz.`);
    case 'ses': return kisi ? y(kalan ? `Sesini kaydet: ${kalan} bölüm kaldı` : 'Şimdi sesini kaydet', kalan ? '' : ekran === 2 ? 'Kırmızı düğmeye bas ve konuş.' : 'Metnin hazır.', '', { yazi: 'Sesimi kaydet', ekran: 2 }) : y('Sesin hazır', ekran === 3 ? KENDIN : '', 'AGENTS.md dosyasını oku, sesim hazır.');
    case 'sahne': return y('Şimdi sahnelerin çizilecek', ekran === 3 ? KENDIN : say, `${OKU} Sahnelerimi çiz, sonra videomu yap.`);
    case 'video': return kisi ? y('Videon hazır', ekran === 3 ? 'İzle, beğendiysen indir.' : '', '', { yazi: 'Videomu izle', ekran: 3 }) : /* videoyu program yapar, yardımcı gerekmez */ { ...y('Videonu yap', '', ''), yaz: '', dugme: ekran === 3 ? null : { yazi: 'Videomu yap', ekran: 3 } };
  }
}
