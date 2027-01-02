/**
 * Sahne dilinin türleri: oyuncu, mekân, eşya ve kamera. Kural: yazılmayan şey değişmez. Karakter bıraktığı yerde durur, eşya elindeyse elinde kalır,
 * kamera son kadrajından sürer. Sahne ancak karakterin parça kağıtları (kukla) varsa bu yoldan kurulur.
 */
import { DUYGULAR, type Duygu, EYLEMLER, type Eylem } from '../kukla/tur.ts';

/** genis: tam boy. orta: belden yukarı. yakin: el ve eşya. */
export const KADRAJLAR = ['genis', 'orta', 'yakin'] as const;
export type Kadraj = (typeof KADRAJLAR)[number];
export const GUNLER = ['sabah', 'ogle', 'aksam'] as const;
export type Gun = (typeof GUNLER)[number];
/**
 * Eşyanın yaptığı. Yere gelenler: dus (yukarıdan düşer), kay (kenardan girer), zipla (küçükten büyür). Ele gelenler: cikar (çantadan veya bedenin arkasından), al (durduğu yerden).
 * uzat: elindekini ileri uzatır. kulak: elindeki telefonu kulağına götürür; o eşyaya yeni bir iş yazılana kadar orada tutar. birak: elindekini yer'e koyar. degis: kapalı çizimden açık çizime geçer, açıksa geri döner. git: sahneden çıkar.
 */
export const ESYA_ISLERI = ['dus', 'kay', 'zipla', 'cikar', 'al', 'uzat', 'kulak', 'birak', 'degis', 'git'] as const;
export type EsyaIsi = (typeof ESYA_ISLERI)[number];
/** Kişinin yaptığı. Yan karakterler bunların dur, yuru, zipla olanlarını yapar, öbürlerinde küçük bir sıçrama yapar. otur: yer'e yazılan eşyanın üstüne oturur; yer boşsa yakındaki uygun boydaki eşyaya, o da yoksa yere oturur; yürüyene, zıplayana veya dur yazılana kadar oturur. */
export const YAPILANLAR = [...EYLEMLER, 'otur'] as const satisfies readonly (Eylem | 'otur')[];
export type Yapilan = (typeof YAPILANLAR)[number];
export { DUYGULAR, type Duygu };
/** Anlatan karakterin adı; yan karaktere ve eşyaya bu ad verilmez. */
export const BEN = 'ben';
/** bak alanına kişi ve eşya adından başka yazılabilenler. */
export const YONLER = ['ileri', 'geri', 'yukari', 'asagi'] as const;

/** resim: boş mekân, png adı. yer: ayağın bastığı yükseklik, resmin yüzdesi (50-90, varsayılan 66). on: isteğe bağlı, karakterle yan karakterlerin arasında duran kesim (yeşil zeminli png); boş olabilir. */
export interface Mekan { resim: string; yer: number; on: string }
/** kagit: yeşil zeminli 2x2 eşya kağıdı. sira: kağıttaki göz (1 sol üst, 2 sağ üst, 3 sol alt, 4 sağ alt). acik: aynı eşyanın açık hâlinin gözü, yoksa 0. boy: karakterin boyunun yüzdesi (3-120, varsayılan 20). buhar: açıkken üstünden buhar çıkar. */
export interface Esya { kagit: string; sira: number; acik: number; boy: number; buhar: boolean }
/** kagit: yeşil zeminli 2x2 kağıt: 1. kişi normal, 1. kişi şaşkın, 2. kişi normal, 2. kişi şaşkın; hepsi tam boy, sağa dönük. sira: kişi (1 veya 2). boy: anlatan karakterin boyunun yüzdesi (30-150, varsayılan 90). */
export interface Yan { kagit: string; sira: number; boy: number }

/** Bir sözde olan tek iş. kim ile yap veya duygu, ya da esya ile nasil yazılır. Boş alan o şeyi değiştirmez; yalnız duygu, yazıldığı çekim bitince sakine döner. */
export interface Olan {
  /** çekimin sözünün içinde geçen kelime; iş o anda olur. Boşsa çekimin başı */ an: string;
  /** 'ben' veya yan karakterin adı */ kim: string; yap: Yapilan | ''; duygu: Duygu | '';
  /** baktığı kişi, eşya veya yön (YONLER) */ bak: string;
  /** eşyanın adı */ esya: string; nasil: EsyaIsi | ''; /** cikar: içinden çıktığı eşyanın adı; boşsa karakterin arkasından çıkar */ nereden: string;
  /** Sayı: zeminde 0-100 (0 sol kenar, 100 sağ kenar; kişi kenar dışından gelir ve -30 ile 130 arası yazabilir). Yazı: kişinin adı (eşya onun elinde veya omzunda) ya da eşyanın adı (üstünde). null: yer değişmez */ yer: number | string | null;
}
/** Çekimin sahne alanları; kurgu.json'da soz ile aynı düzeyde yazılır. */
export interface CekimSahnesi {
  /** boşsa önceki mekân sürer */ mekan: string; /** boşsa program seçer */ kadraj: Kadraj | ''; /** kameranın baktığı kişi veya eşya; boşsa program seçer */ bak: string; /** boşsa önceki sürer, baştaki değer öğledir */ gun: Gun | '';
  /** Bu çekimin sözünü kendi ağzından söyleyen yan karakterin adı. Boşsa anlatan karakter söyler; onun aktardığı söz de ("nereden geldin dedi") boş bırakılır. */ soyleyen: string; olanlar: Olan[];
}
/** Projenin sahne malzemesi, adıyla. Adlar küçük harf, rakam ve tiredir. */
export interface SahneMalzemesi { mekanlar: Record<string, Mekan>; esyalar: Record<string, Esya>; yanlar: Record<string, Yan> }

export const bosMalzeme = (): SahneMalzemesi => ({ mekanlar: {}, esyalar: {}, yanlar: {} });
export const bosSahnesi = (): CekimSahnesi => ({ mekan: '', kadraj: '', bak: '', gun: '', soyleyen: '', olanlar: [] });
export const bosOlan = (): Olan => ({ an: '', kim: '', yap: '', duygu: '', bak: '', esya: '', nasil: '', nereden: '', yer: null });
/** En çok bu kadar yazılır; fazlası okunmaz. */
export const SAHNE_SINIRI = { mekan: 6, esya: 12, yan: 2, olan: 8 } as const;
