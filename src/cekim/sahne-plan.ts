/** Sahnenin zaman çizgisi: kişi nereye yürür, eşya ne zaman ele gelir, kamera neye bakar. Saf hesaptır; aynı söz ve ayar hep aynı planı verir. Yazılmayan şey değişmez. */
import { DOGAL, type KuklaAyari, type KuklaSesi, type RolDuragi } from '../kukla/tur.ts';
import { yurumeSuresi } from '../kukla/yuru.ts';
import { sade } from '../kurgu/altyazi.ts';
import { EN } from '../ortak.ts';
import { kis } from '../sahne/zaman.ts';
import { bitirir, kelimeAni, SONUK, sozEsle } from './plan.ts';
import { BEN, bosOlan, type EsyaIsi, type Gun, type Kadraj, type Olan, type SahneMalzemesi } from './sahne-tur.ts';
import type { CekimAyari, CekimPlani, Soz } from './tur.ts';

/** Anlatan karakterin karedeki boyu (tam boyda, 1280 birimlik karede). */
export const BEN_BOY = 590;
const KARE = 1000 / 24, KES = 140;
export interface Olay extends Olan { ms: number }
/** Bir sözün sahnesi. resim: o sözde bütün sahne resmi gösterilir, oyun arkada sürer. */
export interface Grup { bas: number; son: number; sozBas: number; sozSon: number; resim: boolean; kadraj: Kadraj | ''; bak: string; soyleyen: string; olaylar: Olay[]; /** sözün kelimeleri; kamera uzun sözde adı geçen kişiye gider */ sozler: readonly Soz[] }
export interface SahnePlani { gruplar: Grup[]; mekanlar: { ms: number; ad: string }[]; gunler: { ms: number; gun: Gun }[]; /** elin ve başın eşlik ettiği sözler */ vurgular: number[]; /** konuşulan aralıklar */ parcalar: [number, number][]; /** filmin son cümlesinin başladığı an; tek cümlelik filmde sonsuz */ sonCumle: number; /** sözde bulunamayan an kelimeleri */ bulunamayan: CekimPlani['bulunamayan'] }

export function sahnePlani(sozler: readonly Soz[], ayarlar: readonly CekimAyari[], sureMs: number): SahnePlani {
  const n = sozler.length, { araliklar } = sozEsle(sozler, ayarlar), l: { i: number; j: number; ayar: CekimAyari | null }[] = [], bulunamayan: SahnePlani['bulunamayan'] = [];
  const bosluk = (a: number, b: number) => { for (let i = a; i < b; i++) if (i === a || bitirir(sozler[i - 1]!.soz)) l.push({ i, j: i + 1, ayar: null }); else l.at(-1)!.j = i + 1; };
  let yer = 0; araliklar.forEach((a, k) => { if (!a) return; bosluk(yer, a[0]); l.push({ i: a[0], j: a[1], ayar: ayarlar[k]! }); yer = a[1]; }); bosluk(yer, n); if (!l.length) l.push({ i: 0, j: 0, ayar: ayarlar[0] ?? null });
  const bas = l.map(({ i }, k) => (k ? Math.round(Math.max(sozler[i]!.bas - KES, sozler[i - 1]!.bas + KARE)) : 0)), mekanlar: SahnePlani['mekanlar'] = [], gunler: SahnePlani['gunler'] = [];
  const gruplar = l.map(({ i, j, ayar }, k): Grup => {
    const b = bas[k]!, son = bas[k + 1] ?? sureMs; if (ayar?.mekan) mekanlar.push({ ms: b, ad: ayar.mekan }); if (ayar?.gun) gunler.push({ ms: b, gun: ayar.gun });
    const olaylar = (ayar?.olanlar ?? []).map((o): Olay => { const t = o.an ? kelimeAni(sozler, i, j, o.an) : b; if (t === null) bulunamayan.push({ soz: o.an, yakin: '' }); return { ...o, ms: t ?? b }; }).sort((x, y) => x.ms - y.ms);
    return { bas: b, son, sozBas: sozler[i]?.bas ?? b, sozSon: sozler[j - 1]?.son ?? b, resim: !!ayar?.resim, kadraj: ayar?.kadraj ?? '', bak: ayar?.bak ?? '', soyleyen: ayar?.soyleyen ?? '', olaylar, sozler: sozler.slice(i, j) };
  });
  const istenen = l.flatMap(({ i, j, ayar }) => { const t = ayar?.vurgu ? kelimeAni(sozler, i, j, ayar.vurgu) : null; return t === null ? [] : [t]; }), vurgular = [...istenen]; for (const s of sozler) { const y = sade(s.soz); if (y.length > 3 && !SONUK.test(y) && vurgular.every((v) => Math.abs(v - s.bas) >= 650)) vurgular.push(s.bas); }
  const parcalar: [number, number][] = []; for (const s of sozler) { const p = parcalar.at(-1); if (p && s.bas - p[1] < 220) p[1] = s.son; else parcalar.push([s.bas, s.son]); }
  const sonI = sozler.findLastIndex((_, i) => i > 0 && bitirir(sozler[i - 1]!.soz)); return { sonCumle: sonI > 0 ? sozler[sonI]!.bas - KES : Infinity, gruplar, mekanlar, gunler, vurgular: vurgular.sort((a, b) => a - b), parcalar, bulunamayan };
}

/** Eşyanın çıkardığı ses, eşyanın yere değdiği veya açıldığı anda. */
export const esyaSesleri = (p: SahnePlani): { ms: number; ad: 'pat' | 'tik' | 'yay' }[] => p.gruplar.filter((g) => !g.resim).flatMap((g) => g.olaylar.flatMap((e) => { const ad = !e.esya ? null : e.nasil === 'dus' ? 'pat' : e.nasil === 'degis' ? 'tik' : e.nasil === 'zipla' ? 'yay' : null; return ad ? [{ ms: Math.max(e.ms, e.nasil === 'dus' ? 350 : 0), ad } as const] : []; }));

/** iki: eşya öbür elde, birincide başka eşya var. */
export type EsyaYeri = { tur: 'el'; iki: boolean; /** iki kolla kucaklanmış */ kucak?: true } | { tur: 'omuz' } | { tur: 'zemin'; x: number } | { tur: 'ust'; esya: string } | { tur: 'yok' };
/** ms: hareketin başladığı an. deger: eşyanın yerine vardığı an. */
export interface EsyaAni { ms: number; deger: number; nasil: EsyaIsi | ''; yer: EsyaYeri }
/** Yazıldığı gibi olmayan iş. no: sözün sırası, baştan 0. gec: söylendiği andan kaç ms sonra oldu; null ise hiç olmadı. neden: olmadıysa engel (eldeki eşyanın veya araya giren işin adı), geç kaldıysa kendisinden önce biten iş. */
export interface Aksama { no: number; is: Olan; gec: number | null; neden: 'dolu' | 'ezildi' | 'sira' | 'yol' | /** taşınmayacak kadar büyük */ 'agir' | /** iki el gerektiği için eldeki önce yere kondu */ 'kondu' | /** arkadan çıkmayacak kadar büyük, yerden alındı */ 'yerden' | /** eşya birinin yüzünü kapatıyor */ 'yuz' | /** konuşan kişi sahnede değil */ 'gelmedi' | /** oturulmayacak kadar yüksek, yere oturuldu */ 'yuksek'; once: { no: number; is: Olan } | null; /** eldeki eşya veya yüzü kapanan kişi */ ad: string }
/** Büyük eşyanın iki kolla taşındığı süre. al: eğilmeye başlar, kalk: eşya yerden kalkar, birak: inmeye başlar. x, y: alındığı ve konduğu yer; y yerden yüksekliktir. */
export interface Kucaklama { esya: string; al: number; kalk: number; birak: number; x0: number; y0: number; x1: number; y1: number }
export interface Yol { bas: number; son: number; x0: number; x1: number }
/** Elin bir noktaya uzanması; deger anında oradadır. y: yerden yükseklik. */
export interface Uzanma { deger: number; x: number; y: number; iki: boolean }
/** Oturulan süre. gel: oturmaya giderken yürümeye başladığı an. y: oturulan yerin yüksekliği, yere oturursa 0. esya: üstüne oturulan eşya, yoksa boş. arkada: karakterin önünde duracağı eşyalar; oturduğu eşya ve yere otururken bacaklarını örtecek olanlar. dik: önündeki kişiye değmesin diye eğilmeden oturur. */
export interface Oturma { gel: number; bas: number; son: number; y: number; esya: string; arkada: string[]; dik: boolean }
export interface YanOyunu { yollar: Yol[]; saskin: [number, number][]; sicrama: number[]; /** konuşur gibi öne eğildiği anlar */ egilme: number[]; bakis: { ms: number; yon: 1 | -1 }[] }
export interface KameraDuragi { ms: number; son: number; kadraj: Kadraj; /** aynı kadrajda art arda gelen sözde biraz daha yakın */ siki: boolean; bak: string; kes: boolean }
export interface Konusan { bas: number; son: number; ad: string }
export interface Oyun { rol: RolDuragi[]; benYol: Yol[]; esyalar: Map<string, EsyaAni[]>; /** eşyanın açılıp kapandığı anlar */ acilma: Map<string, number[]>; uzanma: Uzanma[]; oturma: Oturma[]; /** eşyanın ileri uzatıldığı süre; kime: uzatılan yan karakter veya boş */ uzatma: { bas: number; son: number; kime: string; iki: boolean }[]; /** birinci eldeki eşyanın kulakta tutulduğu süre */ kulakta: { bas: number; son: number }[]; /** öbür elin tuttuğu eşya; ustten: birinci eldeki eşyanın üstünden alınır */ ikinci: { bas: number; son: number; ustten: boolean }[]; /** eldeki eşyanın yüzün yanına kaldırıldığı aralıklar */ sunum: { bas: number; son: number; iki: boolean }[]; bakis: { bas: number; son: number; aci: number }[]; yanlar: Map<string, YanOyunu>; kamera: KameraDuragi[]; kucak: Kucaklama[]; /** sözü yan karakterin söylediği aralıklar */ konusan: Konusan[]; aksayan: Aksama[] }

/** Kuklanın eşyayı bedeninin arkasından alması bu kadar sürer (ms). */
const ALMA = 340;
/** Eğilip uzanmak bu kadar sürer; hareket kendi sözünde başlar (ms). */
export const UZAN = 480;
/** Tam boy yalnız giriş, yürüyüş ve büyük harekette kalır; bundan kısa kalan aralık öncekine katılır (ms). */
const GIRIS = 1300, EN_AZ = 1200, /** iki tam boyun arasında bundan kısa yakınlaşma yapılmaz */ SIKISIK = 1300;
/** Oturmak ve kalkmak bu kadar sürer (ms). */
export const OTURMA = 560;
/** Kelimesinden bu kadar sonra olan iş geç kalmış sayılır (ms). */
const GEC = 700;
/** Büyük eşyaya eğilmek ve onu kaldırmak bu kadar sürer; yere konurken aynısı tersten olur (ms). */
export const KUCAK_EGIL = 450, KUCAK_KALDIR = 550, KUCAK = KUCAK_EGIL + KUCAK_KALDIR;
/** Kişi veya eşya bu mekânda değil. */
const DISARI = -9999;
/** Ölçü verilmezse el, yerdeki eşyayı alırken karakter ondan bu kadar geride durur. */
const ERISIM = 0.13 * BEN_BOY, /** oturulacak eşya bundan yakınsa yürünmez, kalça ona kayar; kendi koyduğu eşya hep yakındır */ KAYMA = 0.17 * BEN_BOY, X = (yer: number) => (yer / 100) * EN;
/** Bu eylemler yazıldığı söz boyunca sürer; öbürleri bir kez yapılır, sonra karakter anlatmaya döner. */
const SUREN = new Set(['dur', 'dusun', 'kolBagla', 'tut', 'anlat']);
const BOS_IS = bosOlan();
export const yolda = (l: readonly Yol[], ms: number, once: number): number => { let x = once; for (const y of l) { if (ms < y.bas) break; x = ms >= y.son ? y.x1 : y.x0 + ((y.x1 - y.x0) * (ms - y.bas)) / (y.son - y.bas); } return x; };

/** olcu: kuklanın boyu ve bacağı, kukla biriminde. ikiEl: öbür el de eşya tutabilir; false ise eldekinden çıkan eşya onun üstünde durur. */
export function oyunKur(p: SahnePlani, m: SahneMalzemesi, olcu: { boy: number; bacak: number; ikiEl?: boolean; /** yerden y yüksekliğindeki eşyayı alırken karakterin duracağı uzaklık (tuval birimi) */ erisim?: (y: number) => number; /** eşya nasıl taşınır; verilmezse her eşya tek eldedir */ tasima?: (ad: string) => 'el' | 'kucak' | 'agir'; /** kucaklarken karakterle eşyanın ortası arasındaki uzaklık; y: eşyanın durduğu yükseklik (tuval birimi) */ kucakX?: (ad: string, y: number) => number; /** yan karakterin karedeki eninin yarısı */ yanYari?: (ad: string) => number; /** karakterin bütünüyle karede durduğu en sol ve en sağ yer; dışarıdan gelen karakter filmin ilk karesinde buradadır */ giris?: readonly [number, number]; /** eşyanın üstüne nasıl oturulur; x: karakterin eşyanın ortasının ne kadar önünde duracağı, y: oturulan yükseklik (tuval birimi), rahat: yer yazılmasa da seçilebilir. Ad boşsa yere oturmanın ölçüsüdür, x kalçanın geriye gittiği yoldur */ oturma?: (ad: string) => { tur: 'oturak' | 'yer' | 'yuksek'; x: number; y: number; rahat: boolean } }, ayar: KuklaAyari = DOGAL): Oyun {
  const o: Oyun = { rol: [], benYol: [], esyalar: new Map(), acilma: new Map(), uzanma: [], oturma: [], uzatma: [], kulakta: [], ikinci: [], sunum: [], bakis: [], yanlar: new Map(), kamera: [], kucak: [], konusan: [], aksayan: [] }, hepsi = p.gruplar.flatMap((g) => g.olaylar), yuruyen = (g: Grup | undefined) => !!g?.olaylar.some((e) => e.kim === BEN && (e.yap === 'yuru' || typeof e.yer === 'number'));
  const yanVar = hepsi.some((e) => e.kim in m.yanlar), konum = new Map<string, EsyaYeri>(); let elde = '', ikinci = '', /** en son yere bıraktığı eşya */ konan = '', /** iki kolla taşınan eşya; elde ile aynıdır */ kucak = '', mesgul = 0, /** karakteri en son oyalayan iş */ oyalayan: { no: number; is: Olan } | null = null; const eylemler: { no: number; e: Olay; bas: number; elde: string; ikinci: string }[] = []; let genisler: [bas: number, son: number, kadraj?: Kadraj][] = [], uzatan: [number, number, Kadraj][] = [], sade4 = 0;
  const ilkIs = p.gruplar[0]?.olaylar.find((e) => e.kim === BEN && (e.yap === 'yuru' || typeof e.yer === 'number')), /** ilk yer karenin dışındaysa karakter oradan başlar, oraya yürümez */ disarida = !!ilkIs && !ilkIs.an && !ilkIs.yap && typeof ilkIs.yer === 'number' && (ilkIs.yer <= 0 || ilkIs.yer >= 100);
  /** Başka mekânda kalan eşya ve kişiler; oraya dönülünce yerlerindedir. */
  const kalan = new Map<string, { esyalar: [string, EsyaYeri][]; yanlar: [string, number][] }>(); let mekan = p.mekanlar[0]?.ad ?? '', benX = disarida ? X(kis(ilkIs.yer as number, -30, 130)) : yuruyen(p.gruplar[0]) ? -0.2 * EN : X(yanVar ? 34 : 46), yon: 1 | -1 = 1; const disi = benX <= 0 || benX >= EN; if (olcu.giris) benX = kis(benX, ...olcu.giris); const ilkX = benX;
  /** Yeni durak kendinden sonrakileri siler: son söylenen geçerlidir. */
  const durak = (r: RolDuragi) => { while (o.rol.length && o.rol.at(-1)!.ms > r.ms) o.rol.pop(); const s = o.rol.at(-1); if (s?.ms === r.ms) Object.assign(s, r); else o.rol.push({ ...r }); };
  const esya = (ad: string, a: EsyaAni) => { const l = o.esyalar.get(ad) ?? []; if (!l.length) o.esyalar.set(ad, l); l.push(a); konum.set(ad, a.yer); }, boyu = (ad: string) => ((m.esyalar[ad]?.boy ?? 20) / 100) * BEN_BOY;
  const erisim = (y: number) => olcu.erisim?.(y) ?? ERISIM, kayma = (ad: string) => Math.max(KAYMA, erisim(boyu(ad) * 0.5) + 26), tekEl = olcu.ikiEl === false, /** eldeki eşyanın üstünde duruyor */ ustunde = (ad: string) => { const y = konum.get(ad); return !!elde && y?.tur === 'ust' && y.esya === elde; };
  const yuksekligi = (y: EsyaYeri): number => (y.tur === 'ust' ? boyu(y.esya) + yuksekligi(konum.get(y.esya) ?? { tur: 'yok' }) : 0), esyaX = (ad: string): number | null => { const y = konum.get(ad); return !y || y.tur === 'yok' ? null : y.tur === 'zemin' ? y.x : y.tur === 'ust' ? esyaX(y.esya) : benX; };
  const nerede = (ad: string): number | null => (ad === BEN ? benX : ad in m.yanlar ? yanX(ad) : esyaX(ad)), yanX = (ad: string): number | null => { const x = o.yanlar.get(ad)?.yollar.at(-1)?.x1 ?? null; return x === DISARI ? null : x; };
  /** Oturuyorsa kalkar; kalktığı anı verir. */
  const kalk = (t: number): number => { const s = o.oturma.at(-1); if (!s || s.son <= t) return t; s.son = Math.max(s.bas + OTURMA, t); genisler.push([s.son - 100, s.son + OTURMA]); return s.son + OTURMA; };
  const uzakligi = (ad: string, y = 0) => olcu.kucakX?.(ad, y) ?? 0.3 * BEN_BOY;
  /** Kucağında büyük eşyayla birinin yanına gelen karakter, eşya onun yüzünü kapatmadan durur. Yanından geçip giden durmaz. */
  const kucakHedefi = (hedef: number): number => { const y = hedef > benX ? 1 : -1, onde = 2 * uzakligi(kucak) - 0.1 * BEN_BOY; let h = hedef; for (const ad of o.yanlar.keys()) { const x = yanX(ad), yari = olcu.yanYari?.(ad) ?? 0.0022 * m.yanlar[ad]!.boy * BEN_BOY; if (x !== null && (x - benX) * y > 0 && (hedef - x) * y < yari && (hedef + y * onde - x) * y > -yari) h = y > 0 ? Math.min(h, x - yari - onde) : Math.max(h, x + yari + onde); } return (h - benX) * y > 0 ? h : benX; };
  const yuru = (t0: number, ham: number, duygu?: RolDuragi['duygu']): number => {
    const hedef = kucak ? kucakHedefi(ham) : ham; if (Math.abs(hedef - benX) < 12) return t0; const t = Math.max(1, kalk(t0));   /* 0'daki durak karakterin başladığı yerdir */ const sure = yurumeSuresi((Math.abs(hedef - benX) * olcu.boy) / BEN_BOY, olcu.bacak, ayar.hiz, !!kucak), son = Math.round(t + sure); durak({ ms: t, eylem: 'yuru', x: (hedef / BEN_BOY) * 100, ...(duygu && { duygu }) }); durak({ ms: son, eylem: 'anlat' });
    o.benYol.push({ bas: t, son, x0: benX, x1: hedef }); if (Math.abs(hedef - benX) > 0.3 * BEN_BOY) genisler.push([t, son]); yon = hedef > benX ? 1 : -1; benX = hedef; mesgul = son; return son;
  };
  const don = (t: number, x: number | null) => { if (x === null || Math.abs(x - benX) < 30) return; const y = x > benX ? 1 : -1; if (y !== yon) { yon = y; durak({ ms: t, yon }); } };
  const aksa = (g: Grup, is: Olan, neden: Aksama['neden'], ad: string) => { o.aksayan.push({ no: p.gruplar.indexOf(g), is, gec: null, neden, once: null, ad }); };
  /** Kulaktaki eşya iner. */ const indir = (t: number) => { const k = o.kulakta.at(-1); if (k && k.son > t) k.son = Math.max(k.bas, t); };
  const birak = (ad: string, t: number) => { if (elde === ad) indir(t); if (kucak === ad) { kucak = elde = ''; } else if (elde === ad) { elde = ''; durak({ ms: Math.max(0, t), elde: false }); } else if (ikinci === ad) { ikinci = ''; o.ikinci.at(-1)!.son = t; } konan = ad; };
  const ikiyeAl = (ad: string, t: number, ustten: boolean) => { if (ikinci) { esya(ikinci, { ms: t - ALMA, deger: t, nasil: 'git', yer: { tur: 'yok' } }); birak(ikinci, t - ALMA); } ikinci = ad; o.ikinci.push({ bas: t, son: Infinity, ustten }); };
  durak({ ms: 0, eylem: 'anlat', x: (benX / BEN_BOY) * 100, yon: 1 });
  // Çıkarılacağı söylenen çanta baştan omuzdadır
  for (const e of hepsi) if (e.nereden && e.nereden in m.esyalar && !konum.has(e.nereden) && !hepsi.some((x) => x.esya === e.nereden && x.ms <= e.ms)) esya(e.nereden, { ms: 0, deger: 0, nasil: '', yer: { tur: 'omuz' } });

  p.gruplar.forEach((g, k) => {
    if (k) durak({ ms: Math.max(g.bas, mesgul), eylem: 'anlat', duygu: 'sakin' }); let sonEsya = '', yakinIster = false; uzatan = []; genisler = k ? [] : [[g.bas, g.bas + GIRIS]];
    const yeni = k ? p.mekanlar.find((x) => x.ms === g.bas)?.ad : undefined, tasindi = yeni !== undefined && yeni !== mekan; if (tasindi) { mekanDegis(yeni!, g.bas); genisler.push([g.bas, g.bas + GIRIS]); }
    for (const e of g.olaylar) {
      const yalnizEsya = !e.kim && ['', 'dus', 'kay', 'zipla', 'degis'].includes(e.nasil), t = yalnizEsya ? e.ms : Math.max(e.ms, mesgul), sayi = typeof e.yer === 'number' ? X(kis(e.yer, -30, 130)) : null, ad = typeof e.yer === 'string' ? e.yer : '', onceMesgul = mesgul, onceki = oyalayan; let oldu = t;   // işin gerçekten olduğu an
      if (e.kim === BEN) {
        const hedefX = e.yap === 'otur' ? null : sayi ?? (e.yap === 'yuru' && ad ? (() => { const x = nerede(ad); return x === null ? null : x - Math.sign(x - benX) * 0.3 * BEN_BOY; })() : null); let an = t; const duygu = e.duygu || undefined, baslar = disarida && e === ilkIs;
        if (baslar) { if (duygu) durak({ ms: 0, duygu }); } else if (hedefX !== null) { an = yuru(k || e.an ? t : 0, hedefX, duygu); if (duygu) durak({ ms: an, eylem: 'anlat', duygu }); }
        if (e.yap === 'otur') oldu = oturt(e, t, g, sayi, ad);
        else if (e.yap && e.yap !== 'yuru') { if (e.yap === 'zipla' || e.yap === 'dur' || e.yap === 'egil') mesgul = Math.max(mesgul, kalk(Math.max(g.bas, t))); const bas = Math.max(g.bas, mesgul, an - 120); durak({ ms: bas, eylem: e.yap, ...(duygu && { duygu }) }); eylemler.push({ no: k, e, bas, elde, ikinci: kucak || ikinci }); if (hedefX === null) oldu = bas; if (e.yap === 'zipla') genisler.push([bas - 100, bas + 1000]); if (e.yap === 'goster' && (e.bak in m.yanlar || (e.bak in m.esyalar && e.bak !== elde && e.bak !== ikinci))) genisler.push([bas - 100, bas + 1600]); if (!SUREN.has(e.yap)) durak({ ms: bas + (e.yap === 'zipla' ? 900 : 1500), eylem: 'anlat' }); } else if (duygu && hedefX === null) durak({ ms: t, duygu });
        if (e.bak === 'geri') don(t, benX - yon * 200); else if (e.bak === 'yukari' || e.bak === 'asagi') o.bakis.push({ bas: t, son: Math.max(g.son, t + 900), aci: e.bak === 'yukari' ? -15 : 15 }); else if (e.bak) { don(t, nerede(e.bak)); if (e.bak === elde || e.bak === ikinci) o.bakis.push({ bas: t, son: Math.max(g.son, t + 900), aci: 9 }); }
      } else if (e.kim in m.yanlar) { yanOyna(e, t, g, sayi); if (!g.olaylar.some((x) => x.kim === BEN && x.ms >= t - 300 && x.ms < t + 1200)) { don(t + 120, yanX(e.kim)); o.bakis.push({ bas: t + 120, son: t + 1500, aci: kis((100 - m.yanlar[e.kim]!.boy) * 0.3, -6, 12) }); } }
      if (e.esya in m.esyalar) { sonEsya = e.esya; const kac = o.esyalar.get(e.esya)?.length ?? 0; esyaOyna(e, t, g, sayi, ad); const l = o.esyalar.get(e.esya) ?? []; if (e.nasil === 'uzat' && o.uzatma.length) oldu = o.uzatma.at(-1)!.bas + 200; else if (!yalnizEsya && l.length > kac) oldu = l.at(-1)!.ms + (kucak === e.esya ? KUCAK_KALDIR : 0); yakinIster ||= e.nasil === 'degis' || ((ikinci === e.esya || ustunde(e.esya)) && e.nasil === 'cikar'); }
      const gec = oldu - e.ms, bekledi = onceMesgul > e.ms + 200; /* geç gelen bakış ve duygu aynı sözde kaldıkça fark edilmez */ if ((e.an && gec > GEC + (olcu.tasima?.(e.esya) === 'kucak' ? KUCAK_KALDIR : 0) && (e.esya || e.yap)) || (gec > 300 && oldu >= g.son - 100)) o.aksayan.push({ no: k, is: e, gec, neden: bekledi && onceki ? 'sira' : 'yol', once: bekledi ? onceki : null, ad: kucak === e.esya ? kucak : '' }); if (mesgul > onceMesgul) oyalayan = { no: k, is: e };
    }
    const kim = g.soyleyen in m.yanlar ? g.soyleyen : '', kimX = kim ? yanX(kim) : null, konusan = kimX === null ? '' : kim; if (kim && !konusan) o.aksayan.push({ no: k, is: { ...BOS_IS, kim }, gec: null, neden: 'gelmedi', once: null, ad: kim });
    if (konusan) { const { bakis } = o.yanlar.get(konusan)!; o.konusan.push({ bas: g.bas, son: g.son, ad: konusan }); bakis.push({ ms: Math.max(g.bas, bakis.at(-1)?.ms ?? 0), yon: benX > kimX! ? 1 : -1 }); don(Math.max(g.bas, mesgul), kimX); }
    /* yanı başında biri varken yüze gidilmez, karenin kenarında yarım kalır */ const dar = [...o.yanlar.keys()].some((ad) => { const x = yanX(ad); return x !== null && Math.abs(x - benX) < (0.25 + 0.0025 * m.yanlar[ad]!.boy) * BEN_BOY; }), sakin = !g.kadraj && !konusan && !g.olaylar.length && !genisler.length && !dar, yuz = sakin && ++sade4 % 4 === 3 && k < p.gruplar.length - 2 /* film yakın biter, ondan önceki söz yüze gitmez */, taban = g.kadraj || (yakinIster || yuz ? 'yakin' : 'orta'), bak = g.bak || konusan || (taban === 'yakin' && !yuz ? sonEsya || elde || BEN : BEN); let t = g.bas, ilk = true; if (taban === 'yakin') genisler.push(...uzatan); genisler.sort((x, y) => x[0] - y[0]);
    const ekle = (son: number, kadraj: Kadraj, kime = bak) => {
      const once = o.kamera.at(-1), sicra = ilk && !!once && (tasindi || (once.kadraj === 'genis' && kadraj === 'yakin') || (once.kadraj === 'yakin' && (kadraj === 'genis' || once.bak === BEN))); const ilkti = ilk; ilk = false;
      if (once?.kadraj === 'genis' && kadraj === 'genis' && !sicra && !ilkti) once.son = son; else o.kamera.push({ ms: t, son, kadraj, siki: once?.kadraj === 'orta' && kadraj === 'orta' && !once.siki, bak: kadraj === 'genis' ? BEN : kime, kes: sicra }); t = son;
    };
    // Filmin son cümlesi yakındır; o cümlede yürüyen veya tepki veren varsa önce o görünür
    let bit = g.son; if (k === p.gruplar.length - 1 && !g.kadraj && !g.resim && p.sonCumle < g.son) { const s = Math.max(g.bas, p.sonCumle, ...genisler.filter(([, b]) => b > p.sonCumle && b < Infinity).map(([, b]) => b)); if (g.son - s > 900) bit = s; }
    // Yazılan tam boy söz boyunca kalır; öbür kadrajlar yürüyüşte, yere konan eşyada ve yan karakterin hareketinde açılır
    if (taban === 'orta' || (taban === 'yakin' && !g.kadraj)) for (const [a, b, nasil = 'genis'] of genisler) { const bas = a - t < (o.kamera.at(-1)?.kadraj === 'genis' ? SIKISIK : 700) ? t : a, son = Math.min(bit, bit - b < EN_AZ ? bit : b); if (son <= t || bas >= bit) continue; if (bas > t) ekle(bas, taban); ekle(son, nasil); }
    if (t < bit) ekle(bit, taban); if (bit < g.son) ekle(g.son, 'yakin', konusan || ikinci || elde || BEN);
    const kaldir = (ham: string, bas: number, son: number) => { const ad = ustunde(ham) ? elde : ham, a = o.esyalar.get(ad)?.at(-1); if (!a || !ad || ad === kucak || (ad !== elde && ad !== ikinci)) return; const s = { bas: Math.max(bas - 420, a.deger + 150), son, iki: ad === ikinci };
      /* kulaktaki eşya ayrıca gösterilmez */ for (const q of s.iki ? [] : o.kulakta) if (q.bas <= s.bas) s.bas = Math.max(s.bas, q.son); else s.son = Math.min(s.son, q.bas); if (s.bas < Infinity) o.sunum.push(s); }; if (taban === 'yakin') kaldir(bak, g.bas, Math.min(bit, ...uzatan.map(([a]) => a))); if (bit < g.son && !konusan) kaldir(ikinci || elde, bit, g.son);
  });
  // Elinde eşya varken yapılamayan ve hemen ardından gelen işin sildiği hareketler
  for (const { no, e, bas, elde: bir, ikinci: iki } of eylemler) {
    const i = o.rol.findIndex((r) => r.ms === bas && r.eylem === e.yap), sonra = o.rol.slice(i + 1).find((r) => r.eylem && r.eylem !== e.yap), sergi = o.sunum.some((s) => !s.iki && s.bas < bas + 500 && s.son > bas + 300);
    const engel = bir && (e.yap === 'goster' || e.yap === 'kolBagla') ? bir : (e.yap === 'elSalla' || e.yap === 'dusun') && bir && (iki || sergi) ? iki || bir : ''; if (engel) { o.aksayan.push({ no, is: e, gec: null, neden: 'dolu', once: null, ad: engel }); continue; }
    if (e.yap !== 'dur' && (i < 0 || (sonra && sonra.ms - bas < 350))) { const s = p.gruplar.flatMap((g, k) => g.olaylar.map((is) => ({ no: k, is }))), y = s.findIndex((x) => x.is === e); o.aksayan.push({ no, is: e, gec: null, neden: 'ezildi', once: s.slice(y + 1).find((x) => x.is.esya || x.is.kim === BEN) ?? null, ad: '' }); }
  }
  // Yanına gidilecek kişi hâlâ yürüyorsa tam boy o gelene kadar sürer, kişi kenarda yarım kalmaz
  for (const [i, k] of o.kamera.entries()) { const once = o.kamera[i - 1], y = k.kadraj === 'genis' ? undefined : o.yanlar.get(k.bak)?.yollar.find((x) => x.bas < k.ms && x.son > k.ms + 150 && x.son < k.son - 900); if (y && once?.kadraj === 'genis') once.son = k.ms = y.son; }
  const is = olayAnlari(o); o.kamera = o.kamera.flatMap((k) => uzunuBol(p, o, is, k)); o.aksayan.sort((x, y) => x.no - y.no); if (o.rol[0]) o.rol[0].x ??= (ilkX / BEN_BOY) * 100; return o;

  /** Yerdeki eşya ve yan karakterler eski mekânda kalır; karakter ve üstündekiler gelir. */
  function mekanDegis(yeni: string, ms: number): void {
    const git: [string, EsyaYeri][] = [...konum].filter(([ad, y]) => y.tur === 'zemin' || (y.tur === 'ust' && !ustunde(ad))), kisiler = [...o.yanlar.keys()].flatMap((ad): [string, number][] => { const x = yanX(ad); return x === null ? [] : [[ad, x]]; }), koy = (ad: string, x: number) => o.yanlar.get(ad)!.yollar.push({ bas: ms, son: ms, x0: x, x1: x });
    // Söz bitmeden yetişmeyen hareket yeni mekâna sarkmaz, bitmiş sayılır
    for (const l of o.esyalar.values()) for (const a of l) if (a.deger > ms) { a.ms = Math.min(a.ms, ms); a.deger = ms; } o.uzanma = o.uzanma.filter((u) => u.deger <= ms); mesgul = Math.min(mesgul, ms); { const s = o.oturma.at(-1); if (s && s.son > ms) s.son = ms - OTURMA; } durak({ ms, eylem: 'anlat', x: (benX / BEN_BOY) * 100, ...(elde && (kucak ? { yuk: true } : { elde: true })) }); for (const u of o.kucak) { if (u.kalk + KUCAK_KALDIR > ms) { u.kalk = ms - KUCAK_KALDIR; u.al = ms - KUCAK; } if (u.birak < Infinity && u.birak + KUCAK > ms) u.birak = ms - KUCAK; } for (const x of o.ikinci) if (x.bas > ms) x.bas = ms;
    kalan.set(mekan, { esyalar: git, yanlar: kisiler }); for (const [ad] of git) esya(ad, { ms, deger: ms, nasil: '', yer: { tur: 'yok' } }); for (const [ad] of kisiler) koy(ad, DISARI);
    const eski = kalan.get(yeni); mekan = yeni; for (const [ad, y] of eski?.esyalar ?? []) if (konum.get(ad)?.tur === 'yok') esya(ad, { ms, deger: ms, nasil: '', yer: y }); for (const [ad, x] of eski?.yanlar ?? []) if (yanX(ad) === null) koy(ad, x);
  }
  function yanOyna(e: Olay, t: number, g: Grup, sayi: number | null): void {
    let y = o.yanlar.get(e.kim); if (!y) o.yanlar.set(e.kim, (y = { yollar: [], saskin: [], sicrama: [], egilme: [], bakis: [] })); const x0 = yanX(e.kim), sira = [...o.yanlar.keys()].indexOf(e.kim), hedef = sayi ?? (x0 === null ? X(sira ? 90 : 72) : null);
    if (hedef !== null && hedef !== x0) { const nereden = x0 ?? (hedef >= EN / 2 ? 1.22 * EN : -0.22 * EN), son = Math.round(t + yanAdimi(hedef - nereden) * SEKME); y.yollar.push({ bas: t, son, x0: nereden, x1: hedef }); y.bakis.push({ ms: t, yon: hedef > nereden ? 1 : -1 }, { ms: son, yon: hedef > benX ? -1 : 1 }); genisler.push([t, son + 500]); }
    if (e.bak && nerede(e.bak) !== null) y.bakis.push({ ms: t, yon: nerede(e.bak)! > (yanX(e.kim) ?? 0) ? 1 : -1 }); if (e.duygu && e.duygu !== 'sakin' && e.duygu !== 'gulumse') { y.saskin.push([t, Math.max(g.son, t + 900)]); y.sicrama.push(t); genisler.push([t - 150, t + 1500]); } else if (e.yap && !['dur', 'yuru'].includes(e.yap)) { y.sicrama.push(t); y.egilme.push(t); genisler.push([t - 150, t + 1300]); }
  }
  /** Oturur, oturduğu anı verir. Oturağın önüne yürür ve geriye oturur; yüzü yanındaki kişiye dönüktür. Yer yazılmadıysa yakındaki uygun eşyaya, o da yoksa yere oturur. */
  function oturt(e: Olay, an: number, g: Grup, sayi: number | null, yazilan: string): number {
    const { duygu } = e, yerde = (x: string) => konum.get(x)?.tur === 'zemin', uzaklik = (x: string) => Math.abs(esyaX(x)! - benX), elinde = kucak && (!yazilan || yazilan === kucak) ? kucak : yazilan && (yazilan === elde || yazilan === ikinci) ? yazilan : ''; let t = Math.max(an, mesgul), /* yürüyüş sözden önce başlar, karakter o kelimede oturur */ gel = Math.min(t, Math.max(g.bas, mesgul, o.rol.at(-1)?.ms ?? 0)), yonu = yon, dik = false;
    if (elinde) { aksa(g, e, 'kondu', elinde); esyaOyna({ ...e, esya: elinde, nasil: 'birak', yer: null }, gel, g, null, ''); t = Math.max(t, mesgul); gel = mesgul; }
    let ad = yerde(yazilan) ? yazilan : ''; if (!ad && !yazilan && sayi === null) ad = [...konum.keys()].filter((x) => yerde(x) && uzaklik(x) < 0.6 * BEN_BOY && olcu.oturma?.(x).rahat).sort((x, y) => Number(y === konan) - Number(x === konan) || uzaklik(x) - uzaklik(y))[0] ?? '';
    const q = ad ? olcu.oturma?.(ad) ?? { tur: 'oturak', x: ERISIM, y: boyu(ad), rahat: true } : null, simdi = o.oturma.at(-1); if (q?.tur === 'yuksek') { aksa(g, e, 'yuksek', ad); ad = ''; } if (simdi && simdi.son > t && simdi.esya === ad && sayi === null) { if (duygu) durak({ ms: t, duygu }); return t; } let hedef = sayi;
    if (ad) {
      const x = esyaX(ad)!, /** oturanın önünde rahat duran ve en az boşluk */ onde = q!.x + 0.3 * BEN_BOY, enDar = q!.x + 0.18 * BEN_BOY, kisi = [...o.yanlar.keys()].flatMap((k): [string, number][] => { const y = yanX(k); return y === null || y < 0 || y > EN ? [] : [[k, y]]; }).sort((a, b) => Math.abs(a[1] - x) - Math.abs(b[1] - x))[0]; if (kisi) yonu = kisi[1] > x ? 1 : -1; hedef = x + yonu * q!.x;
      // Oturanın dizine değecek kişi bir adım geri çekilir; yer yoksa karakter öbür yana döner
      if (kisi) { const [k, y] = kisi, yari = olcu.yanYari?.(k) ?? 0.0022 * m.yanlar[k]!.boy * BEN_BOY, ara = Math.abs(y - x), adim = Math.max(0, Math.min(onde + yari - ara, yonu > 0 ? EN - 0.85 * yari - y : y - 0.85 * yari)); if (ara < onde + yari) { if (ara + adim >= enDar + yari) { dik = ara + adim < onde + yari - 1; if (adim > 8) o.yanlar.get(k)!.yollar.push({ bas: gel, son: Math.round(gel + yanAdimi(adim) * SEKME), x0: y, x1: y + yonu * adim }); } else if (x - yonu * onde > 0 && x - yonu * onde < EN) { yonu = yonu === 1 ? -1 : 1; hedef = x + yonu * q!.x; } } }
    }
    // Yere otururken kalça geriye gider; kenarda duran karakter önce içeri yürür
    if (!ad) { const geri = olcu.oturma ? olcu.oturma('').x + 0.08 * BEN_BOY : 0, [sol, sag] = olcu.giris ?? [0, EN], x = hedef ?? benX, ic = yon > 0 ? Math.max(x, sol + geri) : Math.min(x, sag - geri); if (Math.abs(ic - x) > 1) hedef = ic; }
    const once = benX; let vardi = kalk(hedef !== null ? gel : t); if (hedef !== null) vardi = yuru(vardi, kis(hedef, ...(olcu.giris ?? [0, EN])), duygu || undefined); if (yon !== yonu && ad) { yon = yonu; durak({ ms: vardi, yon }); } const bas = Math.max(t, vardi, mesgul);
    /* yere uzanan bacakların önünde eşya durmaz */ const arkada = ad ? [ad] : [...konum.keys()].filter((x) => yerde(x) && uzaklik(x) < 0.8 * BEN_BOY);
    o.oturma.push({ gel, bas, son: Infinity, y: ad && q!.tur === 'oturak' ? q!.y : 0, esya: ad, arkada, dik }); mesgul = bas + OTURMA; genisler.push([bas - 100, mesgul + 500]); if (duygu) durak({ ms: bas, duygu }); return once === benX ? bas : Math.max(t, bas - GEC);
  }
  /** Büyük eşyayı iki koluyla yerden kaldırır. Karakter eşyanın yanına yürür, eğilir, kaldırır. */
  function kucakAl(e: Olay, an: number, g: Grup): void {
    const n = e.esya, y = yuksekligi(konum.get(n) ?? { tur: 'yok' }), uzaklik = uzakligi(n, y); let t = kalk(Math.max(an, mesgul)), x = esyaX(n);
    for (const ad of [ikinci, elde]) if (ad) { aksa(g, e, 'kondu', ad); esyaOyna({ ...e, esya: ad, nasil: 'birak', yer: null }, t, g, null, ''); t = Math.max(t, mesgul); }
    // Dışarıdan gelen karakter eşyayla girer
    if (x === null && disi && benX === ilkX) { x = benX + yon * uzaklik; elde = kucak = n; o.kucak.push({ esya: n, al: t - KUCAK, kalk: t - KUCAK_KALDIR, birak: Infinity, x0: x, y0: 0, x1: x, y1: 0 }); esya(n, { ms: t, deger: t, nasil: 'al', yer: { tur: 'el', iki: false, kucak: true } }); durak({ ms: t, yuk: true }); return; }
    if (x === null) { aksa(g, e, 'yerden', n); x = kis(benX + yon * uzaklik, 0.1 * EN, 0.9 * EN); esya(n, { ms: t, deger: t + 250, nasil: 'zipla', yer: { tur: 'zemin', x } }); t += 300; }
    const hedef = x - (x >= benX ? 1 : -1) * uzaklik; if (Math.abs(hedef - benX) > 12) t = Math.max(t, yuru(t, hedef) + 60); don(t, x); const alir = t + KUCAK_EGIL;
    genisler.push([t - 200, t + KUCAK + 300]); durak({ ms: alir, yuk: true }); o.kucak.push({ esya: n, al: t, kalk: alir, birak: Infinity, x0: x, y0: y, x1: x, y1: y }); elde = kucak = n; esya(n, { ms: alir, deger: alir + KUCAK_KALDIR, nasil: 'al', yer: { tur: 'el', iki: false, kucak: true } }); mesgul = t + KUCAK;
  }
  /** Kucağındakini indirir. ust: üstüne koyduğu eşyanın yeri. */
  function kucakBirak(e: Olay, an: number, g: Grup, ust: EsyaYeri | null, yeri: number | null): void {
    const n = e.esya, uzaklik = uzakligi(n, ust ? yuksekligi(ust) : 0), x = (ust?.tur === 'ust' ? esyaX(ust.esya) : null) ?? yeri ?? benX + yon * uzaklik, hedef = x - (x >= benX ? 1 : -1) * uzaklik, u = o.kucak.at(-1)!; let t = Math.max(an, mesgul, g.bas); if (Math.abs(hedef - benX) > 12) t = Math.max(t, yuru(t, hedef) + 60); don(t, x);
    const y: EsyaYeri = ust ?? { tur: 'zemin', x: benX + yon * uzaklik }, indi = t + KUCAK_KALDIR; Object.assign(u, { birak: t, x1: y.tur === 'zemin' ? y.x : x, y1: yuksekligi(y) }); durak({ ms: indi, yuk: false }); genisler.push([t - 200, t + KUCAK + 200]); birak(n, indi); esya(n, { ms: indi, deger: indi, nasil: 'birak', yer: y }); mesgul = t + KUCAK;
  }
  function esyaOyna(e: Olay, an: number, g: Grup, sayi: number | null, ad: string): void {
    const n = e.esya, onu = () => kis(benX + yon * 0.4 * BEN_BOY, 0.1 * EN, 0.9 * EN), yer: EsyaYeri = ad && ad !== BEN && ad in m.esyalar ? { tur: 'ust', esya: ad } : { tur: 'zemin', x: sayi ?? (ad in m.yanlar ? yanX(ad) : null) ?? onu() }; let t = an;
    const yere = (a: EsyaAni) => { esya(n, a); genisler.push([a.ms, a.deger + 800]); }, tutuyor = elde === n || ikinci === n, tur = olcu.tasima?.(n) ?? 'el';
    if (n === elde && e.nasil !== 'kulak') indir(t);
    /** Elindekini olduğu yere koyar. */ const elindenKoy = (ad: string) => esyaOyna({ ...e, esya: ad, nasil: 'birak', yer: null }, t, g, null, '');
    if (tur === 'agir' && ['cikar', 'al', 'uzat', 'kulak'].includes(e.nasil)) { aksa(g, e, 'agir', n); if (!konum.has(n) || konum.get(n)!.tur === 'yok') yere({ ms: t, deger: t + 250, nasil: 'zipla', yer: { tur: 'zemin', x: onu() } }); return; }
    if (kucak && (kucak === n ? ['degis', 'git'].includes(e.nasil) : ['cikar', 'al', 'uzat', 'kulak'].includes(e.nasil))) { if (e.nasil !== 'git') aksa(g, e, 'kondu', kucak); elindenKoy(kucak); t = mesgul; }
    if (kucak === n && ['uzat', 'kulak'].includes(e.nasil)) { aksa(g, e, 'dolu', n); return; }
    if (tur === 'kucak' && !tutuyor && ['cikar', 'al'].includes(e.nasil)) { kucakAl(e, t, g); return; }
    if (tur === 'kucak' && kucak === n && e.nasil === 'birak') { kucakBirak(e, t, g, yer.tur === 'ust' ? yer : null, sayi ?? (ad in m.yanlar ? yanX(ad) : null)); return; }
    switch (e.nasil) {
      case '': if (ad === BEN) esya(n, { ms: g.bas, deger: g.bas, nasil: '', yer: { tur: 'omuz' } }); else if (e.yer !== null) yere({ ms: t, deger: t + 250, nasil: 'zipla', yer }); return;
      case 'cikar': if (tutuyor || ustunde(n)) return; t = Math.max(t, mesgul + ALMA, ALMA); if (elde) { const ustten = e.nereden === elde, l = o.acilma.get(elde) ?? []; if (ustten && m.esyalar[elde]?.acik && !(l.length % 2)) o.acilma.set(elde, [...l, t]); /* içinden bir şey alınan eşya açılır */ if (tekEl) { if (ustten) esya(n, { ms: t, deger: t + 220, nasil: 'cikar', yer: { tur: 'ust', esya: elde } }); else yere({ ms: t, deger: t + 250, nasil: 'zipla', yer: { tur: 'zemin', x: onu() } }); mesgul = t + 300; return; } ikiyeAl(n, t, ustten); esya(n, { ms: t, deger: t + 220, nasil: 'cikar', yer: { tur: 'el', iki: true } }); mesgul = t + 300; return; } elde = n; durak({ ms: t - ALMA, eylem: 'tut', elde: true }); durak({ ms: t + 1500, eylem: 'anlat' }); esya(n, { ms: t - 30, deger: t + 220, nasil: 'cikar', yer: { tur: 'el', iki: false } }); return;
      case 'al': {
        if (ustunde(n)) return; if (tekEl && elde && elde !== n) { esyaOyna({ ...e, esya: elde, nasil: 'birak', yer: null }, an, g, null, ''); t = Math.max(t, mesgul + UZAN); }
        t = Math.max(t, g.bas + UZAN);
        const x = esyaX(n), h = yuksekligi(konum.get(n) ?? { tur: 'yok' }) + boyu(n) * 0.5; const altinda = o.oturma.at(-1)?.esya === n && o.oturma.at(-1)!.son > t; if (altinda) mesgul = Math.max(mesgul, kalk(t) - 380); if (x === null || konum.get(n)?.tur === 'omuz') { esyaOyna({ ...e, nasil: 'cikar' }, an, g, sayi, ad); return; } if (tutuyor) return;
        const iki = !!elde, hedef = altinda && Math.abs(x - benX) <= kayma(n) ? benX : x - (x >= benX ? 1 : -1) * erisim(h); if (Math.abs(hedef - benX) > 25) t = Math.max(t, yuru(t, hedef) + 380); else t = Math.max(t, mesgul + 380); don(t - 380, x); if (iki) ikiyeAl(n, t, false); else { elde = n; durak({ ms: t - ALMA, eylem: 'tut', elde: true }); durak({ ms: t + 1500, eylem: 'anlat' }); } o.uzanma.push({ deger: t, x, y: h, iki }); genisler.push([t - 450, t + 450]); esya(n, { ms: t, deger: t, nasil: 'al', yer: { tur: 'el', iki } }); mesgul = t; return;
      }
      case 'birak': {
        if (ustunde(n)) { yere({ ms: t, deger: t + 250, nasil: 'zipla', yer }); return; } if (!tutuyor) return; t = Math.max(t, g.bas + UZAN); const h = (yer.tur === 'ust' ? yuksekligi(yer) : 0) + boyu(n) * 0.5, x = yer.tur === 'ust' ? esyaX(yer.esya) ?? onu() : sayi ?? kis(benX + yon * erisim(h), 0.06 * EN, 0.94 * EN), hedef = x - (x >= benX ? 1 : -1) * erisim(h); if (Math.abs(hedef - benX) > 25) t = Math.max(t, yuru(t, hedef) + 380); else t = Math.max(t, mesgul + 380); don(t - 380, x);
        const y: EsyaYeri = yer.tur === 'ust' ? yer : { tur: 'zemin', x }; o.uzanma.push({ deger: t, x, y: yuksekligi(y) + boyu(n) * 0.5, iki: ikinci === n }); genisler.push([t - 450, t + 700]); birak(n, t - ALMA); esya(n, { ms: t, deger: t, nasil: 'birak', yer: y }); mesgul = t; return;
      }
      case 'uzat': {
        if (!tutuyor && !ustunde(n)) { esyaOyna({ ...e, nasil: 'cikar' }, an, g, sayi, ad); t = Math.max(t, mesgul) + 500; } const x = ad in m.yanlar ? yanX(ad) : null, ara = 0.5 * BEN_BOY;
        // Kol yetişmiyorsa karakter bir adım yaklaşır
        if (x !== null && Math.abs(x - benX) > ara + 60) t = Math.max(t, yuru(t, x - Math.sign(x - benX) * ara) + 200); o.uzatma.push({ bas: t - 200, son: Math.max(g.son, t + 900), kime: ad in m.yanlar ? ad : '', iki: ikinci === n }); uzatan.push([t - 300, Math.max(g.son, t + 900), 'orta']); if (ad) don(t - 200, nerede(ad)); return;
      }
      case 'kulak': {
        if (!tutuyor && !ustunde(n)) { esyaOyna({ ...e, nasil: 'cikar' }, an, g, sayi, ad); t = Math.max(t, mesgul) + 500; } if (elde !== n) { aksa(g, e, 'dolu', elde); return; } /* öbür el kulağa yetişmez */
        t = Math.max(t, mesgul); if ((o.kulakta.at(-1)?.son ?? 0) <= t) o.kulakta.push({ bas: t, son: Infinity }); return;
      }
      case 'degis': { const l = o.acilma.get(n) ?? []; o.acilma.set(n, l); l.push(t); return; }
      case 'git': birak(n, t); esya(n, { ms: t, deger: t + 400, nasil: 'git', yer: { tur: 'yok' } }); return;
      case 'dus': yere( { ms: Math.max(0, t - 350), deger: Math.max(350, t), nasil: 'dus', yer }); return;
      case 'kay': yere( { ms: Math.max(0, t - 200), deger: Math.max(400, t + 200), nasil: 'kay', yer }); return;
      case 'zipla': yere( { ms: t, deger: t + 250, nasil: 'zipla', yer }); return;
    }
  }
}
/** Kucağa alınan geniş eşyanın boyu, karakterin boyunun yüzdesi. sinir: karakterin taşıyabildiği en büyük boy. Bundan çok büyük yazılan eşya küçülmez, taşınmaz. */
const KUCAK_ENCOK = 55;
export const kucakBoyu = (istenen: number, sinir: number): number => (istenen <= KUCAK_ENCOK ? Math.min(istenen, sinir) : istenen);
/** Yerdeki eşya konuşanın veya yan karakterin yüzünü en az 0,6 saniye kapatıyorsa söyler; eşya öndedir. yari: karedeki enin yarısı. benAgiz: konuşanın ağzının yerden yüksekliği. */
export function yuzKapatan(p: SahnePlani, o: Oyun, m: SahneMalzemesi, yari: (ad: string) => number, benAgiz: number): Aksama[] {
  const son = p.gruplar.at(-1)?.son ?? 0, y: Aksama[] = [], boyu = (ad: string) => ((m.esyalar[ad]?.boy ?? 20) / 100) * BEN_BOY, kisiler: [string, readonly Yol[], number, number][] = [[BEN, o.benYol, benAgiz, 0.1 * BEN_BOY], ...[...o.yanlar].map(([ad, q]): [string, readonly Yol[], number, number] => { const boy = ((m.yanlar[ad]?.boy ?? 90) / 100) * BEN_BOY; return [ad, q.yollar, 0.7 * boy, 0.12 * boy]; })];
  for (const [ad, l] of o.esyalar) for (const [kim, yollar, agiz, yuz] of kisiler) {
    if (boyu(ad) < agiz) continue; let n = 0; for (let ms = 0; ms < son && n < 3; ms += 200) { const a = l.findLast((x) => ms >= x.deger); n = a?.yer.tur === 'zemin' && a.nasil !== 'git' && (kim === BEN || (!!yollar.length && ms >= yollar[0]!.bas)) && Math.abs(yolda(yollar, ms, yollar[0]?.x0 ?? DISARI) - a.yer.x) < yari(ad) + yuz ? n + 1 : 0; if (n === 3) { const no = Math.max(0, p.gruplar.findLastIndex((g) => ms >= g.bas)); y.push({ no, is: p.gruplar.flatMap((g) => g.olaylar).findLast((x) => x.esya === ad && x.ms <= ms) ?? { ...BOS_IS, esya: ad }, gec: null, neden: 'yuz', once: null, ad: kim }); } }
  }
  return y;
}
/** Yan karakterin sesle canlanması; ayağı yerinden oynamaz, ses susunca durur. Kamera ondayken aktarılan sözde boyu en çok yüzde 2 uzar, 1,5 derece eğilir. Sözü kendi söylüyorsa yüzde 3,5 uzar, 3,5 derece eğilir; başkası söylerken durur. */
export function yanSesi({ kamera, konusan }: Pick<Oyun, 'kamera' | 'konusan'>, ad: string, guc: (ms: number) => number, ms: number): { boy: number; egim: number } {
  const kim = konusan.find((x) => ms >= x.bas && ms < x.son)?.ad, kendi = kim === ad; if (!kendi && (kim || kamera.find((x) => ms >= x.ms && ms < x.son)?.bak !== ad)) return { boy: 0, egim: 0 };
  let g = 0; for (const d of [-120, -80, -40, 0, 40]) g += kis(guc(Math.max(0, ms + d))) / 5; return { boy: (kendi ? 0.035 : 0.02) * g, egim: (kendi ? 3.5 : 1.5) * g * (0.55 + 0.45 * Math.sin((ms / 1000) * 7.3)) };
}
/** Sözü yan karakter söylerken anlatan karakter dinler: ağzı kapalı kalır, eli ve başı o söze eşlik etmez. */
export function dinler(s: KuklaSesi, l: readonly Konusan[]): KuklaSesi {
  if (!l.length) return s; const susar = (ms: number) => l.some((x) => ms >= x.bas && ms < x.son), kes = (p: readonly (readonly [number, number])[], x: Konusan) => p.flatMap(([a, b]): [number, number][] => [[a, Math.min(b, x.bas)], [Math.max(a, x.son), b]]).filter(([a, b]) => b > a);
  return { sekil: (ms) => (susar(ms) ? 'kapali' : s.sekil(ms)), guc: (ms) => (susar(ms) ? 0 : s.guc(ms)), vurgular: s.vurgular.filter((v) => !susar(v)), parcalar: l.reduce<readonly (readonly [number, number])[]>(kes, s.parcalar) };
}
/** Yan karakterin bir adımı (ms) ve boyu (tuval birimi). */
const SEKME = 380, ADIM = 84, yanAdimi = (yol: number): number => Math.max(1, Math.round(Math.abs(yol) / ADIM));
/** Sözü başkası söylerken yazılan duygunun gözü ve kaşı kalır, açık ağzı bu süreden sonra kapanır (ms); yoksa karakter konuşuyor sanılır. Gülümseme ve kahkaha ağızdadır, onlar kalır. */
const TEPKI = 350;
export function agziKapanir(rol: Oyun['rol'], l: readonly Konusan[], ms: number): boolean {
  const s = l.find((x) => ms >= x.bas && ms < x.son); if (!s) return false; let duygu = 'sakin', bas = 0; for (const d of rol) { if (d.ms > ms) break; if (d.duygu && d.duygu !== duygu) { duygu = d.duygu; bas = d.ms; } }
  return !['sakin', 'gulumse', 'kahkaha'].includes(duygu) && ms - Math.max(bas, s.bas) >= TEPKI;
}
/** Yan karakter karenin kenarında yarım kalmaz. Şaşırınca kollarını açan çizimi sığmıyorsa sıçrarken içeri bir adım atar; yürürken şaşırdıysa içeride durur. dar, genis: iki çizimin karedeki eninin yarısı. */
export function yanSigdir({ yollar, saskin }: Pick<YanOyunu, 'yollar' | 'saskin'>, dar: number, genis: number): Yol[] {
  const sig = (x: number, yari: number) => (x < 0 || x > EN ? x : kis(x, Math.min(yari, EN / 2), Math.max(EN - yari, EN / 2))), l: Yol[] = [];
  for (const [i, q] of yollar.entries()) {
    const once = l.at(-1), bit = yollar[i + 1]?.bas ?? Infinity; l.push({ ...q, x0: once && q.x0 === yollar[i - 1]!.x1 ? once.x1 : sig(q.x0, dar), x1: sig(q.x1, saskin.some(([a, b]) => a < q.son && b > q.son) ? genis : dar) });
    for (const [a] of saskin) { const x = l.at(-1)!.x1, x1 = sig(x, genis); if (a >= q.son && a < bit && Math.abs(x1 - x) > 1) l.push({ bas: a, son: Math.min(a + SEKME, bit), x0: x, x1 }); }
  }
  return l;
}
/** Yan karakterin yürüyüşü. Çizimi tektir, bacağı oynamaz: her adımda bir ayağının üstünde yana yatar, öbür ayağı yerden kalkar. Gövde adımın ortasında ilerler, basarken yavaşlar ve çöker. kay: düz yoldan uzaklık. ayak: üstünde durduğu ayak, 1 sağdaki. */
export function yanYurur(y: Yol, ms: number): { kay: number; kalk: number; aci: number; ayak: 1 | -1; cok: number } {
  const n = yanAdimi(y.x1 - y.x0), f = kis((ms - y.bas) / (y.son - y.bas)) * n, i = Math.min(n - 1, Math.floor(f)), r = f - i, w = Math.sin(Math.PI * r), guc = kis(Math.min(f, n - f) * 2), ayak = i % 2 ? 1 : -1;
  return { kay: (-(y.x1 - y.x0) / n) * 0.75 * (Math.sin(2 * Math.PI * r) / (2 * Math.PI)), kalk: 9 * w, aci: ayak * 5 * w + Math.sign(y.x1 - y.x0) * 3.5 * guc, ayak, cok: 0.045 * (1 - w) * guc };
}
/** Dinleyen kişi konuşanın vurguladığı sözde başını sallar gibi öne eğilir; iki sallama arasında en az 1,7 saniye vardır. 0-1. */
export function yanOnay(vurgular: readonly number[], ms: number): number { let son = -Infinity; for (const v of vurgular) { if (v > ms) break; if (v - son >= 1700) son = v; } const u = (ms - son - 120) / 520; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; }
/** Tam boy bundan uzun ve olaysız sürerse kamera konuşulan kişiye yaklaşır (ms). */
const DURGUN = 2200, /** iki yakınlaşma arasında en az bu kadar tam boy kalır; yakınlaşma da bundan kısa olmaz */ TAM = 1000, YAKLASIK = 3000;
const duz = (s: string): string => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
/** Olay sayılan süreler; kamera o sırada yer değiştirmez. */
function olayAnlari(o: Oyun): [number, number][] {
  const is: [number, number][] = [], koy = (a: number, b: number) => { if (a < Infinity) is.push([a, b]); };
  for (const y of [...o.benYol, ...[...o.yanlar.values()].flatMap((x) => x.yollar)]) koy(y.bas, y.son + 300); for (const x of o.oturma) { koy(x.bas - 200, x.bas + OTURMA + 400); koy(x.son - 200, x.son + OTURMA); } for (const x of o.kucak) { koy(x.al - 200, x.kalk + KUCAK_KALDIR + 200); koy(x.birak - 200, x.birak + KUCAK + 200); }
  for (const x of o.uzanma) koy(x.deger - UZAN, x.deger + 560); for (const x of o.uzatma) koy(x.bas, x.son); for (const y of o.yanlar.values()) for (const t of [...y.saskin.map((x) => x[0]), ...y.sicrama]) koy(t - 200, t + 1500);
  for (const l of o.esyalar.values()) for (const a of l) if (a.nasil) koy(a.ms - 200, a.deger + 800); for (const r of o.rol) if (r.eylem && !SUREN.has(r.eylem) && r.eylem !== 'yuru') koy(r.ms - 200, r.ms + 1300); return is.sort((x, y) => x[0] - y[0]);
}
/** Uzun ve olaysız durağı böler. Tam boyda kamera sözde adı geçen kişiye, yoksa konuşana yaklaşır ve olaydan önce geri açılır. Bel planında bir sıkılaşır bir açılır. Bölme yeri bir kelimenin başıdır. */
function uzunuBol(p: SahnePlani, o: Oyun, is: readonly [number, number][], k: KameraDuragi): KameraDuragi[] {
  if (k.kadraj === 'yakin' || k.son - k.ms < DURGUN + TAM) return [k]; const kelimeler = p.gruplar.flatMap((g) => g.sozler), parca: KameraDuragi[] = []; let t = k.ms, bas = k.ms;
  const basi = (ms: number, enCok: number) => Math.round(kelimeler.map((s) => s.bas - KES).filter((x) => x >= ms - 500 && x <= Math.min(enCok, ms + 700)).sort((x, y) => Math.abs(x - ms) - Math.abs(y - ms))[0] ?? Math.min(ms, enCok)), ekle = (son: number, x: Partial<KameraDuragi> = {}) => { if (son > bas) parca.push({ ...k, ...x, ms: bas, son, kes: !parca.length && k.kes }); bas = Math.max(bas, son); };
  if (k.kadraj === 'orta') { let { siki } = k; for (; k.son - bas > DURGUN + TAM; siki = !siki) ekle(basi(bas + DURGUN, k.son - TAM), { siki }); ekle(k.son, { siki }); return parca; }
  /** Adı o sırada geçen, sahnede duran kişi */ const gecen = (a: number, b: number) => { const soyleyen = o.konusan.find((x) => a >= x.bas && a < x.son)?.ad; if (soyleyen) return soyleyen; const l = kelimeler.filter((s) => s.bas >= a - 1500 && s.bas < b).map((s) => duz(s.soz)); return [...o.yanlar].find(([ad, { yollar }]) => !!yollar[0] && yollar[0].bas < a && yolda(yollar, a, 0) !== DISARI && ad.split('-').some((x) => x.length > 2 && l.some((s) => s.startsWith(x))))?.[0] ?? BEN; };
  for (const [a, b] of [...is.filter(([a, b]) => b > k.ms && a < k.son), [k.son, Infinity] as const]) {
    const son = Math.min(a, k.son); while (son - t >= DURGUN) { const gir = basi(Math.max(t, bas + TAM), son - TAM), cik = son - gir < YAKLASIK + TAM ? son : basi(gir + YAKLASIK, son - TAM), bak = gecen(gir, cik); ekle(gir); ekle(cik, { kadraj: 'orta', siki: false, bak }); t = cik; } t = Math.max(t, b);
  }
  ekle(k.son); return parca;
}
