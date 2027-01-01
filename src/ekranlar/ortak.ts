import { hataBildir, SISTEM } from '../api.ts';
import { dugme, h, katli } from '../dom.ts';
import type { Durum } from '../durum.ts';
import { ArsHata, hataSozu } from '../hatalar.ts';
import { cekimleKurulur } from '../kahramanlar.ts';
import type { Proje } from '../ortak.ts';
import type { Oynatici } from '../sahne/oynatici.ts';

/** Bütün ekranların ortak bağlamı. sahne: düzenlenen sahne. */
export interface Baglam {
  d: Durum; o: Oynatici; sahne: number; ekran: number; git: (ekran: number) => void; tazele: () => void;
  /** ekran değişince çalışır; mikrofon gibi açık işleri kapatır */ cikista: (is: () => void) => void;
  /** duvardaki KAYIT lambası */ lamba: (acik: boolean) => void; /** telefonun üstüne konan öğe: video veya dokunma alanı */ telefon: (x: HTMLElement | null) => void; /** kayıt sürerken kâğıtta duran sade ekran */ kayit: (p: Panel) => void; /** ilk ekranın üstünde yarım kalan işe dönüş veya açılmayan video */ devam: HTMLElement; /** boş bir taslakla baştan başlar */ yeni: () => void; /** açık videonun karakteriyle yeni bir video açar */ ayniKarakterle: () => void; /** başka taslağa geçer */ ac: (p: Proje, ekran?: number) => Promise<void>; /** "Karakterim" sayfasını açar */ karakterim: () => void; /** yardımcıyla sohbeti açar */ sohbet: () => void; /** kişinin daha hiç videosu yok ve yeni bir videonun başında */ ilkGelis: () => boolean;
}
/** Bir ekranın kâğıda yazılanları. ana: ekrandaki tek ana düğme; beklenirken olmaz. geri: verilmezse önceki ekrana döner, boşsa düğme çıkmaz. sag: başlığın karşısında adım yazısının yerine geçer. */
export interface Panel { baslik?: string; govde: (Node | string | null | false | undefined)[]; ana?: HTMLElement; yan?: (HTMLElement | false | null)[]; geri?: (() => void) | null; sag?: HTMLElement; /** içerik iki sütun: solda resim, sağda söz */ ikili?: boolean }
export const hataKutusu = (x: unknown): HTMLElement => { const e = x instanceof ArsHata ? x : new ArsHata('ARS-105'); if (!(x instanceof ArsHata)) console.error(x); if (e.kod !== 'ARS-102') hataBildir(x, e.kod); const [ne, cozum] = hataSozu(e.kod, SISTEM); return h('div', { sinif: 'uyari hata', role: 'alert', 'data-kod': e.kod }, h('strong', {}, ne), h('p', {}, cozum), katli('Ayrıntı', h('p', {}, `Yardım isterken bu kodu yaz: ${e.kod}`), e.ayrinti && h('p', {}, e.ayrinti))); };
/** İçeriği değişen yer: hata veya bilgi buraya yazılır, ekran okuyucu duyurur. */
export function duyuru(): { yer: HTMLElement; yaz: (x: Node | string | null) => void; hata: (x: unknown) => void } { const yer = h('div', { sinif: 'duyuru', 'aria-live': 'polite' }); return { yer, yaz: (x) => { yer.replaceChildren(...(x ? [typeof x === 'string' ? h('p', {}, x) : x] : [])); }, hata: (x) => { yer.replaceChildren(hataKutusu(x)); requestAnimationFrame(() => yer.scrollIntoView({ block: 'nearest' })); } }; }
/** Video çekim çekim mi kuruluyor? */
export const cekimliVideo = (p: Proje) => cekimleKurulur(p, p.sahneler);
export const saniye = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} saniye`;
/** Son silme veya değiştirme işi. Onay sormak yerine geri alınır; başka ekrana geçince düşer. */
let sonIs: { proje: unknown; yazi: string; dugme: string; geri: () => void; yerIster: boolean } | null = null;
/** yerIster: geri gelecek bölüm için listede boş yer gerekir. */
export const geriKoy = (b: Baglam, yazi: string, geri: () => void, ad = 'Geri al', yerIster = false) => { sonIs = { proje: b.d.proje, yazi, dugme: ad, geri, yerIster }; };
export const geriSil = (yalnizYerIsteyen = false) => { if (!yalnizYerIsteyen || sonIs?.yerIster) sonIs = null; };
export const geriSatiri = (b: Baglam): HTMLElement | null => { const x = sonIs; return x?.proje === b.d.proje ? h('div', { sinif: 'uyari bilgi', role: 'status' }, h('span', {}, x.yazi), dugme(x.dugme, () => { sonIs = null; x.geri(); b.tazele(); }, 'sade')) : null; };
