/** "Yapay zekâma yaptır" penceresi: klasörü ChatGPT'nin uygulamasında açtırır, kopyalanacak mesajı verir. İlk komut gelince sayfa bağlandığını söyler. */
import { api } from '../api.ts';
import { alan, dugme, h, katli } from '../dom.ts';
import { SINIR } from '../ortak.ts';
import { yardimci } from '../yardimci.ts';
import { duyuru } from './ortak.ts';
import { pencere } from './pencere.ts';

/** Son komutun üstünden bu kadar geçtiyse (ms) yapay zekâ artık bağlı sayılmaz; yeniden açılan sayfa eski işi hatırlamaz. */
const TAZE = 30 * 60_000, /** bağlandığını yazan pencere bu kadar sonra kapanır (ms) */ KAPANIR = 2500;
let sonKomut = 0;
export const bagliMi = (): boolean => Date.now() - sonKomut < TAZE;
/** Yapay zekâ klasörde bir komut çalıştırdı. an: komutun anı. detail: daha önce bağlı değildi. */
export function ajanGeldi(an = Date.now()): void { if (Date.now() - an > TAZE) return; const ilk = !bagliMi(); sonKomut = an; dispatchEvent(new CustomEvent<boolean>('ajan', { detail: ilk })); }

/** İlk mesaj. Konu boşsa yapay zekâ sorar; kişi mesajın içinde yer doldurmaz. */
export const ilkMesaj = (konu: string, karakteriVar: boolean): string => `Bu klasördeki AGENTS.md dosyasını oku ve benimle bir video yap. Kod bilmiyorum, beni adım adım yönlendir.
${karakteriVar ? 'Önce karakterden başla: kayıtlı karakterlerimden birini mi, yeni bir karakter mi istediğimi sor.' : 'Karakterden başla. Karakterimi tarif etmediysem önce nasıl biri olacağını sor, sonra üç taslak çiz, birini ben seçeyim.'}
${konu.trim() ? `Videonun konusu: ${konu.trim()}` : 'Videonun konusunu bana sor.'}`;
/** Klasörü açan kısayolun tuşu; yalnız macOS'ta Cmd. */
const tus = (): string => (yardimci.sistem === 'darwin' ? 'Cmd' : 'Ctrl');
/** Klasör yanlış yerde açılırsa yapay zekâ başka işe başlamasın. */
const goremezse = (): string => `AGENTS.md dosyasını göremiyorsan başka bir şey yapma. Bana Codex’e geçip ${tus()}+O ile klasörü açmamı söyle.`;

/** Kopyalama düğmesi. Yazının kendisi altta katlı durur; tarayıcı izin vermezse açılır ve seçilir. */
export function kopyaKutusu(yazi: string, metin: () => string, goster: string): { yer: HTMLElement[]; tazele: () => void } {
  const bilgi = duyuru(), kutu = h('pre', { sinif: 'soz' }), kat = katli(goster, kutu), tazele = () => { kutu.replaceChildren(...metin().split(/(?<=\\)/).flatMap((x) => [x, h('wbr', {})])); bilgi.yaz(null); }; tazele();
  return { yer: [h('div', { sinif: 'kopyaYeri' }, dugme(yazi, () => { navigator.clipboard.writeText(metin()).then(() => bilgi.yaz('Kopyalandı.'), () => { kat.open = true; getSelection()?.selectAllChildren(kutu); bilgi.yaz('Tarayıcı izin vermedi. Yazı seçili, Ctrl+C’ye bas.'); }); }, 'orta'), bilgi.yer, kat)], tazele };
}

const cizgi = (d: string, sinif = '') => `<path d="${d}" class="${sinif}"/>`, yazi = (x: number, y: number, s: string) => `<text x="${x}" y="${y}">${s}</text>`;
/** Adımların küçük çizimleri. Uygulamanın ekran görüntüsü değildir; yalnız basılacak yeri gösterir. */
const CIZIM = {
  menu: `${cizgi('M4 5h152v90H4z', 'k')}${cizgi('M4 21h152')}${cizgi('M10 9h30v8H10z', 's')}${cizgi('M10 27h68v46H10z', 'a')}${cizgi('M17 36h36', 'g')}${cizgi('M12 43h64v16H12z', 's')}${yazi(19, 55.5, 'Codex')}${cizgi('M17 66h28', 'g')}${cizgi('M66 52l6 24 6-8 9 9 5-5-9-9 8-6z', 'k')}`,
  klasor: `${cizgi('M8 10h46v28H8z', 'k')}${yazi(16, 29, 'Ctrl')}${yazi(60, 29, '+')}${cizgi('M76 10h28v28H76z', 'k')}${yazi(85, 29, 'O')}${cizgi('M8 52h144v18H8z', 'a')}${cizgi('M15 61h84', 'g')}${cizgi('M104 78h48v16h-48z', 's')}${cizgi('M118 86h20')}`,
  mesaj: `${cizgi('M4 5h152v90H4z', 'k')}${cizgi('M14 17h70', 'g')}${cizgi('M14 27h52', 'g')}${cizgi('M12 42h136v44H12z', 'a')}${cizgi('M20 53h88')}${cizgi('M20 64h72')}${cizgi('M20 75h40')}${cizgi('M122 60h20v20h-20z', 's')}${cizgi('M132 75V65m-4.5 4.5L132 65l4.5 4.5')}`,
} as const;
function cizim(ad: keyof typeof CIZIM): HTMLElement { const y = h('div', { sinif: 'adimCizimi', 'aria-hidden': 'true' }); y.innerHTML = `<svg viewBox="0 0 160 100">${CIZIM[ad].replace('Ctrl', tus())}</svg>`; return y; }

export interface Yaptirilacak {
  baslik?: string; /** kopyalanacak mesaj; konu kutusu varsa yazdıkça değişir */ mesaj: () => string; /** konu kutusu */ konu?: { deger: string; degisti: (v: string) => void };
  /** klasörü açamayan kişinin yolu */ olmazsa?: { soz: string; yazi: string; git: () => void };
}
export function yaptirPenceresi({ baslik = 'Yapay zekâma yaptır', mesaj, konu, olmazsa }: Yaptirilacak): void {
  const m = kopyaKutusu('Mesajı kopyala', () => `${mesaj()}\n${goremezse()}`, 'Mesajı göster'), klasor = h('div', { sinif: 'kat' }), hal = h('p', { sinif: 'baglanti', role: 'status' }), govde = h('div', { sinif: 'kat yaptirGovde' }), /** pencere açılırken bağlıysa kişi yalnız mesajı kopyalar */ bastaBagli = bagliMi();
  const konuAlani = konu && alan('Videon ne anlatsın?', { deger: konu.deger, enCok: SINIR.konu, ornek: 'Evde anahtar aramak', degisti: (v) => { konu.degisti(v); m.tazele(); } });
  api.durum().then((y) => { const { yol } = y; if (yol) klasor.replaceChildren(...kopyaKutusu('Klasörün yolunu kopyala', () => yol, 'Yolu göster').yer); }, () => undefined /* yol gelmezse kişi klasörü kendisi seçer */);
  const mesajYeri = h('div', { sinif: 'kat' }), mesajim = h('div', { sinif: 'kat' }, konuAlani, h('p', {}, 'Mesajı kopyala, ChatGPT’ye yapıştır ve gönder.'), ...m.yer), adim = (ad: keyof typeof CIZIM, ...c: (Node | string | undefined)[]) => h('li', {}, h('div', { sinif: 'yaptirAdimi' }, h('div', { sinif: 'kat' }, ...c), cizim(ad)));
  const adimlar = h('ol', { sinif: 'adimlar duz' }, adim('menu', `ChatGPT’nin ${yardimci.sistem === 'win32' ? 'Windows ' : ''}uygulamasını aç. Sol üstteki menüden Codex’i seç.`), adim('klasor', `Klasörün yolunu kopyala. ChatGPT’de ${tus()}+O’ya bas, yolu yapıştır, klasörü seç.`, klasor), adim('mesaj', mesajYeri));
  let kapat: () => void = () => undefined; const ciz = () => {
    const bagli = bagliMi(); hal.textContent = bagli ? `Yapay zekân ${bastaBagli ? 'bağlı' : 'bağlandı'}, oradan devam et.${bastaBagli ? '' : ' Bu pencere birazdan kapanır.'}` : 'Yapay zekân bağlanınca burada yazacak. Bu sayfayı açık bırak.'; hal.classList.toggle('oldu', bagli);
    if (!(bagli && bastaBagli)) mesajYeri.append(mesajim); govde.replaceChildren(...(bagli ? [hal, ...(bastaBagli ? [mesajim] : []), katli('Adımları yeniden göster', adimlar)] : [adimlar, hal]), ...(olmazsa && !bagli ? [katli('Klasörü açamıyorum', h('p', {}, olmazsa.soz), dugme(olmazsa.yazi, () => { kapat(); olmazsa.git(); }, 'orta'))] : []));
  };
  // İlk ekrandan açılan pencere işini bitirince kapanır; arkasında yapılan iş görünür
  let kapanacak: number | undefined; const geldi = () => { if (kapanacak !== undefined || (bastaBagli && !konu)) return; ciz(); kapanacak = window.setTimeout(() => kapat(), KAPANIR); };
  addEventListener('ajan', geldi); pencere(baslik, (k) => { kapat = k; ciz(); return [govde]; }, () => { clearTimeout(kapanacak); removeEventListener('ajan', geldi); });
}
