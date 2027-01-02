/** Parçalı kuklanın ortak türleri. Karakter sağa bakar; açı 0 aşağı sarkan uzuvdur, artı açı uzvu baktığı yöne kaldırır. */
import type { Sekil } from '../cekim/tur.ts';

export const EYLEMLER = ['dur', 'yuru', 'anlat', 'goster', 'tut', 'elSalla', 'omuzSilk', 'dusun', 'kolBagla', 'egil', 'zipla'] as const;
export type Eylem = (typeof EYLEMLER)[number];
export const DUYGULAR = ['sakin', 'gulumse', 'kahkaha', 'saskin', 'kizgin', 'uzgun', 'utangac', 'bikkin'] as const;
export type Duygu = (typeof DUYGULAR)[number];
/** Zaman çizgisinin bir durağı. ms: başladığı an. Yazılmayan alan önceki duraktaki gibi kalır. x: yer, kuklaCiz'e verilen noktadan uzaklık, karakterin boyunun yüzdesi (100 bir boy sağdadır). yuru ile yazılırsa sonraki durağa kadar oraya yürünür, başka eylemle yazılırsa orada durur. elde: yakın el eşya tutar; tut ile kendiliğinden başlar, false yazılana kadar her eylemde elde kalır. tutus: elde eşya varken kolun duruşu; hiç yazılmazsa tut'ta gogus, öbür eylemlerde belde. yuk: kucakta büyük eşya var, adımlar kısalır; false yazılana kadar sürer. */
export interface RolDuragi { ms: number; eylem?: Eylem; duygu?: Duygu; x?: number; yon?: 1 | -1; elde?: boolean; tutus?: Tutus; yuk?: boolean }
export type Rol = readonly RolDuragi[];
/** Kişinin "Karakterim"de seçtiği oyunculuk, 0-100. 50 doğal hâlidir. */
export interface KuklaAyari { hiz: number; canlilik: number; elHareketi: number; basHareketi: number }
export const DOGAL: KuklaAyari = { hiz: 50, canlilik: 50, elHareketi: 50, basHareketi: 50 };
/** Konuşmanın kuklaya yansıyan kısmı. Ses yoksa null verilir. */
export interface KuklaSesi { /** andaki ağız */ sekil: (ms: number) => Sekil; /** andaki ses gücü, 0-1 */ guc: (ms: number) => number; /** vurgulu sözlerin anları */ vurgular: readonly number[]; /** konuşulan aralıklar */ parcalar: readonly (readonly [bas: number, son: number])[] }

/** Eşyayı tutmanın adları. belde: ön kol yatay, eşya belin önünde. gogus: eşya göğsün önünde. goster: eşya omuzla çene arasında, gövdenin ve yüzün dışında. uzat: kol karşıdakine uzanır. */
export const TUTUSLAR = ['belde', 'gogus', 'goster', 'uzat'] as const;
export type Tutus = (typeof TUTUSLAR)[number];

/** Eski gövde kağıdındaki beş kol. Yalnız kağıt okunurken kullanılır. */
export const ELLER = ['rahat', 'acik', 'avuc', 'isaret', 'yumruk'] as const;
export type El = (typeof ELLER)[number];
export type Yan = 'yakin' | 'uzak';
/** Yakın kolun elleri: gevşek, sunan, işaret eden, eşya kavrayan, avucu açık. */
export type YakinEl = 'rahat' | 'sun' | 'isaret' | 'kavra' | 'acik';
/** Uzak kolun elleri. sirt: kol gövdenin önünden geçerken elin sırtı. */
export type UzakEl = 'rahat' | 'sun' | 'acik' | 'sirt';
export type Nokta = readonly [x: number, y: number];
export type Resimlik = CanvasImageSource;
/** Düz sarkan uzuv çizimi. Eksen köşeleri: kök (omuz, kalça), orta (dirsek, diz), uç (bilek). Hepsi resmin pikselidir. */
export interface Uzuv { resim: Resimlik; en: number; boy: number; kok: Nokta; orta: Nokta; uc: Nokta }
/** ters: çizim öbür elindir, aynalanarak kullanılır. on: kavrayan elde bilekten parmakların kıvrıldığı yere uzaklık; eşyanın ön kenarı oraya gelir. tasir: avucu yukarı bakar, üstünde eşya durur; yalnız kol kağıdında vardır. */
export interface Kol extends Uzuv { ters?: boolean; on?: number; tasir?: boolean }
/** Bir kolun elleri. Çizimi olmayan elin yerine rahat kullanılır. */
export type Kollar<E extends string> = Partial<Record<E, Kol>> & { rahat: Kol };
/** Ayağın ölçüleri bileğe göre: topuk ve burun yatayda, taban aşağıda. uyluk: eksenden uyluğun arkasına ve önüne kalınlık; dip: yere otururken kalça ekleminin yerden yüksekliği. */
export interface Bacak extends Uzuv { topuk: number; burun: number; taban: number; uyluk?: readonly [arka: number, on: number, dip: number] }
/** boyun, omuz, kalça: gövde resminin pikseli. on: boynun önünde duran yaka ve kumaş; resmin üst sol köşesine oturur. */
export interface Govde { resim: Resimlik; on: Resimlik | null; en: number; boy: number; boyun: Nokta; omuzYakin: Nokta; omuzUzak: Nokta; kalcaYakin: Nokta; kalcaUzak: Nokta }
/** Başın üstüne konan küçük resim. */
export interface Yama { resim: Resimlik; x: number; y: number }
/** Bir yüz. Bütün yüzler aynı tuval düzenindedir. resim: başın bükülmeyen katmanı, boyunResmi: altındaki kıvrılan boyun, boyun: gövdeye oturduğu nokta, cene: boynun kıvrımının başladığı satır, ceneUcu: çenenin altı, onu: yüzün en önünün x'i ve öne çıkan yerin alt kenarı; ikisi de boyun noktasına göre. agizlar: konuşan hâlleri, goz: iki gözün kapalı hâli, kas: kaşın satırı ve gözün ortası; kaş kalkınca bu aralık esner. */
export interface Bas { resim: Resimlik; boyunResmi: Resimlik; en: number; boy: number; boyun: Nokta; cene: number; ceneUcu: Nokta; onu: Nokta; agizlar: Partial<Record<Sekil, Resimlik>>; goz: Yama | null; kas: { y: number; goz: number } | null }
/** olcek: baş resminin gövdeye göre büyütülmesi. boy: ayaktaki karakterin yerden tepesine yüksekliği. */
export interface Kukla { govde: Govde; kollar: Kollar<YakinEl>; /** bir ton koyu */ uzakKollar: Kollar<UzakEl>; yakinBacak: Bacak; uzakBacak: Bacak; baslar: Map<Duygu, Bas> & { get(k: 'sakin'): Bas }; basOlcek: number; boy: number }

/** E: o kolun elleri; öbür kolun eli derlenmez. */
export interface KolPozu<E extends string = YakinEl | UzakEl> { omuz: number; dirsek: number; bilek: number; el: E; /** el arkaya bakar */ ayna: boolean }
/** x: ayak bileğinin köke göre yeri, y: yere göre yeri (yukarı eksi). aci: artı ise topuk kalkıktır. */
export interface AyakPozu { x: number; y: number; aci: number }
/** Bir karenin bütün eklemleri. x: kökün dünyadaki yeri (kukla birimi). */
export interface Poz {
  x: number; yon: 1 | -1; kalcaX: number; kalcaY: number; /** öne eğilme, derece */ govde: number; /** başın gövdeye göre eğimi; artı aşağı bakar */ bas: number; /** başın boyuna uzayıp basılması */ basEsne: number; /** gövdenin boyuna uzayıp basılması */ esne: number; /** yerden yükseklik */ zipla: number; /** omuzların kalkması */ omuzKalk: number;
  yakinKol: KolPozu<YakinEl>; uzakKol: KolPozu<UzakEl>; /** uzak ön kol gövdenin önünden geçer */ uzakOnde: boolean; yakin: AyakPozu; uzak: AyakPozu; /** yere oturunca yakın bacağın gövdenin önüne geçmesi, 0-1 */ yerde?: number;
  duygu: Duygu; sekil: Sekil; /** konuşuyor; ifadeli yüz kendi ağzını bırakır */ konus: boolean; kirpik: boolean; /** kaşların kalkması, 0-1 */ kas: number; /** eşyayı tutan el; eşya hep yakın eldedir */ elde: 'yakin' | null; /** yakın elin boş hâlden eşya taşımaya geçişi, 0-1 */ tasima?: number;
}
