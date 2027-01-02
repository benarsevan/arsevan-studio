/** Sahneyi çizer: boş mekân, yan karakterler, anlatan kukla, eşyalar, gölge, buhar ve günün rengi. Aynı an hep aynı kareyi verir; kareler ayrı işçilerde çizilebilir. */
import { type ElYeri, golgeCiz, iskelet, kuklaCiz, type KuklaYeri } from '../kukla/ciz.ts';
import { kalcaYuksekligi, kuklaPozu } from '../kukla/poz.ts';
import { type BuyukEsya, kucakEsyasi, kucakla, type Kucak, kucakSiniri, kucakX, tasimaTuru } from '../kukla/kucak.ts';
import type { KolPozu, Kukla, KuklaAyari, KuklaSesi, Nokta, Poz, Yan } from '../kukla/tur.ts';
import { otur, oturakUygun, oturakX, oturmaTuru } from '../kukla/otur.ts';
import { erisim, kulagaTut, tut, type TutulanOlcu, yerdenAl } from '../kukla/tutus.ts';
import { kemik } from '../kukla/uzuv.ts';
import { yanKes, yanKirpar, type YanResmi, yanYuzu } from '../kukla/yanKisi.ts';
import { salin } from '../kukla/yay.ts';
import { BOY, EN } from '../ortak.ts';
import { ara, kis, yumusak } from '../sahne/zaman.ts';
import { YAZI, type Yazi } from '../kurgu/altyazi.ts';
import type { Oku, Sorun } from './ac.ts';
import { kagitKes } from './kagit.ts';
import { agziKapanir, BEN_BOY, type EsyaAni, type KameraDuragi, KUCAK, KUCAK_KALDIR, dinler, type Oyun, oyunKur, OTURMA, type SahnePlani, UZAN, kucakBoyu, yanOnay, yanSesi, yanSigdir, yanYurur, yolda, yuzKapatan } from './sahne-plan.ts';
import { BEN, type Gun, type SahneMalzemesi } from './sahne-tur.ts';

type C = CanvasRenderingContext2D;
type Resim = HTMLCanvasElement | ImageBitmap;
interface Bakis { x: number; y: number; z: number }
interface MekanResmi { resim: Resim; olcek: number; x: number; y: number; /** ayağın bastığı yükseklik */ zemin: number; bulanik: HTMLCanvasElement; on: HTMLCanvasElement | null }
export interface OyunHazir { kukla: Kukla; plan: SahnePlani; oyun: Oyun; malzeme: SahneMalzemesi; ayar: KuklaAyari; /** anlatanın söylediği sözler */ ses: KuklaSesi; /** kim söylerse söylesin andaki ses gücü */ guc: KuklaSesi['guc']; /** kim söylerse söylesin andaki ağız */ sekil: KuklaSesi['sekil']; esyalar: Map<string, { kapali: Resim; acik: Resim | null }>; yanlar: Map<string, { normal: Resim; saskin: Resim; yuzler?: YanResmi['yuzler'] }>; mekanlar: Map<string, MekanResmi>; /** mekân yazılmadıysa duran yer */ yedek: MekanResmi; sorunlar: Sorun[]; olcu: BenOlcusu; /** ayakta, elleri boş duran poz */ duran: Poz }
/** Ayakta duran karakterin yandan ölçüsü, kukla biriminde. on, arka: başın öne ve arkaya taştığı yer. govdeOn, govdeArka: omuzdan ayağa kadar. burunAlt: öne uzanan yüzün alt kenarı (yukarısı eksi). */
interface BenOlcusu { on: number; /** burnun ucunun yüksekliği */ onY: number; arka: number; govdeOn: number; govdeArka: number; burunAlt: number }

const KARE = 1000 / 24;
const tuval = (en: number, boy: number) => { const t = document.createElement('canvas'); t.width = Math.round(en); t.height = Math.round(boy); return t; };
/** Mekân resmi kareyi kaplar, taşan yanları görünmez. Yakın plan için bulanığı da hazırlanır. */
function mekanKur(resim: Resim, yer: number, on: HTMLCanvasElement | null): MekanResmi {
  const olcek = Math.max(EN / resim.width, BOY / resim.height), x = (EN - resim.width * olcek) / 2, y = (BOY - resim.height * olcek) / 2, bulanik = tuval(EN, BOY), c = bulanik.getContext('2d')!; c.filter = 'blur(5px)'; c.drawImage(resim, x - 8, y - 8, resim.width * olcek + 16, resim.height * olcek + 16);
  return { resim, olcek, x, y, zemin: kis(y + (yer / 100) * resim.height * olcek, 0.45 * BOY, 0.9 * BOY), bulanik, on };
}
const ayakta = (k: Kukla): Poz => kuklaPozu(k, [{ ms: 0, eylem: 'dur' }], null, 400);
/** Bu eşyaya nasıl oturulur? x: karakterin eşyanın ne kadar önünde durduğu, y: oturulan yükseklik (sahne pikseli). rahat: yer yazılmasa da seçilebilir; bardak ve telefon gibi alçak veya dar eşya seçilmez. */
export function oturakOlc(k: Kukla, e: BuyukEsya): { tur: 'oturak' | 'yer' | 'yuksek'; x: number; y: number; rahat: boolean } {
  /* üst sınırı biraz aşan eşyaya sınırdaki gibi oturulur */ const o = BEN_BOY / k.boy, enCok = oturakUygun(k).enCok * k.boy, y = e.boy <= 1.06 * enCok ? Math.min(e.boy, enCok) : e.boy, tur = oturmaTuru(k, y);
  return { tur, x: -oturakX(k, { y: tur === 'yer' ? 0 : y, en: e.en }) * o, y: tur === 'oturak' ? y * o : 0, rahat: tur === 'oturak' && y >= 0.14 * k.boy && e.en >= 0.5 * k.govde.en };
}
/** Oturur veya kalkar. dik: önünde biri var; öne eğilmeden, gövdesi dik iner. */
function oturt(k: Kukla, z: Poz, y: number, w: number, dik: boolean): Poz {
  const p = otur(k, z, { y, w }); if (!dik || w >= 1) return p; const son = otur(k, z, { y, w: 1 }), /* girdideki bir derecenin sonuçtaki karşılığı */ pay = (otur(k, { ...z, govde: z.govde + 10 }, { y, w }).govde - p.govde) / 10;
  return otur(k, { ...z, govde: z.govde - (p.govde - ara(z.govde, son.govde, w)) / Math.max(0.2, pay), bas: z.bas - (p.bas - ara(z.bas, son.bas, w)) }, { y, w });
}
/** Karakterin oranını çizimden okur: uzun burun, kısa boyun ve geniş gövde kadrajı ve eşyanın yerini değiştirir. */
function benOlc(k: Kukla): BenOlcusu {
  const o = 240 / k.boy, t = tuval(480, 260), c = t.getContext('2d', { willReadFrequently: true })!; kuklaCiz(c, k, ayakta(k), { x: 240, y: 250, olcek: o }); const d = c.getImageData(0, 0, 480, 260).data, satir: [number, number][] = [];
  for (let y = 0; y < 260; y++) { let a = Infinity, b = -Infinity; for (let x = 0; x < 480; x++) if (d[(y * 480 + x) * 4 + 3]! > 128) { a = Math.min(a, x); b = x; } satir.push([(a - 240) / o, (b - 240) / o]); }
  const omuz = Math.round(250 + Math.max(k.govde.omuzYakin[1] - k.govde.kalcaYakin[1] - kalcaYuksekligi(k), -0.75 * k.boy) * o), bas = satir.slice(0, omuz), govde = satir.slice(omuz, 250), on = Math.max(...bas.map((x) => x[1])), uc = bas.findLastIndex((x) => x[1] > on * 0.75);
  return { onY: (bas.findIndex((x) => x[1] === on) - 250) / o, on, arka: Math.min(...bas.map((x) => x[0])), govdeOn: Math.max(...govde.map((x) => x[1])), govdeArka: Math.min(...govde.map((x) => x[0])), burunAlt: (uc + 1 - 250) / o };
}
/** Mekân, eşya ve yan karakter resimlerini açar. Eşya ve kişinin eni planı değiştirir, bu yüzden önce onlar açılır. Açılamayan resim sorunlara yazılır; mekânın yerine yedek arka plan durur, eşya ve kişi görünmez. */
export async function oyunHazirla(g: { kukla: Kukla; plan: SahnePlani; malzeme: SahneMalzemesi; ayar: KuklaAyari; ses: KuklaSesi; /** öbür el de eşya tutabilir; yalnız yeni kol kağıdında */ ikiEl: boolean; oku: (ad: string) => Promise<Blob>; yedek: Resim; /** yedek resimde ayağın bastığı yer, yüzde */ yedekYer: number }): Promise<OyunHazir> {
  const { kukla, plan, ayar, ses } = g, m: SahneMalzemesi = { ...g.malzeme, esyalar: { ...g.malzeme.esyalar } }, sorunlar: Sorun[] = [], kagitlar = new Map<string, Promise<(HTMLCanvasElement | null)[]>>(); const oku: Oku = g.oku;
  const kagit = (ad: string) => { let k = kagitlar.get(ad); if (!k) kagitlar.set(ad, (k = oku(ad).then((b) => createImageBitmap(b)).then(kagitKes).catch(() => { sorunlar.push({ ad, neden: 'Dosya açılamadı.' }); return [null, null, null, null]; }))); return k; }, goz = async (ad: string, sira: number) => { const l = await kagit(ad), r = l[sira - 1]; if (!r && l.some(Boolean)) sorunlar.push({ ad, neden: `Kağıdın ${sira}. gözü boş.` }); return r ?? null; };
  /** kisiKagidi ile çizilmiş yan kişiler; elle çizilen kağıtta null */ const kisiler = new Map<string, Promise<(YanResmi | null)[] | null>>(), kisi = (ad: string) => { let k = kisiler.get(ad); if (!k) kisiler.set(ad, (k = oku(ad).then((b) => createImageBitmap(b)).then(yanKes).catch(() => null))); return k; };
  const esyalar: OyunHazir['esyalar'] = new Map(), yanlar: OyunHazir['yanlar'] = new Map(), mekanlar: OyunHazir['mekanlar'] = new Map(), bacak = Math.max(...[kukla.yakinBacak, kukla.uzakBacak].map((b) => kemik(b)[0] + kemik(b)[1]));
  await Promise.all([...new Set(plan.gruplar.flatMap((x) => x.olaylar).flatMap((x) => [x.esya, x.nereden]))].filter((ad) => ad in m.esyalar).map(async (ad) => { const e = m.esyalar[ad]!, kapali = await goz(e.kagit, e.sira), acik = e.acik ? await goz(e.kagit, e.acik) : null; if (kapali) esyalar.set(ad, { kapali, acik }); }).concat([...new Set(plan.gruplar.flatMap((x) => x.olaylar.map((o) => o.kim)))].filter((ad) => ad in m.yanlar).map(async (ad) => { const y = m.yanlar[ad]!, hazir = (await kisi(y.kagit))?.[y.sira - 1]; if (hazir) { yanlar.set(ad, hazir); return; } const normal = await goz(y.kagit, 2 * y.sira - 1), saskin = await goz(y.kagit, 2 * y.sira); if (normal) yanlar.set(ad, { normal, saskin: saskin ?? normal }); })));
  /* orta boy kutu elde açılacaksa veya içinden bir şey çıkacaksa öbür el boş kalsın diye tek kolla tutulur */ const ORTA = 26, eldeAcilir = (ad: string) => plan.gruplar.some((x) => x.olaylar.some((o) => o.nereden === ad || (o.esya === ad && ['degis', 'uzat'].includes(o.nasil))));
  const buyuk = (ad: string): BuyukEsya | null => { const r = esyalar.get(ad)?.kapali, boy = (m.esyalar[ad]!.boy / 100) * kukla.boy; return r ? { en: (r.width * boy) / r.height, boy } : null; };
  // Kahramanın aldığı geniş eşya, kucağında yüzünü kapatmayacağı boyda çizilir; boy bütün filmde aynıdır. Üstüne oturacağı eşya oturulacak boya da iner. Dolap ve araba gibi çok büyük olan küçülmez
  const oturulur = (ad: string) => plan.gruplar.some((x) => x.olaylar.some((o) => o.yap === 'otur' && o.kim === 'ben' && (o.yer === ad || o.yer === null)));
  for (const ad of esyalar.keys()) if (tasimaTuru(kukla, buyuk(ad)!) !== 'el' && plan.gruplar.some((x) => x.olaylar.some((o) => o.esya === ad && ['al', 'cikar'].includes(o.nasil)))) m.esyalar[ad] = { ...m.esyalar[ad]!, boy: kucakBoyu(m.esyalar[ad]!.boy, 100 * Math.min(kucakSiniri(kukla) / kukla.boy, oturulur(ad) ? oturakUygun(kukla).enCok : 1)) };
  const olcu = benOlc(kukla), bas = 10 - (Math.min(olcu.arka, olcu.govdeArka) * BEN_BOY) / kukla.boy, oyun = oyunKur(plan, m, { boy: kukla.boy, bacak, ikiEl: g.ikiEl, giris: [bas, EN - bas], tasima: (ad) => { const e = ad in m.esyalar ? buyuk(ad) : null, t = e ? tasimaTuru(kukla, e) : 'el'; return t === 'kucak' && m.esyalar[ad]!.boy <= ORTA && eldeAcilir(ad) ? 'el' : t; }, yanYari: (ad) => { const r = yanlar.get(ad)?.normal; return r ? yariEn(r, (m.yanlar[ad]!.boy / 100) * BEN_BOY) : 0; }, oturma: (ad) => oturakOlc(kukla, ad ? buyuk(ad)! : { en: 0, boy: 0 }), kucakX: (ad, y) => kucakX(kukla, buyuk(ad)!, (-y * kukla.boy) / BEN_BOY) * (BEN_BOY / kukla.boy), erisim: (y) => erisim(kukla, ayakta(kukla), (-y * kukla.boy) / BEN_BOY) * (BEN_BOY / kukla.boy) }, ayar);
  await Promise.all([
    ...[...new Set(plan.mekanlar.map((x) => x.ad))].map(async (ad) => { const y = m.mekanlar[ad]; if (!y) return; const r = await oku(y.resim).then((b) => createImageBitmap(b)).catch(() => { sorunlar.push({ ad: y.resim, neden: 'Dosya açılamadı.' }); return null; }); if (r) mekanlar.set(ad, mekanKur(r, y.yer, null)); }),
  ]);
  // Karede duran yan karakterin yarısı karenin dışında kalmaz
  for (const [ad, y] of oyun.yanlar) { const r = yanlar.get(ad); if (!r) continue; const [dar, genis] = yanEnleri(r, (m.yanlar[ad]!.boy / 100) * BEN_BOY); y.yollar = yanSigdir(y, dar + 8, Math.max(dar + 8, genis)); }
  const h: OyunHazir = { kukla, plan, oyun, malzeme: m, ayar, ses: dinler(ses, oyun.konusan), guc: ses.guc, sekil: ses.sekil, esyalar, yanlar, mekanlar, yedek: mekanKur(g.yedek, g.yedekYer, null), sorunlar, olcu, duran: ayakta(kukla) };
  oyun.aksayan = [...oyun.aksayan, ...yuzKapatan(plan, oyun, m, (ad) => (esyalar.has(ad) ? esyaYarisi(h, ad) : 0), (-h.olcu.burunAlt * BEN_BOY) / kukla.boy)].sort((a, b) => a.no - b.no); return h;
}

// ---- Anlatan karakterin pozu

const sonuncu = <T extends { ms: number }>(l: readonly T[], ms: number): T | undefined => { let y: T | undefined; for (const x of l) { if (x.ms > ms) break; y = x; } return y; };
/** Birinci eşyayı tutan el; sahne eli yalnız buradan okur. İkinci eşya öbür eldedir. */
const TUTAN: Yan = 'yakin', OBUR: Yan = 'uzak', eli = (iki: boolean): Yan => (iki ? OBUR : TUTAN);
type KolAdi = 'yakinKol' | 'uzakKol';
const kolAdi = (el: Yan): KolAdi => `${el}Kol`;
/** Elde duran eşyanın ölçüsü, üstünde duranla birlikte. */
function tutulan(h: OyunHazir, iki: boolean, ms: number): TutulanOlcu | undefined {
  const o = BEN_BOY / h.kukla.boy, e = eldekiler(h, ms).find((x) => x.iki === iki); if (!e) return undefined; const boy = boyu(h, e.ad); let en = 2 * esyaYarisi(h, e.ad), ustu = boy * (1 - tutma(boy, iki)); for (const ust of h.esyalar.keys()) if (tasiyan(h, ust, ms) === e.ad) { ustu += boyu(h, ust); en = Math.max(en, 2 * esyaYarisi(h, ust)); } return { en: en / o, ustu: ustu / o };
}
/** Eşyayı gösterir. Tepesi çeneye değecekse el göğüsten bele doğru iner. Tutuş duran karakterde seçilir, baş kıpırdadıkça kol yer değiştirmez. */
function gosterir(h: OyunHazir, z: Poz, w: number, iki: boolean, ms: number): Poz {
  const kol = kolAdi(eli(iki)), a = z[kol], esya = tutulan(h, iki, ms), nasil = { el: eli(iki), ...(esya && { esya }) }, goster = tut(h.kukla, h.duran, 'goster', nasil), indir = (t: number) => tut(h.kukla, goster, 'belde', { ...nasil, w: t }), { burunAlt, on } = h.olcu;
  const degiyor = (p: Poz) => { if (!esya) return false; const [x, y] = iskelet(h.kukla, p)[kol].el.yer; return x - esya.en / 2 < on + 0.02 * h.kukla.boy && y - esya.ustu < burunAlt + 0.035 * h.kukla.boy; }; let s = goster; if (degiyor(s)) { let p = 0, q = 1; for (let n = 0; n < 7; n++) { const t = (p + q) / 2; if (degiyor(indir(t))) p = t; else q = t; } s = indir(q); } const b = s[kol];
  return { ...z, bas: ara(z.bas, Math.min(z.bas, h.duran.bas + 4), 0.7 * w), govde: z.govde + (s.govde - h.duran.govde) * w, [kol]: { ...(w > 0.4 ? b : a), omuz: ara(a.omuz, b.omuz + 1.2 * salin(ms / 2600, 51), w), dirsek: ara(a.dirsek, b.dirsek + 1.5 * salin(ms / 2100, 52), w), bilek: ara(a.bilek, b.bilek + z.govde - s.govde, w) } };
}
/** Uzak kolu yanına indirir; eşya gösterilirken öbür el havada kalmaz. geri: kolun gövdenin arkasına çekildiği açı. */
function uzakDinlen(h: OyunHazir, z: Poz, w: number, geri = 0): Poz { const a = z.uzakKol, b = { ...h.duran.uzakKol, omuz: h.duran.uzakKol.omuz - geri }; return { ...z, uzakKol: { ...(w > 0.5 ? b : a), omuz: ara(a.omuz, b.omuz, w), dirsek: ara(a.dirsek, b.dirsek, w), bilek: ara(a.bilek, b.bilek, w) } }; }
/** Öne kalkan kolun dirseği düz durmaz, omuz kalktıkça az kırılır. Bağlı kolun dirseği geriye büküktür; o kol çözülürken de açı yavaş değişir. */
export function dirsegiKir<K extends { omuz: number; dirsek: number }>(a: K): K { const w = yumusak(28, 60, a.omuz); if (w <= 0) return a; const d = ara(a.dirsek, (a.dirsek + Math.hypot(a.dirsek, 26)) / 2, w); return { ...a, omuz: a.omuz - (d - a.dirsek) * 0.45, dirsek: d }; }
/** Öne kalkan boş kolun dirseği düz durmaz. El öndeki kişinin üstüne binecekse kol dirsekten toplanır. Eşya tutan kol kendi tutuşunda kalır. */
function kollariToparla(h: OyunHazir, z0: Poz, ms: number): Poz {
  const k = h.kukla, olcek = BEN_BOY / k.boy, x = z0.x * olcek, onler = yandakiler(h, ms).map(([ad, y]) => ((y - x) * z0.yon - yanYarisi(h, ad)) / olcek).filter((d) => d > -0.1 * k.boy), sinir = Math.max(0.17 * k.boy, Math.min(Infinity, ...onler) - 0.012 * k.boy); let z = z0;
  for (const kol of ['uzakKol', 'yakinKol'] as const) {
    if (eldekiler(h, ms).some((e) => kolAdi(eli(e.iki)) === kol)) continue;
    z = { ...z, [kol]: dirsegiKir<KolPozu>(z[kol]) };
    const a = z[kol], topla = (t: number): Poz => { const omuz = ara(a.omuz, 4, t), dirsek = ara(a.dirsek, 100, t); return { ...z, [kol]: { ...a, omuz, dirsek, bilek: ara(a.bilek, kis(a.omuz + a.dirsek + a.bilek - omuz - dirsek, -34, 34), yumusak(0, 0.2, t)) } }; };
    const tasan = (p: Poz) => { const { u, el } = iskelet(k, p)[kol]; return el.bilek[0] + Math.max(0, Math.sin((el.aci * Math.PI) / 180)) * (u.boy - u.uc[1]) - sinir; };
    if (tasan(z) > 0) { let p = 0, q = 1; for (let n = 0; n < 9; n++) { const t = (p + q) / 2; if (tasan(topla(t)) > 0) p = t; else q = t; } z = topla(q); /* toplanan el de sığmıyorsa uzak kol yanına iner */ const kalan = q === 1 ? tasan(z) : 0; if (kalan > 0 && kol === 'uzakKol') z = uzakDinlen(h, z, yumusak(0, 0.05 * k.boy, kalan)); }
  }
  return z;
}
/** Kucaktaki büyük eşya ve o andaki tutuş. */
interface Kucakta { ad: string; s: Kucak }
const pozlar = new WeakMap<OyunHazir, { ms: number; z: Poz; kucak: Kucakta | null; yerde: Kucakta | null }>();
const olcusu = (h: OyunHazir, ad: string): BuyukEsya => { const o = h.kukla.boy / BEN_BOY; return { en: 2 * esyaYarisi(h, ad) * o, boy: boyu(h, ad) * o }; };
function benPozu(h: OyunHazir, ms: number): Poz {
  const eski = pozlar.get(h); if (eski?.ms === ms) return eski.z; const { kukla: k, oyun: o } = h; let z = kuklaPozu(k, o.rol, h.ses, ms, h.ayar); if (agziKapanir(o.rol, o.konusan, ms)) z = { ...z, konus: true, sekil: 'kapali' }; const olcek = BEN_BOY / k.boy;
  for (const u of o.oturma) { const w = yumusak(u.bas, u.bas + OTURMA, ms) * (1 - yumusak(0, OTURMA, ms - u.son)); if (w > 0) z = oturt(k, z, u.y / olcek, w, u.dik); }
  const ikiDolu = o.ikinci.some((u) => ms >= u.bas - 300 && ms < u.son + 320), ver = (tutus: 'belde' | 'uzat', w: number, iki: boolean) => { const esya = tutulan(h, iki, ms); z = tut(k, z, tutus, { w, el: eli(iki), ...(esya && { esya }) }); };
  for (const u of o.ikinci) { const w = yumusak(u.bas - 300, u.bas - 20, ms) * (1 - yumusak(0, 320, ms - u.son)); if (w > 0) ver('belde', w, true); }
  for (const { bas, son } of o.kulakta) { const w = yumusak(bas, bas + 480, ms) * (1 - yumusak(0, 380, ms - son)); if (w > 0) z = kulagaTut(k, z, w, tutulan(h, false, ms)?.en); }
  for (const { bas, son, iki } of o.uzatma) { const w = yumusak(bas, bas + 360, ms) * (1 - yumusak(-120, 240, ms - son)); if (w > 0) ver('uzat', w, iki); }
  for (const { bas, son, iki } of o.sunum) { const w = yumusak(bas, bas + 420, ms) * (1 - yumusak(-120, 260, ms - son)); if (w > 0) z = gosterir(h, !iki && !ikiDolu ? uzakDinlen(h, z, w, 16) : z, w, iki, ms); }
  // Yere uzanırken gövde eğilir ve dizler bükülür; kol sınırında kalır
  for (const u of o.uzanma) { const w = yumusak(u.deger - UZAN, u.deger - 40, ms) * (1 - yumusak(u.deger + 60, u.deger + 560, ms)); if (w > 0) z = yerdenAl(k, z, [0, -u.y / olcek], w, eli(u.iki)); }
  z = kollariToparla(h, z, ms);
  for (const b of o.bakis) { const w = yumusak(b.bas - 80, b.bas + 260, ms) * (1 - yumusak(-200, 160, ms - b.son)); if (w > 0) z = { ...z, bas: z.bas + b.aci * w }; }
  // Büyük eşya iki kolla taşınır; kolları başka hiçbir duruş değiştirmez
  const u = o.kucak.find((x) => ms >= x.al && ms < x.birak + KUCAK && h.esyalar.has(x.esya)); let kucak: Kucakta | null = null, /** eller üstündeyken yerde duran eşya; yakın kol onun önünde kalır */ yerde: Kucakta | null = null;
  if (u) { const iner = ms >= u.birak, egil = yumusak(u.al, u.kalk, ms) * (1 - yumusak(u.birak + KUCAK_KALDIR, u.birak + KUCAK, ms)), kaldir = yumusak(u.kalk, u.kalk + KUCAK_KALDIR, ms) * (1 - yumusak(u.birak, u.birak + KUCAK_KALDIR, ms)), s = kucakla(k, z, olcusu(h, u.esya), { egil, kaldir, ...(kaldir < 1 && { yer: [(((iner ? u.x1 : u.x0) / olcek) - z.x) * z.yon, -(iner ? u.y1 : u.y0) / olcek] as Nokta }) }); z = s.z; if (ms >= u.kalk && ms < u.birak + KUCAK_KALDIR) kucak = { ad: u.esya, s }; else if (!(iner ? u.y1 : u.y0)) yerde = { ad: u.esya, s }; }
  pozlar.set(h, { ms, z, kucak, yerde }); return z;
}
const kucaktaki = (h: OyunHazir, ms: number): Kucakta | null => { benPozu(h, ms); return pozlar.get(h)!.kucak; };
/** Kucaktaki eşyanın tabanının ortası, sahnede. */
const kucakYeri = (h: OyunHazir, { s }: Kucakta, ms: number): Nokta => { const z = benPozu(h, ms), o = BEN_BOY / h.kukla.boy; return [(z.x + s.taban[0] * z.yon) * o, mekanAl(h, ms).zemin + (s.taban[1] - z.zipla) * o]; };
const mekanAl = (h: OyunHazir, ms: number): MekanResmi => h.mekanlar.get(sonuncu(h.plan.mekanlar, ms)?.ad ?? h.plan.mekanlar[0]?.ad ?? '') ?? h.yedek;
/** Elin dünyadaki yeri. */
function elYeri(h: OyunHazir, ms: number, iki: boolean): Nokta { const z = benPozu(h, ms), o = BEN_BOY / h.kukla.boy, [x, y] = iskelet(h.kukla, z)[kolAdi(eli(iki))].el.yer; return [z.x * o + x * o * z.yon, mekanAl(h, ms).zemin + (y - z.zipla) * o]; }

// ---- Eşya

/** Eşyanın o andaki hâli. onceki: son hareketten önceki yeri. */
function esyaAni(h: OyunHazir, ad: string, ms: number): { an: EsyaAni; onceki: EsyaAni | undefined } | null { const l = h.oyun.esyalar.get(ad) ?? []; const i = l.findLastIndex((x) => ms >= x.ms); return i < 0 ? null : { an: l[i]!, onceki: l[i - 1] }; }
const acikMi = (h: OyunHazir, ad: string, ms: number) => !!h.esyalar.get(ad)?.acik && (h.oyun.acilma.get(ad) ?? []).filter((t) => ms >= t).length % 2 === 1, boyu = (h: OyunHazir, ad: string) => (h.malzeme.esyalar[ad]!.boy / 100) * BEN_BOY;
/** Açılınca iki kare basılıp açılır. */
const ACILIS = [[1.07, 0.92], [0.95, 1.06], [1.02, 0.985]] as const;
/** Eşyayı alt ortasından çizer; (0, 0) tabanın ortasıdır. Açık hâl kapalıyla aynı ölçekte ve aynı tabandadır. */
function esyaResmi(c: C, h: OyunHazir, ad: string, ms: number, boy: number): void {
  const r = h.esyalar.get(ad)!, o = boy / r.kapali.height, acik = acikMi(h, ad, ms), g = acik ? r.acik! : r.kapali, t = (h.oyun.acilma.get(ad) ?? []).findLast((x) => ms >= x), [sx, sy] = (t !== undefined && ACILIS[Math.floor((ms - t) / KARE)]) || [1, 1]; c.save(); c.scale(o * sx, o * sy); c.drawImage(g, -g.width / 2, -g.height); c.restore();
  if (acik && h.malzeme.esyalar[ad]!.buhar) buharCiz(c, ms - t!, -g.height * o, g.width * o);
}
/** Üç ince buhar teli, yukarı çıktıkça kıvrılır ve solar. */
function buharCiz(c: C, gecen: number, y0: number, en: number): void {
  const gir = kis(gecen / 500); c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const x0 = (i - 1) * en * 0.24, boy = (62 + 14 * salin(gecen / 900, 70 + i)) * gir, N = 9; let px = x0, py = y0; for (let j = 1; j <= N; j++) { const u = j / N, x = x0 + Math.sin(u * 5 - gecen / 260 + i * 2.1) * (3 + 9 * u), y = y0 - boy * u; for (const [w, a] of [[11, 0.1], [6, 0.16], [2.6, 0.34]] as const) { c.globalAlpha = a * gir * (1 - u * u); c.lineWidth = w * (0.7 + 0.6 * u); c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); } px = x; py = y; } } c.restore();
}
/** Yerdeki eşyanın tabanı ve biçimi; hareketi sürerken yoldadır. null ise yerde değildir. */
function yerdeki(h: OyunHazir, ad: string, ms: number): { x: number; y: number; sx: number; sy: number; golge: number } | null {
  const s = esyaAni(h, ad, ms); if (!s) return null; const gider = s.an.nasil === 'git', { an } = s, kaynak = gider ? s.onceki : an; if (!kaynak || (gider && ms >= an.deger)) return null; const zemin = mekanAl(h, ms).zemin; let x: number, y = zemin + 6;
  if (kaynak.yer.tur === 'zemin') x = kaynak.yer.x; else if (kaynak.yer.tur === 'ust') { const alt = yerdeki(h, kaynak.yer.esya, ms); if (!alt) return null; x = alt.x; y = alt.y - boyu(h, kaynak.yer.esya) + 4; } else return null;
  const t = ms - an.ms, sure = Math.max(1, an.deger - an.ms), u = kis(t / sure); let sx = 1, sy = 1, golge = kaynak.yer.tur === 'zemin' ? 1 : 0;
  if (gider) x += (x > EN / 2 ? 1 : -1) * u * u * EN; else if (an.nasil === 'dus') { const son = ms - an.deger; if (u < 1) { y -= (1 - u * u) * (y + 60); sy = 1.05; sx = 0.97; golge *= u; } else if (son < 2.2 * KARE) { sy = 0.86; sx = 1.1; } else if (son < 300) { y -= 20 * Math.sin((Math.PI * (son - 2.2 * KARE)) / (300 - 2.2 * KARE)); } } else if (an.nasil === 'kay') { const e = 1 - (1 - u) ** 3, tas = Math.sin(kis((t - sure * 0.7) / 260) * Math.PI) * 14, y0 = x > EN / 2 ? 1.2 * EN : -0.2 * EN; x = y0 + (x - y0) * e + (x > EN / 2 ? -tas : tas); } else if (an.nasil === 'zipla') { const b = u < 0.6 ? ara(0.1, 1.12, yumusak(0, 0.6, u)) : ara(1.12, 1, yumusak(0.6, 1, u)); sx = sy = b; } else if (an.nasil === 'birak') { const son = ms - an.deger; if (son < 2 * KARE) { sy = 0.95; sx = 1.04; } }
  return { x, y, sx, sy, golge };
}
/** Eşya o anda elde mi, omuzda mı? Giden eşya hareketi bitene kadar eski yerindedir. */
function takili(h: OyunHazir, ad: string, ms: number): Extract<EsyaAni['yer'], { tur: 'el' | 'omuz' }> | null { const s = esyaAni(h, ad, ms); if (!s) return null; const y = s.an.nasil === 'git' ? (ms < s.an.deger ? s.onceki?.yer : undefined) : s.an.yer; return y?.tur === 'el' || y?.tur === 'omuz' ? y : null; }
/** Eşya eldeki bir eşyanın üstündeyse onun adı. */
function tasiyan(h: OyunHazir, ad: string, ms: number): string | null { const y = esyaAni(h, ad, ms)?.an.yer; return y?.tur === 'ust' && takili(h, y.esya, ms)?.tur === 'el' ? y.esya : null; }
/** Bakılan kişinin veya eşyanın ortası. */
function merkez(h: OyunHazir, ad: string, ms: number): Nokta | null {
  const z = mekanAl(h, ms).zemin; if (ad === BEN) return [benPozu(h, ms).x * (BEN_BOY / h.kukla.boy), z - 0.6 * BEN_BOY]; if (h.oyun.yanlar.has(ad)) { const l = h.oyun.yanlar.get(ad)!.yollar; return l.length ? [yolda(l, ms, l[0]!.x0), z - (0.6 * BEN_BOY * h.malzeme.yanlar[ad]!.boy) / 100] : null; }
  if (!h.esyalar.has(ad)) return null; const t = takili(h, ad, ms); if (t?.tur === 'el' && t.kucak) { const q = kucaktaki(h, ms); if (!q) return null; const [x, y] = kucakYeri(h, q, ms); return [x, y - boyu(h, ad) / 2]; } if (t?.tur === 'el') return elYeri(h, ms, t.iki); if (t) return [benPozu(h, ms).x * (BEN_BOY / h.kukla.boy), z - 0.45 * BEN_BOY]; const y = yerdeki(h, ad, ms); return y ? [y.x, y.y - boyu(h, ad) / 2] : null;
}

// ---- Kamera

const sinirla = (b: Bakis): Bakis => ({ z: b.z, x: kis(b.x, EN / 2 / b.z, EN - EN / 2 / b.z), y: kis(b.y, BOY / 2 / b.z, BOY - BOY / 2 / b.z) });
const hedefler = new WeakMap<KameraDuragi, Bakis>();
/** Eşyanın ve yan karakterin karedeki eninin yarısı. */
const yariEn = (r: Resim, boy: number) => (r.width * boy) / r.height / 2, esyaYarisi = (h: OyunHazir, ad: string) => yariEn(h.esyalar.get(ad)!.kapali, boyu(h, ad)), /** [duran, kollarını açan]; iki çizim aynı ölçekle çizilir */ yanEnleri = (r: { normal: Resim; saskin: Resim }, boy: number): [number, number] => { const n = yariEn(r.normal, boy); return [n, Math.max(n, (n * r.saskin.width) / r.normal.width)]; }, /** bas ile son arasında kollarını açıyorsa geniş çizimin yarısı; an verilmezse gövdesinin yarısı */ yanYarisi = (h: OyunHazir, ad: string, bas = -Infinity, son = bas + 1) => yanEnleri(h.yanlar.get(ad)!, (h.malzeme.yanlar[ad]!.boy / 100) * BEN_BOY)[h.oyun.yanlar.get(ad)!.saskin.some(([a, b]) => a < son && b > bas) ? 1 : 0];
/** O anda mekânda duran yan karakterler ve ortaları. */
const yandakiler = (h: OyunHazir, ms: number): [ad: string, x: number][] => [...h.yanlar.keys()].flatMap((ad): [string, number][] => { const l = h.oyun.yanlar.get(ad)!.yollar; if (!l.length || ms < l[0]!.bas) return []; const x = yolda(l, ms, l[0]!.x0); return x < -0.3 * EN || x > 1.3 * EN ? [] : [[ad, x]]; });
/** O anda elde olan eşyalar; kucaklanan büyük eşya bunlardan değildir. */
const eldekiler = (h: OyunHazir, ms: number): { ad: string; iki: boolean }[] => [...h.esyalar.keys()].flatMap((ad) => { const t = takili(h, ad, ms); return t?.tur === 'el' && !t.kucak ? [{ ad, iki: t.iki }] : []; });
/** Elin eşyayı tuttuğu yer, tabandan ölçülür ve eşyanın boyuna oranla: küçük eşya dibinden, uzun eşya belinden tutulur, öbür eldeki avucun üstünde durur. */
const tutma = (boy: number, iki = false) => iki ? 0 : 0.1 + 0.32 * kis((boy / BEN_BOY - 0.08) / 0.12);
/** Eldeki eşyaların en alt noktası; el boşsa eksi sonsuz. */
const eldekiAlt = (h: OyunHazir, ms: number, yalniz = '') => Math.max(-Infinity, ...[kucaktaki(h, ms)].flatMap((q) => (q ? [kucakYeri(h, q, ms)[1]] : [])), ...eldekiler(h, ms).filter((e) => !yalniz || e.ad === yalniz).map(({ ad, iki }) => elYeri(h, ms, iki)[1] + boyu(h, ad) * tutma(boyu(h, ad), iki)));
/** Yerden alınan ve yere konan eşya elle yer arasındaki son uzaklığı bu sürede geçer (ms). */
const GECER = 125;
/** Kenarda yarım kalan kişi ve eşya karenin dışına itilir; sığıyorsa içeri alınır, olmuyorsa kare onun önünde biter. x0, x1: karede kalması gereken yer. */
function kenarTemiz(h: OyunHazir, an: number, x0: number, x1: number, x: number, zoom: number, ek: readonly [number, number][] = []): [x: number, zoom: number] {
  let gx = sinirla({ x, y: 0, z: zoom }).x, gz = zoom; const engeller: [number, number][] = [...ek, ...yandakiler(h, an).map(([ad, m]): [number, number] => [m - yanYarisi(h, ad, an), m + yanYarisi(h, ad, an)])]; for (const ad of h.esyalar.keys()) { const y = yerdeki(h, ad, an); if (y) engeller.push([y.x - esyaYarisi(h, ad), y.x + esyaYarisi(h, ad)]); }
  for (const [p, q] of engeller) {
    const w = EN / 2 / gz, sag = p < gx + w && q > gx + w, sol = p < gx - w && q > gx - w; if (!sag && !sol) continue; const it = sag ? p - 6 - w : q + 6 + w, al = sag ? q + 6 - w : p - 6 + w;
    if (sag ? al - w <= x0 : al + w >= x1) { gx = al; continue; } if (sag ? x1 < p && it >= w && it - w <= x0 : x0 > q && it <= EN - w && it + w >= x1) { gx = it; continue; }
    const [a, b] = sag ? [Math.max(0, Math.min(x0, p - 6 - EN / 2.3)), p - 6] : [q + 6, Math.min(EN, Math.max(x1, q + 6 + EN / 2.3))]; gz = Math.max(gz, Math.min(2.3, EN / (b - a))); gx = sag ? b - EN / 2 / gz : a + EN / 2 / gz;
  }
  return [gx, gz];
}
/** Tam boyda ayağın bastığı yer (ekranda); altyazı bunun altına sığar. */
const AYAK_Y = 862, /** yakında eldeki eşya buranın üstünde kalır, altına yazı gelir */ YAZI_UST = 925, /** yakında yazının alt kenarı */ YAKIN_YAZI = 1085;
/** Durağın yeri: karede olması gereken herkesi ve her şeyi alır, yan karakteri kenarda yarım bırakmaz. */
function kadrajKur(h: OyunHazir, k0: KameraDuragi): Bakis {
  const k = { ...k0, bak: tasiyan(h, k0.bak, k0.son - 1) ?? k0.bak };
  const son = k.son - 1, z0 = mekanAl(h, k.ms).zemin, o = h.oyun, olcek = BEN_BOY / h.kukla.boy, kok = (ms: number) => benPozu(h, ms).x * olcek, oturur = (ms: number) => o.oturma.some((u) => ms >= u.bas && ms < u.son + OTURMA), /** gövdenin yeri; oturanınki ayağının gerisindedir */ ben = (ms: number) => { const p = benPozu(h, ms); return kok(ms) + (oturur(ms) ? p.yon * Math.min(0, p.kalcaX) * olcek : 0); }, adlar = [...h.esyalar.keys()], kutu = (l: number[], bosluk: number, enAz: number, enCok: number) => { const x0 = Math.max(0, Math.min(...l)), x1 = Math.min(EN, Math.max(...l)); return { x0, x1, x: (x0 + x1) / 2, z: kis(EN / (x1 - x0 + bosluk), enAz, enCok) }; };
  const on = Math.max(h.olcu.on, h.olcu.govdeOn) * olcek, arka = Math.min(h.olcu.arka, h.olcu.govdeArka) * olcek, elX = (ms: number) => { const q = kucaktaki(h, ms), x = q ? kucakYeri(h, q, ms)[0] : 0; return [...(q ? [x - esyaYarisi(h, q.ad) - 14, x + esyaYarisi(h, q.ad) + 14] : []), ...eldekiler(h, ms).map(({ ad, iki }) => elYeri(h, ms, iki)[0] + benPozu(h, ms).yon * (esyaYarisi(h, ad) + 14))]; };
  if (k.kadraj === 'genis') {
    const l = [k.ms, (k.ms + son) / 2, son].flatMap((ms) => { const yon = benPozu(h, ms).yon; return [ben(ms) + yon * (arka - 10), ben(ms) + yon * (on + 20), ...elX(ms)]; }); for (const [ad, x] of yandakiler(h, son)) { const yari = yanYarisi(h, ad, k.ms, son); l.push(x - yari, x + yari); } for (const ad of adlar) { const y = yerdeki(h, ad, son); if (y) l.push(y.x - esyaYarisi(h, ad), y.x + esyaYarisi(h, ad)); }
    const { x, z } = kutu(l, 60, 1, 1.3); return { x, y: z0 - (AYAK_Y - BOY / 2) / z, z };
  }
  const an = Math.min(son, Math.max(k.ms + 700, ...[...o.esyalar.values()].flat().filter((x) => x.ms >= k.ms - 400 && x.ms < k.son).map((x) => x.deger + 350), ...o.uzatma.filter((u) => u.bas >= k.ms - 400 && u.bas < k.son).map((u) => u.bas + 330), ...o.sunum.filter((u) => u.bas < k.son && u.bas >= k.ms - 400).map((u) => u.bas + 450))), z = benPozu(h, an), yon = z.yon, b = ben(an), el = eldekiler(h, an), tepe = BEN_BOY - z.kalcaY * olcek, ust = (zoom: number, bosluk: number) => z0 - tepe - bosluk + BOY / 2 / zoom;
  if (k.kadraj === 'yakin' && k.bak !== BEN && !el.some((e) => e.ad === k.bak)) { const m = merkez(h, k.bak, an); if (m) { const yan = h.yanlar.has(k.bak), zoom = yan ? 2.2 : kis((0.3 * BOY) / boyu(h, k.bak), 1.8, 2.8); return { x: m[0], y: m[1] - (yan ? 0.2 * BEN_BOY : 0) + 30, z: zoom }; } }
  const oteki = k.kadraj === 'orta' ? yandakiler(h, an).find(([ad]) => ad === k.bak) : undefined; if (oteki) { const [ad, x] = oteki, yari = yanYarisi(h, ad, an), kendi = [b + yon * arka, b + yon * on, ...elX(an)], boy = (h.malzeme.yanlar[ad]!.boy / 100) * BEN_BOY, [gx, zoom] = kenarTemiz(h, an, x - yari, x + yari, x, kis(EN / (2 * yari + 60), 1.2, k.siki ? 2.05 : 1.85), [[Math.min(...kendi), Math.max(...kendi)]]); return { x: gx, y: z0 - boy - 40 + BOY / 2 / zoom, z: zoom }; }
  const l = [b + yon * (k.kadraj === 'yakin' ? h.olcu.arka * olcek : arka), b + yon * on, ...elX(an)]; if (k.kadraj === 'yakin') {
    // Baş yana yatınca ve el kalkınca da karede kalır
    const bas = (p: Poz) => iskelet(h.kukla, p).boyun[0] + 0.2 * h.kukla.boy * Math.sin(((p.govde + p.bas) * Math.PI) / 180); for (const ms of [an, (an + son) / 2, son - 100]) { const s = (bas(benPozu(h, ms)) - bas(h.duran)) * olcek; l.push(kok(ms) + yon * (h.olcu.arka * olcek + s - 6), kok(ms) + yon * (h.olcu.on * olcek + s), ...elX(ms)); }
    const { x, x0, x1, z: sig } = kutu(l, el.length ? 26 : 70, el.length ? 1.45 : 1.8, el.length ? 2.5 : 2.6), [gx, zoom] = kenarTemiz(h, an, x0, x1, x, Math.max(1.45, Math.min(sig, YAZI_UST / Math.max(1, eldekiAlt(h, an, k.bak) - (z0 - tepe - 26))))); return { x: gx, y: ust(zoom, 26), z: zoom }; }
  // Eşya birine uzatılıyorsa o kişi de karededir
  // Konuşurken açılan eller de karede kalır
  for (const u of [0.3, 0.55, 0.8]) { const ms = k.ms + (son - k.ms) * u, i = iskelet(h.kukla, benPozu(h, ms)); for (const e of [i.yakinKol.el, i.uzakKol.el]) l.push(kok(ms) + yon * e.yer[0] * olcek + Math.sign(e.yer[0]) * yon * 0.05 * BEN_BOY); }
  if (oturur(an)) l.push(kok(an) + yon * 0.14 * BEN_BOY);   // oturanın ayağı
  const alan = o.uzatma.find((u) => u.kime && an >= u.bas && an < u.son)?.kime, yeri = yandakiler(h, an).find(([ad]) => ad === alan)?.[1]; if (yeri !== undefined) l.push(yeri + yon * yanYarisi(h, alan!, an));
  const { x1, x0, x, z: zoom } = kutu(l, 40, 1.2, k.siki ? 2.2 : 1.95); let gz = zoom, gx = sinirla({ x: x + (el.length ? 0 : yon * 36), y: 0, z: zoom }).x;
  // Eşyayı alan kişinin arkasındakiler karenin dışında kalabilir; ayak görünüyorsa altyazıya yer kalır
  if (yeri !== undefined) return { x, y: z0 - (AYAK_Y - BOY / 2) / Math.min(zoom, 1.3), z: Math.min(zoom, 1.3) };
  [gx, gz] = kenarTemiz(h, an, x0, x1, gx, gz); return { x: gx, y: ust(gz, 30), z: gz };
}
/** Altyazının orta yüksekliği. Ayak karedeyse yazı ayağın altına, elde eşya varsa eşyanın altına iner; yazı ekranda durdukça yeri değişmez. */
export function oyunYaziY(h: OyunHazir, a: Yazi): number {
  const yari = (a.satirlar.length > 1 ? YAZI.satir : YAZI.satir / 2) + 14, orta = 930; let y = orta;
  for (const k of h.oyun.kamera) { if (k.ms >= a.son - 150 || k.son <= a.bas) continue; const ms = Math.min(k.son - 1, Math.max(k.ms, a.bas) + GECIS), b = kadrajda(h, k, ms); if (k.kadraj === 'yakin') y = Math.max(y, YAKIN_YAZI - yari); for (const alt of [mekanAl(h, k.ms).zemin + 12, eldekiAlt(h, ms)]) { const s = BOY / 2 + (alt - b.y) * b.z; if (s + 2 * yari < 1100) y = Math.max(y, s + 8 + yari); } } return y;
}
/** Durağın kendi kadrajı; durak sürdükçe aynı hızla çok yavaş yaklaşır, uzun durakta da durmaz. */
function kadrajda(h: OyunHazir, k: KameraDuragi, ms: number): Bakis {
  let b = hedefler.get(k); if (!b) hedefler.set(k, (b = kadrajKur(h, k))); const u = kis((ms - k.ms) / 2500, 0, 1.8), z = b.z * (1 + (k.kadraj === 'genis' ? 0.045 : 0.05) * u); return sinirla({ x: b.x, y: k.kadraj === 'genis' ? b.y : b.y - BOY / 2 / b.z + BOY / 2 / z, z });
}
/** Kamera önceki durağın son yerinden sürer; kesmede doğrudan yeni yere geçer. */
function bakis(h: OyunHazir, ms: number): Bakis {
  const l = h.oyun.kamera, i = Math.max(0, l.findLastIndex((k) => ms >= k.ms - 0.5)), k = l[i]!, B = kadrajda(h, k, ms); if (!i || k.kes || ms >= k.ms + GECIS) return B;
  const A = bakis(h, k.ms - 1), w = yumusak(0, 1, (ms - k.ms) / GECIS), z = Math.exp(ara(Math.log(A.z), Math.log(B.z), w)); return sinirla({ x: ara(A.x, B.x, w), y: ara(A.y, B.y, w), z });
}
const GECIS = 650;

// ---- Kare

const elips = (c: C, x: number, y: number, en: number, koyu: number) => { c.save(); c.translate(x, y); c.scale(1, 0.1); c.fillStyle = `rgba(60,40,25,${koyu})`; c.beginPath(); c.arc(0, 0, en, 0, 2 * Math.PI); c.fill(); c.restore(); };
const GUN: Record<Gun, { gok: readonly string[]; isik: readonly [renk: string, guc: number] }> = { sabah: { gok: ['rgba(255,208,192,.36)', 'rgba(255,232,182,.42)', 'rgba(255,214,160,.12)'], isik: ['#ffe6c4', 0.45] }, ogle: { gok: [], isik: ['#fff', 0] }, aksam: { gok: ['rgba(92,70,150,.72)', 'rgba(226,104,96,.62)', 'rgba(244,150,84,.5)', 'rgba(150,72,60,.34)'], isik: ['#ffbd94', 0.55] } };
const BASIL: Record<number, readonly [number, number]> = { 0: [1.05, 0.94], 1: [0.96, 1.06], 2: [0.99, 1.02] };
function yanCiz(c: C, h: OyunHazir, ad: string, no: number, ms: number, zemin: number): void {
  const y = h.oyun.yanlar.get(ad)!, r = h.yanlar.get(ad), ilk = y.yollar[0]; if (!r || !ilk || ms < ilk.bas) return; const yol = y.yollar.find((q) => ms >= q.bas && ms < q.son), boy = (h.malzeme.yanlar[ad]!.boy / 100) * BEN_BOY, yon = sonuncu(y.bakis, ms)?.yon ?? 1, saskin = y.saskin.some(([a, b]) => ms >= a && ms < b), konusur = h.oyun.konusan.some((q) => q.ad === ad && ms >= q.bas && ms < q.son), g = r.yuzler ? yanYuzu(r as YanResmi, saskin, konusur, h.sekil(ms), yanKirpar(ms, no)) : saskin ? r.saskin : r.normal, sn = ms / 1000;
  let x = yolda(y.yollar, ms, ilk.x0), kalk = 0, aci = 1.5 * salin(sn * 0.45, 30 + no), sx = 1, sy = 1 + 0.01 * Math.sin((2 * Math.PI * sn) / (3.1 + 0.4 * no)); { const s = yanSesi(h.oyun, ad, h.guc, ms), onay = yol || konusur ? 0 : yanOnay(h.plan.vurgular, ms - 90 * no); sy += s.boy - 0.012 * onay; aci += yon * (s.egim + 2.4 * onay); } let basan = 0; if (yol) { const a = yanYurur(yol, ms); x += a.kay; kalk = (a.kalk * boy) / BEN_BOY; aci = a.aci; basan = a.ayak * 0.34 * yanYarisi(h, ad); sy *= 1 - a.cok; sx = 1 + 0.6 * a.cok; }
  for (const t of y.sicrama) { const u = (ms - t - 40 * no) / 360; if (u > 0 && u < 1) kalk += 44 * Math.sin(Math.PI * u); }
  for (const t of y.egilme) { const u = (ms - t - 40 * no) / 1250; if (u > 0 && u < 1) { const g = yumusak(0, 0.18, u) * (1 - yumusak(0.78, 1, u)); aci += yon * g * (8 + 3 * Math.sin((ms - t) / 95)); kalk += u > 0.3 ? g * 9 * Math.abs(Math.sin((ms - t) / 150)) : 0; } } const degisti = [...y.saskin.flat()].filter((t) => ms >= t).at(-1), b = degisti === undefined ? undefined : BASIL[Math.floor((ms - degisti) / KARE)]; if (b) { sx *= b[0]; sy *= b[1]; }
  elips(c, x, zemin - 12, boy * 0.17 * (1 - kalk / 120), 0.18); c.save(); c.translate(x + basan, zemin - 12 - kalk); c.rotate((aci * Math.PI) / 180); c.translate(-basan, 0); const o = boy / r.normal.height; c.scale(o * sx * yon, o * sy); c.drawImage(g, -g.width / 2, -g.height); c.restore();
}
export function oyunCiz(c: C, h: OyunHazir, ms: number): void {
  const m = mekanAl(h, ms), b = bakis(h, ms), k = h.kukla, z = benPozu(h, ms), olcek = BEN_BOY / k.boy, yer: KuklaYeri = { x: 0, y: m.zemin, olcek }, adlar = [...h.esyalar.keys()].filter((ad) => h.oyun.esyalar.has(ad)), /** karakterin önünde durduğu eşyalar; oturulan yer, yeniden oynayana kadar arkada kalır */ arkada = new Set(h.oyun.oturma.filter((u) => ms >= u.gel).flatMap((u) => u.arkada.filter((ad) => h.esyalar.has(ad) && !h.oyun.esyalar.get(ad)!.some((a) => a.ms > u.gel && a.ms <= ms)))); c.save(); c.translate(EN / 2, BOY / 2); c.scale(b.z, b.z); c.translate(-b.x, -b.y);
  const bulan = yumusak(1.85, 2.4, b.z); c.drawImage(m.resim, m.x, m.y, m.resim.width * m.olcek, m.resim.height * m.olcek); if (bulan > 0) { c.save(); c.globalAlpha *= bulan; c.drawImage(m.bulanik, 0, 0, EN, BOY); c.restore(); }
  gokCiz(c, h, ms); let no = 0; for (const ad of h.oyun.yanlar.keys()) yanCiz(c, h, ad, no++, ms, m.zemin); if (m.on) c.drawImage(m.on, 0, BOY - (m.on.height * EN) / m.on.width, EN, (m.on.height * EN) / m.on.width);
  const golgesi = (ad: string, y: { x: number; golge: number }) => { const r = h.esyalar.get(ad)!.kapali; if (y.golge) elips(c, y.x, m.zemin + 5, ((r.width * boyu(h, ad)) / r.height) * 0.62, 0.2 * y.golge); };
  const yerdekiCiz = (ad: string) => { let y = yerdeki(h, ad, ms); if (!y) return; const l = h.oyun.esyalar.get(ad)!, al = l.find((x) => x.ms > ms && x.ms <= ms + GECER), koy = esyaAni(h, ad, ms)!.an, w = al?.nasil === 'al' && al.yer.tur === 'el' && !al.yer.kucak ? 1 - (al.ms - ms) / GECER : koy.nasil === 'birak' && ms < koy.ms + GECER && !h.oyun.kucak.some((u) => u.esya === ad && Math.abs(u.birak + KUCAK_KALDIR - koy.ms) < 2) ? 1 - (ms - koy.ms) / GECER : 0; if (w > 0) { const [x0, y0] = elYeri(h, ms, al?.yer.tur === 'el' && al.yer.iki); y = { ...y, x: ara(y.x, x0, w), y: ara(y.y, y0 + boyu(h, ad) * tutma(boyu(h, ad), al?.yer.tur === 'el' && al.yer.iki), w) }; } const boy = boyu(h, ad); golgesi(ad, y); c.save(); c.translate(y.x, y.y); c.scale(y.sx, y.sy); esyaResmi(c, h, ad, ms, boy); c.restore(); };
  /** Eldeki eşyanın üstünde duranlar; tuval eşyanın tabanındadır. */ const ustundekiler = (y: C, el: string, boy: number) => { for (const ust of adlar) if (tasiyan(h, ust, ms) === el) { const r = h.esyalar.get(el)!, an = esyaAni(h, ust, ms)!.an, b = ara(0.55, 1, yumusak(an.ms, an.ms + 160, ms)); y.translate(0, 3 - ((acikMi(h, el, ms) ? r.acik! : r.kapali).height * boy) / r.kapali.height); y.scale(b, b); esyaResmi(y, h, ust, ms, boyu(h, ust)); } }, kucak = kucaktaki(h, ms), konan = pozlar.get(h)!.yerde, elde = konan && !arkada.has(konan.ad) ? yerdeki(h, konan.ad, ms) : null;
  for (const ad of arkada) yerdekiCiz(ad); golgeCiz(c, k, z, yer); if (elde) golgesi(konan!.ad, elde); const omuz = adlar.find((ad) => takili(h, ad, ms)?.tur === 'omuz');
  kuklaCiz(c, k, z, yer, [
    ...(omuz ? [{ el: 'yakin' as const, ciz: (y: C) => { const i = iskelet(k, z), { kok: [x0, y1], u } = i.yakinKol, y0 = y1 - u.kok[1] - 0.012 * k.boy, r = h.esyalar.get(omuz)!, boy = (i.kalca[1] - y0) * 1.16, o = boy / r.kapali.height, sal = z.x === benPozu(h, ms).x ? 1.1 * salin(ms / 1500, 90) : 0; y.save(); y.translate(x0 - 0.012 * k.boy, y0); y.rotate(((-z.govde * 0.5 + sal) * Math.PI) / 180); y.scale(o * z.yon, o); y.drawImage(r.kapali, -r.kapali.width / 2, 0); y.restore(); } }] : []),
    ...eldekiler(h, ms).map(({ ad: el, iki }) => { const boy = (h.malzeme.esyalar[el]!.boy / 100) * k.boy, cik = esyaAni(h, el, ms)!.an, buyu = cik.nasil === 'cikar' ? ara(0.55, 1, yumusak(cik.ms, cik.ms + 160, ms)) : 1; return { el: eli(iki), ...(!iki && { en: (2 * esyaYarisi(h, el)) / olcek }), ciz: (y: C, e: ElYeri) => { y.save(); y.translate(e.yer[0], e.yer[1]); y.rotate(((90 - e.aci) * 0.12 * Math.PI) / 180); y.scale(z.yon, 1); y.translate(0, boy * tutma(boy * olcek, iki)); y.scale(buyu / olcek, buyu / olcek); esyaResmi(y, h, el, ms, boy * olcek); ustundekiler(y, el, boy * olcek); y.restore(); } }; }),
    ...(kucak ? [kucakEsyasi(kucak.s, (y) => { y.save(); y.scale(1 / olcek, 1 / olcek); esyaResmi(y, h, kucak.ad, ms, boyu(h, kucak.ad)); ustundekiler(y, kucak.ad, boyu(h, kucak.ad)); y.restore(); })] : []),
    ...(elde ? [kucakEsyasi(konan!.s, (y) => { y.save(); y.translate(0, (elde.y - m.zemin) / olcek); y.scale(elde.sx / olcek, elde.sy / olcek); esyaResmi(y, h, konan!.ad, ms, boyu(h, konan!.ad)); y.restore(); })] : []),
  ]);
  for (const ad of adlar) if (!arkada.has(ad) && !(elde && konan!.ad === ad)) yerdekiCiz(ad);
  c.restore(); isikCiz(c, h, ms);
}
/** O andaki gün ve gücü. Kesmeyle gelen gün hemen başlar, öbürü bir saniyede yerleşir. */
function gunler(h: OyunHazir, ms: number): [Gun, number][] {
  const l = h.plan.gunler, i = l.findLastIndex((g) => ms >= g.ms); if (i < 0) return []; const w = (!i && !l[0]!.ms) || h.oyun.kamera.some((k) => k.kes && k.ms === l[i]!.ms) ? 1 : yumusak(0, 1100, ms - l[i]!.ms), son: [Gun, number][] = [[l[i]!.gun, w]]; if (i && w < 1) son.unshift([l[i - 1]!.gun, 1 - w]); return son;
}
/** Günün göğe ve yere vurduğu renk; karakterlerin arkasındadır. */
function gokCiz(c: C, h: OyunHazir, ms: number): void {
  c.save(); for (const [g, w] of gunler(h, ms)) { if (!GUN[g].gok.length) continue; const d = c.createLinearGradient(0, 0, 0, BOY); GUN[g].gok.forEach((renk, i, l) => d.addColorStop(i / (l.length - 1), renk)); c.globalAlpha = w; c.fillStyle = d; c.fillRect(0, 0, EN, BOY); } c.restore();
}
/** Günün ışığı; karedeki her şeyin üstündedir. */
function isikCiz(c: C, h: OyunHazir, ms: number): void {
  c.save(); c.globalCompositeOperation = 'multiply'; for (const [g, w] of gunler(h, ms)) { const [renk, guc] = GUN[g].isik; if (!guc) continue; c.globalAlpha = guc * w; c.fillStyle = renk; c.fillRect(0, 0, EN, BOY); } c.restore();
}
