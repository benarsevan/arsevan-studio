/** İlk kez gelen kişinin ekranı. İki yol yan yana durur: videoyu yapay zekâsı yapar veya kişi burada kendisi yapar. Yapay zekâ bağlanınca onun yaptığı iş görünür. */
import { type AdimDurumu, adimSozu } from '../adim.ts';
import { dugme, h } from '../dom.ts';
import type { Proje } from '../ortak.ts';
import type { Baglam, Panel } from './ortak.ts';
import burada from './resim/burada.webp?url';
import cizilmis from './resim/cizilmis.webp?url';
import { bagliMi, ilkMesaj, yaptirPenceresi } from './yaptir.ts';
import { type BaglantiHaberi, haberHatasi, yardimci } from '../yardimci.ts';
import { chatgptDugmesi, tarayiciUyarisi } from './baglantilar.ts';
import { duyuru } from './ortak.ts';
import { pencere } from './pencere.ts';

/** Kişi ikinci yolu seçtiyse tarayıcıda saklanır; program yeniden açılınca bir daha sorulmaz. konu: pencereye yazdığı, taslak açılmadan durur. */
const YERI = 'arsevan-kendim'; let kendim = false, /** kişi "Geri" ile iki yola döndü; taslağı olsa da ekran çıkar */ donuldu = false, konu = ''; try { kendim = localStorage.getItem(YERI) === '1'; } catch { /* saklama kapalı */ }
export const yolSec = (x: boolean): void => { kendim = x; donuldu = false; try { if (x) localStorage.setItem(YERI, '1'); else localStorage.removeItem(YERI); } catch { /* saklama kapalı */ } };
export const yolaDon = (): void => { yolSec(false); donuldu = true; istendi = false; };
/** Kişi ilk ekrandan çıktı; dönünce iki yol yeniden sorulmaz. */
export const yoldanCik = (): void => { donuldu = false; };
/** Kişi videosunu burada yapıyor ve yapay zekâ bağlı değil; ona yazılacak cümle gösterilmez. */
export const kendiYapiyor = (): boolean => kendim && !bagliMi();
/** yardimcida: açık videoyu yapay zekâ hazırlıyor. istendi: kişi birinci yolun penceresini açtı, ilk komut bekleniyor. */
let yardimcida = false, istendi = false, adim: AdimDurumu | null = null;
/** Açık videoyu yapay zekâ mı açtı, kişi mi? Kişinin kendi açtığı videoda onun işi gösterilmez. */
export const yardimciActi = (x: boolean): void => { yardimcida = x; if (x) yolSec(false); };
/** Yapay zekâ açık videoya bir şey koydu. */
export const yardimciKoydu = (): void => { yardimcida = true; };
export const yardimciylaMi = (): boolean => yardimcida && bagliMi();
const bosMu = (p: Proje) => !p.sahneler.some((s) => s.ses || s.anlati.trim()), karaktersiz = (p: Proje) => p.cizim.tur === 'hazir' && !p.adim;
/** Bir komut geldi. Döner: ekran değişti, yeniden çizilsin. */
export function yardimciGeldi(b: Baglam): boolean { const { proje: p } = b.d; if (yardimcida && !istendi) return false; if (!istendi && !(b.ilkGelis() && !kendim) && !(p.id && bosMu(p) && karaktersiz(p))) return false; yardimcida = true; istendi = donuldu = false; return !kendim; }
/** Sıradaki adım geldi. Döner: görünen iş değişti. */
export function adimiBil(b: Baglam, a: AdimDurumu | null): boolean { const eski = JSON.stringify(adim); adim = a; return JSON.stringify(a) !== eski && b.ekran === 0 && yardimciMi(b); }
/** Ekranda yapay zekânın yaptığı iş mi duruyor? Metin gelince kişi kayıt ekranına geçer. */
export const yardimciMi = (b: Baglam): boolean => yardimcida && bagliMi() && !kendim && !donuldu && bosMu(b.d.proje);
/** Ekranda iki yol mu duruyor? */
export const ikiYolMu = (b: Baglam): boolean => donuldu || (b.ilkGelis() && !kendim && !yardimciMi(b));
/** Birinci yol. ChatGPT bağlıysa sohbet açılır, değilse önce giriş penceresi gelir. Bilgisayardaki yapay zekâ uygulamasını kullanan kişinin yolu altta durur. */
export function yapayZekamYapsin(b: Baglam, karakteriVar: boolean): void {
  istendi = true; if (yardimci.chatgpt.bagli) { b.sohbet(); return; }
  const bilgi = duyuru(), uyari = tarayiciUyarisi(), uyar = (): void => { tarayiciUyarisi(uyari); }; let birak = (): void => undefined; pencere(YAPSIN, (kapat) => {
    const geldi = () => { if (yardimci.chatgpt.bagli) { kapat(); b.sohbet(); } }; const olay = (e: Event) => { const { id, hata } = (e as CustomEvent<BaglantiHaberi>).detail; if (id !== 'chatgpt') return; if (hata) bilgi.hata(haberHatasi(hata)); else geldi(); }; yardimci.addEventListener('baglanti', olay); yardimci.addEventListener('degisti', uyar); birak = () => { yardimci.removeEventListener('baglanti', olay); yardimci.removeEventListener('degisti', uyar); };
    yardimci.al().catch(() => undefined);   // kişi arada tarayıcı kurduysa uyarı kalkar
    return [h('div', { sinif: 'kat yapsinGovde' }, h('p', { sinif: 'buyuk' }, 'ChatGPT hesabınla gir, videonu burada konuşarak yapalım.'), h('p', {}, 'Karakterini ve sahnelerini yardımcın çizer, metnini yazar. Sesini sen kaydedersin. Kendi ChatGPT planın kullanılır.'), uyari, chatgptDugmesi(bilgi), bilgi.yer, dugme('Bilgisayarımdaki uygulamayla yapacağım', () => { kapat(); disarida(b, karakteriVar); }, 'sade'))];
  }, () => birak());
}
/** Klasörü ChatGPT'nin uygulamasında veya başka bir ajanla açma yolu. */
function disarida(b: Baglam, karakteriVar: boolean): void {
  yaptirPenceresi({ baslik: YAPSIN, mesaj: () => ilkMesaj(konu, karakteriVar), konu: { deger: konu, degisti: (v) => { konu = v; } }, olmazsa: { soz: 'O zaman videonu burada hazırla. Metnini istersen ChatGPT’nin sitesine yazdırırsın.', yazi: YAPACAGIM, git: () => sec(b) } });
}
function sec(b: Baglam): void { yolSec(true); yardimcida = istendi = false; if (konu.trim() && !b.d.proje.konu.trim()) b.d.proje.konu = konu.trim(); b.tazele(); }
export const YAPSIN = 'Yapay zekâm yapsın', YAPACAGIM = 'Kendim yapacağım';

export function ikiYolEkrani(b: Baglam, ornek: { izle: () => void; bilgi: HTMLElement }, neLazim: HTMLElement, karakteriVar: boolean): Panel {
  const yol = (sinif: string, resim: string, alt: string, ...c: HTMLElement[]) => h('section', { sinif: `yolKarti ${sinif}` }, h('img', { src: resim, alt }), h('div', { sinif: 'kat' }, ...c));
  return {
    baslik: 'Videonu kim hazırlasın?', sag: h('span'), govde: [ornek.bilgi, b.devam, h('div', { sinif: 'ikiYol' },
      yol('one', cizilmis, 'Karakter çizilmiş bir salonda, elinde bir kutuyla duruyor', dugme(YAPSIN, () => yapayZekamYapsin(b, karakteriVar), 'ana'), h('p', {}, 'Karakterini ve sahnelerini o çizer, videonu hazırlar. ChatGPT hesabınla burada konuşarak yaparsınız.'), dugme('Örnek videoyu izle', ornek.izle, 'sade')),
      yol('', burada, 'Hazır karakter düz bir stüdyoda konuşuyor', dugme(YAPACAGIM, () => sec(b), 'orta'), h('p', {}, 'Hazır bir karakter seçersin, sesini kaydedersin. Sahneler sade olur, yapay zekâ gerekmez.'))), h('div', { sinif: 'sira' }, neLazim)],
  };
}
/** Yapay zekâ çalışırken görünen ekran: çiziyor, çizimler seçilecek, karakter hazır. Kişi soruları ChatGPT'de cevaplar. */
export function yardimciEkrani(b: Baglam, karakteriVar: boolean): Panel {
  const { proje: p } = b.d, hazir = !karaktersiz(p), secenek = !hazir && adim?.adim === 'karakter' ? adim.secenek : undefined, s = adim && adimSozu(adim, 0, 0, true, false, yardimci.chatgpt.bagli), alt = h('div', { sinif: 'sira' }, dugme('Mesajı yeniden göster', () => yapayZekamYapsin(b, karakteriVar), 'sade'), dugme(YAPACAGIM, () => sec(b), 'sade'));
  const iceride = yardimci.chatgpt.bagli, sohbet = dugme('Sohbeti aç', () => b.sohbet(), 'orta');
  if (hazir) return { baslik: 'Karakterin hazır', sag: h('span'), govde: [h('p', {}, `${p.karakter.ad || 'Karakterin'} burada. Onu yürütebilir, konuşturabilirsin.`), dugme('Karakterimi oynat', b.karakterim, 'orta'), h('p', {}, iceride ? 'Şimdi sohbette hikâyeni anlat. Ne diyeceğini yardımcın yazacak.' : 'Şimdi ChatGPT’de hikâyeni anlat. Ne diyeceğini o yazacak.'), iceride && sohbet], geri: null };
  b.telefon(h('p', { sinif: 'hazirlik yerTutucu' }, 'Karakterin burada görünecek'));
  if (secenek) return { baslik: 'Üç çizimden birini seç', sag: h('span'), govde: [h('img', { sinif: 'secenekler', src: `/api/adim/secenek?an=${secenek}`, alt: 'Numaralı üç karakter çizimi' }), h('p', {}, iceride ? 'Beğendiğinin numarasını ve adını sohbete yaz.' : 'Beğendiğinin numarasını ve adını ChatGPT’ye yaz.'), iceride ? sohbet : alt], geri: null };
  return { baslik: s?.sorunlu ? s.baslik : 'Karakterin çiziliyor', sag: h('span'), govde: [h('p', { sinif: 'buyuk', role: 'status' }, s?.soz || 'Yapay zekân çalışıyor. Çizdikleri burada kendiliğinden görünecek.'), h('progress', { 'aria-label': 'Yapay zekân çalışıyor' }), h('p', {}, iceride ? 'Bir şey sorarsa sohbette cevapla. Bu sayfa açık kalsın.' : 'Bir şey sorarsa ChatGPT’de cevapla. Bu sayfa açık kalsın.'), iceride ? sohbet : alt], geri: null };
}
