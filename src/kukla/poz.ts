/**
 * Rolden karenin pozu. Kapalı formüldür: aynı rol ve aynı an hep aynı pozu verir, kareler herhangi bir sırayla ve ayrı işçilerde çizilebilir.
 * Katmanlar sırayla eklenir: eylemin duruşu, yürüyüş, konuşma, duygu, nefes ve küçük salınım.
 */
import { ara, yumusak } from '../sahne/zaman.ts';
import { TUTUS_ACISI, uzakEl, yakinEl } from './el.ts';
import { gosterAcisi } from './tutus.ts';
import { DOGAL, type Duygu, type Eylem, type KolPozu, type KuklaAyari, type Kukla, type KuklaSesi, type Nokta, type Poz, type Rol, type Tutus, type UzakEl, type Uzuv, type YakinEl } from './tur.ts';
import { gezin, izle, type Basamak, salin, tohum, vurus, yayla } from './yay.ts';
import { avuc, coz, kemik } from './uzuv.ts';
import { basiliBilek, salinim, yuruyusAni, yuruyusKur, type Yuruyus } from './yuru.ts';

/** Kolun duruşu: omuz gövdeye, dirsek üst kola, bilek ön kola göre; artı açı öne ve yukarı. */
type Kol<E extends string = YakinEl | UzakEl> = readonly [omuz: number, dirsek: number, bilek: number, el: E];
/**
 * Elin gövdede geleceği yer. Açılar karakterin ölçüsünden hesaplanır; geniş gövdede, uzun boyunda ve kısa kolda da el aynı yere gelir.
 * yer: x yakın omuzdan uzak omza 0-1, y omuzdan kalçaya 0-1. 'cene': çenenin altı. disari: gövdenin önüne taşma, kolun boyuna oranla. dirsek -1 ise arkada ve aşağıda, 1 ise öndedir.
 */
interface Hedef<E extends string> { yer: readonly [x: number, y: number] | 'cene'; disari?: number; bilek: number; el: E; dirsek?: 1 | -1 }
/** y: yakın kol, u: uzak kol. */
interface Durus { y: Kol<YakinEl>; u: Kol<UzakEl>; govde?: number; bas?: number; omuz?: number; coks?: number; uzakOnde?: boolean }
interface Tanim extends Omit<Durus, 'y' | 'u'> { y: Kol<YakinEl> | Hedef<YakinEl>; u: Kol<UzakEl> | Hedef<UzakEl> }
const RAHAT_Y: Durus['y'] = [-5, 11, 2, 'rahat'], RAHAT_U: Durus['u'] = [3, 14, 2, 'rahat'];
/** Konuşurken sırayla gelen el hareketleri. Yakın el göğsün altı ile bel arasında gezer. Art arda gelen iki harekette en az bir kol ortaktır: biri inerken öbürü kalkmaz. */
const ANLATMA: readonly Tanim[] = [
  { y: { yer: [1.05, 0.46], bilek: 8, el: 'sun' }, u: RAHAT_U, govde: 3.5, bas: -3 }, { y: { yer: [0.8, 0.56], bilek: 10, el: 'sun' }, u: [28, 68, 2, 'acik'], govde: -3.5, bas: -4 }, { y: RAHAT_Y, u: [26, 88, -4, 'sun'], govde: 5, bas: 2 },
  { y: { yer: [0.62, 0.64], bilek: 14, el: 'sun' }, u: [20, 58, 10, 'acik'], govde: -4.5, bas: 3, omuz: 0.6 }, { y: [2, 126, -8, 'isaret'], u: RAHAT_U, govde: 5, bas: 4 },
];
/** Konuşan elin yeni yerine varış hızı, öbür hareketlere oranla. Anlatan kol fırlamaz, yaklaşık 0,35 saniyede varır. */
const ANLATMA_HIZI = 0.6;
const DURUSLAR: Record<Exclude<Eylem, 'anlat'>, Tanim> = {
  dur: { y: RAHAT_Y, u: RAHAT_U }, yuru: { y: [0, 0, 0, 'rahat'], u: [0, 0, 0, 'rahat'] },
  goster: { y: [76, 10, 0, 'isaret'], u: RAHAT_U, govde: 4, bas: -3 },
  tut: { y: RAHAT_Y, u: RAHAT_U, govde: -1, bas: 3 },
  elSalla: { y: [-9, 14, 2, 'rahat'], u: [76, 92, 0, 'acik'], govde: -3, bas: -4 },
  omuzSilk: { y: [-22, -58, -14, 'sun'], u: [24, 62, 14, 'sun'], govde: -2, bas: -5, omuz: 1 },
  dusun: { y: { yer: 'cene', bilek: 6, el: 'kavra' }, u: [6, 20, 0, 'rahat'], govde: 2, bas: 5 },
  // Yakın el uzak dirseğe, uzak el yakın pazuya gider; ön kollar göğsün altında çaprazlanır
  kolBagla: { y: { yer: [1.02, 0.5], bilek: 0, el: 'rahat' }, u: { yer: [0.12, 0.34], bilek: 0, el: 'sirt', dirsek: 1 }, govde: -4, bas: -1, uzakOnde: true },
  egil: { y: [18, 16, 4, 'rahat'], u: [26, 18, 4, 'rahat'], govde: 34, bas: -16, coks: 0.035 },
  zipla: { y: [38, 58, 0, 'rahat'], u: [52, 56, 0, 'acik'], govde: 0, bas: -6 },
};
/** Eşya kalçanın arkasından çıkar, sonra adı verilen tutuşa gelir. */
const ARKADA: Durus['y'] = [-34, 30, 0, 'kavra'], CIKAR = 340;
const tutusKolu = (k: Kukla, t: Tutus): Durus['y'] => { const a = TUTUS_ACISI[t], [omuz, dirsek] = t === 'goster' ? gosterAcisi(k) : [a.omuz, a.dirsek]; return [omuz, dirsek, a.el - omuz - dirsek, 'kavra']; };
/** Yakın el doluyken onun hareketini uzak kol yapar; gövdenin önünden görünsün diye daha önde durur. */
const uzakla = ([omuz, dirsek]: Kol): Durus['u'] => [Math.max(18, omuz + 26), Math.max(8, dirsek * 0.8), 2, 'acik'];
/** Dururken duygunun kollara yaptırdığı. Yazılmayan duyguda kollar rahattır. */
const DUYGU_DURUSU: Partial<Record<Duygu, Tanim>> = {
  kahkaha: { y: { yer: [0.62, 0.6], bilek: 8, el: 'rahat' }, u: [-8, 16, 4, 'rahat'], govde: -3, bas: 0 }, saskin: { y: [-10, 138, 10, 'acik'], u: [40, 96, 8, 'acik'], govde: -3 },
  kizgin: { y: [-12, 34, 0, 'kavra'], u: [2, 40, 0, 'rahat'], govde: 2 }, uzgun: { y: [4, 6, 0, 'rahat'], u: [10, 8, 0, 'rahat'], govde: 3 }, utangac: { y: { yer: [0.85, 0.7], bilek: 6, el: 'rahat' }, u: [-14, 4, 0, 'rahat'] },
};
/** Sallanan elin yanlara gidişi, derece. */
const SALLAMA = 17;
/** Uzun burunlu karakterde sallanan el burnun önüne çıkar: ön kol, el yüze en çok yaklaştığı anda da burnu geçene kadar öne yatar, el dik kalır. */
function sallayanKol(k: Kukla, [omuz, dirsek, bilek, el]: Durus['u']): Durus['u'] {
  const u = k.uzakKollar[el] ?? k.uzakKollar.rahat, [l1, l2] = kemik(u), burun = k.govde.boyun[0] + k.baslar.get('sakin').onu[0] * k.basOlcek, x = (a: number) => Math.sin((a * Math.PI) / 180); let yat = 0;
  const yakinKenar = () => k.govde.omuzUzak[0] + l1 * x(omuz + yat * 0.2) + l2 * x(omuz + dirsek - yat + SALLAMA) + avuc(u) * x(omuz + dirsek + bilek - yat * 0.5 + SALLAMA) - u.en * 0.5; while (yat < 56 && yakinKenar() < burun) yat += 2; return [omuz + yat * 0.2, dirsek - yat * 1.2, bilek + yat * 0.5, el];
}
/** Bir karakterin duruşları: hedefler onun ölçüsüyle açıya çevrilir. */
interface Duruslar { anlatma: Durus[]; eylem: Record<Exclude<Eylem, 'anlat'>, Durus>; duygu: Partial<Record<Duygu, Durus>> }
const kurulan = new WeakMap<Kukla, Duruslar>();
function duruslari(k: Kukla): Duruslar {
  const eski = kurulan.get(k); if (eski) return eski; const g = k.govde, b = k.baslar.get('sakin'), en = g.omuzUzak[0] - g.omuzYakin[0], boy = g.kalcaYakin[1] - g.omuzYakin[1];
  const kolu = <E extends string>(t: Kol<E> | Hedef<E>, kok: Nokta, u: Uzuv): Kol<E> => {
    if (!('yer' in t)) return t; const [l1, l2] = kemik(u), hedef: Nokta = t.yer === 'cene' ? [g.boyun[0] + b.ceneUcu[0] * k.basOlcek, g.boyun[1] + b.ceneUcu[1] * k.basOlcek + avuc(u) * 0.8] : [g.omuzYakin[0] + t.yer[0] * en + (t.disari ?? 0) * (l1 + l2), g.omuzYakin[1] + t.yer[1] * boy], s = coz(kok, hedef, l1, l2 + avuc(u), t.dirsek ?? -1); return [s.ust, s.alt - s.ust, t.bilek, t.el];
  }, kur = (t: Tanim): Durus => ({ ...t, y: kolu(t.y, g.omuzYakin, ('el' in t.y && k.kollar[t.y.el]) || k.kollar.rahat), u: kolu(t.u, g.omuzUzak, ('el' in t.u && k.uzakKollar[t.u.el]) || k.uzakKollar.rahat) }), hepsi = <A extends string>(l: Partial<Record<A, Tanim>>) => Object.fromEntries(Object.entries<Tanim | undefined>(l).map(([ad, t]) => [ad, kur(t!)]));
  const s: Duruslar = { anlatma: ANLATMA.map(kur), eylem: hepsi(DURUSLAR) as Duruslar['eylem'], duygu: hepsi(DUYGU_DURUSU) }; s.eylem.elSalla.u = sallayanKol(k, s.eylem.elSalla.u); kurulan.set(k, s); return s;
}
/** Duygunun bedene kattığı. sars: gülerken gövdenin sarsılması. */
const TAVIR: Record<Duygu, { govde: number; bas: number; omuz: number; coks: number; sars: number; kol: number }> = {
  sakin: { govde: 0, bas: 0, omuz: 0, coks: 0, sars: 0, kol: 0 }, gulumse: { govde: -1, bas: -3, omuz: 0.1, coks: 0, sars: 0, kol: 2 }, kahkaha: { govde: -5, bas: -9, omuz: 0.45, coks: 0.012, sars: 1, kol: 8 }, saskin: { govde: -5, bas: -4, omuz: 0.6, coks: -0.004, sars: 0, kol: 13 },
  kizgin: { govde: 5, bas: 5, omuz: 0.5, coks: 0.006, sars: 0, kol: -4 }, uzgun: { govde: 6, bas: 11, omuz: -0.5, coks: 0.014, sars: 0, kol: 4 }, utangac: { govde: -2, bas: 8, omuz: 0.45, coks: 0.006, sars: 0, kol: 2 }, bikkin: { govde: 4, bas: 6, omuz: -0.6, coks: 0.016, sars: 0, kol: 3 },
};
/** Canlılık bunun altındaysa karakter dururken kendiliğinden kıpırdamaz. */
const DURGUN = 5;
/** ac: yerden kesilirken dizlerin açıldığı, otur: inince büküldüğü süre. */
const ZIPLA = { cok: 170, hava: 430, ac: 100, otur: 80 };
/** Zıplarken dizlerin bükülmesi, boyun oranı. t: zıplamanın başından beri geçen süre. Hiçbir anda sıçramaz; yoksa gövde tek karede yer değiştirir. */
export function zipCokmesi(t: number): number {
  if (t < 0 || t > 1400) return 0; if (t < ZIPLA.cok) return 0.09 * Math.sin((Math.PI / 2) * (t / ZIPLA.cok)); const h = t - ZIPLA.cok, y = h - ZIPLA.hava;
  if (y < 0) return 0.09 * (1 - yumusak(0, ZIPLA.ac, h)) - 0.02 * Math.sin((Math.PI * h) / ZIPLA.hava);
  const s = Math.max(0, y - ZIPLA.otur); return 0.075 * yumusak(0, ZIPLA.otur, y) * Math.exp(-s / 130) * Math.cos(s / 85);
}

interface Yol { bas: number; w: Yuruyus; x0: number; yon: 1 | -1 }
interface Plan { yollar: Yol[]; yerler: { ms: number; x: number; yon: 1 | -1 }[]; duygular: { ms: number; duygu: Duygu }[]; tutuslar: { ms: number; tutus: Tutus | undefined }[]; eylemler: { ms: number; son: number; eylem: Eylem }[]; duruslar: { ms: number; d: Durus; /** duruşa varış hızı, bkz. Basamak */ hiz?: number }[]; salla: { bas: number; son: number }[]; elde: { bas: number; son: number }[]; ziplar: number[]; /** ağırlığın geçtiği bacak: -1 arkadaki, 1 öndeki */ agirlik: Basamak[]; /** iki söz arasında başın eğimi */ araBas: Basamak[]; yakinYer: number; uzakYer: number; H: number; bacak: number }
const planlar = new WeakMap<Rol, WeakMap<object, Map<string, Plan>>>();

function planKur(k: Kukla, rol: Rol, ses: KuklaSesi | null, a: KuklaAyari): Plan {
  const { anlatma, eylem: DUR, duygu: DUYGU } = duruslari(k), g = k.govde, orta = (g.kalcaYakin[0] + g.kalcaUzak[0]) / 2, bacak = Math.max(...[k.yakinBacak, k.uzakBacak].map((b) => kemik(b)[0] + kemik(b)[1])), yakinYer = g.kalcaYakin[0] - orta - bacak * 0.02, uzakYer = g.kalcaUzak[0] - orta + bacak * 0.03, birim = k.boy / 100;
  const p: Plan = { yollar: [], yerler: [], duygular: [], tutuslar: [{ ms: 0, tutus: undefined }], eylemler: [], duruslar: [], salla: [], elde: [], ziplar: [], agirlik: [{ ms: 0, deger: 0 }], araBas: [{ ms: 0, deger: 0 }], yakinYer, uzakYer, bacak, H: bacak * 0.996 + k.yakinBacak.taban };
  let elde = false, x = 0, yon: 1 | -1 = 1, eylem = 'dur' as Eylem, duygu: Duygu = 'sakin', yuk = false, tutus: Tutus | undefined; const l = [...rol].sort((m, n) => m.ms - n.ms); if (!l.length || l[0]!.ms > 0) l.unshift({ ms: 0 });
  for (const [i, r] of l.entries()) {
    const son = l[i + 1]?.ms ?? Infinity; eylem = r.eylem ?? (eylem === 'zipla' || eylem === 'yuru' ? 'dur' : eylem); duygu = r.duygu ?? duygu; tutus = r.tutus ?? tutus; yuk = r.yuk ?? yuk; if (p.tutuslar.at(-1)?.tutus !== tutus) p.tutuslar.push({ ms: r.ms, tutus }); if (r.yon) yon = r.yon;
    const dolu: boolean = r.elde ?? (elde || eylem === 'tut'); if (dolu && !elde) p.elde.push({ bas: r.ms, son: Infinity }); if (!dolu && elde) p.elde.at(-1)!.son = r.ms; elde = dolu;
    if (eylem === 'yuru' && r.x !== undefined && Number.isFinite(son) && Math.abs(r.x * birim - x) > 1) { const hedef = r.x * birim; yon = hedef > x ? 1 : -1; p.yollar.push({ bas: r.ms, x0: x, yon, w: yuruyusKur(Math.abs(hedef - x), son - r.ms, bacak, yakinYer, uzakYer, a.hiz, yuk) }); p.yerler.push({ ms: r.ms, x, yon }, { ms: son, x: hedef, yon }); x = hedef; } else { if (r.x !== undefined && eylem !== 'yuru') x = r.x * birim; p.yerler.push({ ms: r.ms, x, yon }); }
    if (p.duygular.at(-1)?.duygu !== duygu) p.duygular.push({ ms: r.ms, duygu }); const once = p.eylemler.at(-1); if (once && once.eylem === eylem && eylem !== 'zipla' && eylem !== 'yuru') once.son = son; else p.eylemler.push({ ms: r.ms, son, eylem });
  }
  const dolu = (ms: number) => p.elde.some((e) => ms >= e.bas && ms < e.son);
  for (const e of p.eylemler) {
    if (e.eylem === 'elSalla') p.salla.push({ bas: e.ms, son: e.son }); if (e.eylem === 'zipla') p.ziplar.push(e.ms);
    if (e.eylem === 'dur') { for (const d of [sonuncu(p.duygular, e.ms), ...p.duygular.filter((x) => x.ms > e.ms && x.ms < e.son)]) p.duruslar.push({ ms: Math.max(e.ms, d.ms), d: DUYGU[d.duygu] ?? DUR.dur }); continue; }
    if (e.eylem !== 'anlat') { p.duruslar.push({ ms: e.ms, d: DUR[e.eylem] }); continue; }
    // Konuşurken el, vurgulu sözden az önce kalkar. İki hareket arasında en az 1,4 saniye vardır, cümle bitince kollar iner
    const anlar = (ses ? ses.vurgular.filter((v) => v > e.ms && v < e.son) : []).map((v) => v - 200); if (!ses) for (let t = e.ms; t < Math.min(e.son, e.ms + 60_000); t += 1300) anlar.push(t);
    let son = -Infinity, no = Math.floor(tohum(Math.round(e.ms) + 7) * anlatma.length); p.duruslar.push({ ms: e.ms, d: DUR.dur }); const seyrek = ara(2000, 800, a.elHareketi / 100);
    for (const t of anlar) if (t - son >= seyrek) { p.duruslar.push({ ms: Math.max(t, e.ms + 1), d: anlatma[no++ % anlatma.length]!, hiz: ANLATMA_HIZI }); son = t; }
    // Söz arasında el gevşer: kısa arada yarı iner, uzun arada kollar yana düşer. Canlılık kapalıysa el duruşunda bekler
    if (a.canlilik >= DURGUN) for (const [i, [, b]] of (ses?.parcalar ?? []).entries()) { const bosluk = (ses!.parcalar[i + 1]?.[0] ?? Infinity) - b; if (b <= e.ms || b >= e.son || bosluk < 350) continue; const d = p.duruslar.filter((x) => x.ms <= b).sort((m, n) => m.ms - n.ms).at(-1)!.d; p.duruslar.push({ ms: b + 120, d: bosluk > 600 ? DUR.dur : gevset(d), hiz: ANLATMA_HIZI }); }
  }
  // Eşyayı yakın kol taşır; o kolun işini uzak kol yapar. Eşya alınırken ve konurken el kalçanın arkasına gider
  const sirala = () => p.duruslar.sort((m, n) => m.ms - n.ms), anlar = p.elde.flatMap((e) => [e.bas, e.son]).filter(Number.isFinite); sirala();
  for (const t of [...anlar, ...p.tutuslar.map((x) => x.ms).filter(dolu)]) if (!p.duruslar.some((x) => x.ms === t)) { p.duruslar.push({ ms: t, d: sonuncu(p.duruslar, t).d }); sirala(); }
  p.duruslar = p.duruslar.map((x) => (!dolu(x.ms) ? x : { ...x, d: { ...x.d, uzakOnde: false, y: tutusKolu(k, sonuncu(p.tutuslar, x.ms).tutus ?? (x.d === DUR.tut ? 'gogus' : 'belde')), u: x.d.u[1] < 30 && Math.abs(x.d.y[1]) > 30 ? uzakla(x.d.y) : x.d.uzakOnde ? RAHAT_U : x.d.u } }));
  for (const t of anlar) { const sonra = sonuncu(p.duruslar, t + CIKAR).d; p.duruslar = p.duruslar.map((x) => (x.ms >= t && x.ms < t + CIKAR ? { ...x, d: { ...x.d, y: ARKADA } } : x)); if (!p.duruslar.some((x) => x.ms === t + CIKAR)) { p.duruslar.push({ ms: t + CIKAR, d: sonra }); sirala(); } }
  // Ayakta dururken ağırlık arada bir öbür bacağa geçer: önce iki söz arasında, yoksa bir el hareketiyle birlikte, o da yoksa 1,7-2,8 saniyede bir. Yürürken geçmez
  const sonAn = Math.max(l.at(-1)!.ms, ses?.parcalar.at(-1)?.[1] ?? 0) + 60_000, aralar = (ses?.parcalar ?? []).flatMap(([, b], i, o) => ((o[i + 1]?.[0] ?? Infinity) - b > 350 ? [b + 60] : [])); let son = -400, taraf = 1;
  for (let no = 0; son < sonAn; no++) {
    const ilk = (o: number[], enAz: number) => o.find((x) => x >= son + enAz && x <= son + 2800) ?? Infinity, t = Math.min(ilk(aralar, 900), ilk(p.duruslar.map((d) => d.ms), 1500), son + 1700 + 1100 * tohum(no * 19 + 3)), y = p.yollar.find((y) => t > y.bas - 400 && t < y.bas + y.w.sure + 250);
    if (y) { p.agirlik.push({ ms: Math.max(y.bas - 250, son + 1), deger: 0 }); son = y.bas + y.w.sure - 600; continue; } p.agirlik.push({ ms: t, deger: taraf * (0.7 + 0.4 * tohum(no * 23 + 8)) }); taraf = -taraf; son = t;
  }
  for (const [i, [, b]] of (ses?.parcalar ?? []).entries()) { const s = ses!.parcalar[i + 1]?.[0] ?? b + 900; if (s - b < 200) continue; p.araBas.push({ ms: b + 40, deger: tohum(i * 29 + 4) > 0.45 ? 5 : -4 }, { ms: s - 90, deger: 0 }); }
  return p;
}
const SESSIZ = {}, planAl = (k: Kukla, rol: Rol, ses: KuklaSesi | null, a: KuklaAyari): Plan => { const iz = `${a.hiz}/${a.elHareketi}/${a.canlilik >= DURGUN}/${k.boy}`; let s = planlar.get(rol); if (!s) planlar.set(rol, (s = new WeakMap())); let m = s.get(ses ?? SESSIZ); if (!m) s.set(ses ?? SESSIZ, (m = new Map())); let p = m.get(iz); if (!p) m.set(iz, (p = planKur(k, rol, ses, a))); return p; };
const sonuncu = <T extends { ms: number }>(l: readonly T[], ms: number): T => { let i = 0; while (i + 1 < l.length && l[i + 1]!.ms <= ms) i++; return l[i]!; };

const KIRPMA = 130;
/** Karakterin öbür yana döndüğü anlar. */
const donusler = (p: Plan): number[] => p.yerler.flatMap((y, i) => (i && y.yon !== p.yerler[i - 1]!.yon ? [y.ms] : []));
/** Gözlerin kapandığı an: 2-4,5 saniyede bir, düzensiz. Duygu değişirken ve dönerken de kırpılır. */
function kirpikMi(p: Plan, ms: number): boolean {
  if ([...p.duygular.slice(1).map((d) => d.ms), ...donusler(p)].some((t) => ms >= t - KIRPMA * 0.6 && ms < t + KIRPMA * 0.4)) return true; let t = 900; for (let i = 0; t <= ms; i++) { if (ms < t + KIRPMA) return true; if (i % 5 === 3 && ms >= t + 260 && ms < t + 260 + KIRPMA) return true; t += 2000 + 2500 * tohum(i * 13 + 5); } return false;
}

/** Elin söz arasındaki hâli: kalkık kol yarıya iner, işaret eden el açılır. */
const gevset = (d: Durus): Durus => { const kol = <E extends string>(k: Kol<E>): Kol<E | 'rahat'> => (Math.abs(k[1]) < 30 ? k : [k[0] * 0.7, k[1] * 0.72, k[2] * 0.5, k[3] === 'isaret' ? 'rahat' : k[3]]); return { ...d, y: kol(d.y), u: kol(d.u), govde: (d.govde ?? 0) * 0.3, bas: (d.bas ?? 0) * 0.3 }; };

export function kuklaPozu(k: Kukla, rol: Rol, ses: KuklaSesi | null, ms: number, ayar: KuklaAyari = DOGAL): Poz {
  const p = planAl(k, rol, ses, ayar), sn = ms / 1000, canli = ayar.canlilik / 50, elK = ara(0.55, 1.45, ayar.elHareketi / 100), basK = ayar.basHareketi / 50, l = p.duruslar, dizi = (al: (d: Durus) => number): Basamak[] => l.map((x) => ({ ms: x.ms, deger: al(x.d), ...(x.hiz && { hiz: x.hiz }) }));
  const yer = sonuncu(p.yerler, ms), yol = p.yollar.find((y) => ms >= y.bas && ms < y.bas + y.w.sure), hizK = ara(0.8, 1.2, ayar.hiz / 100), olcu = p.bacak / 980;
  const duygu = sonuncu(p.duygular, ms), duyguT = (ms - duygu.ms) / 1000, tavir = (al: (t: (typeof TAVIR)['sakin']) => number, f = 2.4, s = 0.7, gec = 0) => izle(p.duygular.map((x) => ({ ms: x.ms, deger: al(TAVIR[x.duygu]) })), ms, f * hizK, s, gec);
  // Yürüyüş: ayakların yeri başlangıç noktasına göredir, köke çevrilir
  let x = yer.x, guc = 0, yakin = basiliBilek(k.yakinBacak, p.yakinYer, 0), uzak = basiliBilek(k.uzakBacak, p.uzakYer, 0), s = salinim(0, 0);
  if (yol) { const y = yuruyusAni(yol.w, k.yakinBacak, k.uzakBacak, ms - yol.bas, olcu); x = yol.x0 + yol.yon * y.u; guc = y.guc; yakin = { ...y.yakin, x: y.yakin.x - y.u }; uzak = { ...y.uzak, x: y.uzak.x - y.u }; s = salinim(y.faz, guc, canli); }

  // Kollar: omuz önce, dirsek ve bilek biraz sonra gider; vurguda ön kol bir kez iner kalkar
  const vurgu = ses ? ses.vurgular.reduce((m, v) => m + vurus((ms - v + 60) / 1000, 0.1, 0.32), 0) : 0, /** kolun vurguda inişi; gövdeninkinden yumuşaktır */ kolVurgu = ses ? ses.vurgular.reduce((m, v) => m + vurus((ms - v + 110) / 1000, 0.18, 0.42), 0) : 0, konus = ses ? ses.guc(ms) : 0, sars = tavir((t) => t.sars, 3, 1), gulme = sars * Math.sin(2 * Math.PI * 4.6 * sn), kolAc = tavir((t) => t.kol, 2.6, 0.55);
  // Poz tutuldukça el yavaşça gezinir; yeni harekete geçerken gezinme 0,3 saniyede söner
  let tutma = 0; for (let i = l.length - 1; i >= 0; i--) { if (l[i]!.ms > ms) continue; const sonra = l[i + 1] ? (ms - l[i + 1]!.ms) / 1000 : -1; if (sonra > 0.3) break; tutma += yumusak(0.2, 0.9, (Math.min(ms, l[i + 1]?.ms ?? ms) - l[i]!.ms) / 1000) * (1 - yumusak(0, 0.3, sonra)); } tutma = Math.min(1, tutma) * canli * (1 - guc);
  const kol = <E extends string>(al: (d: Durus) => Kol<E>, dogru: (el: E, aci: number) => { el: E; ayna: boolean }, y: { omuz: number; dirsek: number; bilek: number }, no: number): KolPozu<E> => {
    const simdi = al((l.findLast((x) => x.ms + 95 / (x.hiz ?? 1) <= ms) ?? l[0]!).d), kalkik = yumusak(18, 46, Math.abs(izle(dizi((d) => al(d)[1]), ms, 2.3 * hizK, 0.74, 40)));
    return { omuz: izle(dizi((d) => al(d)[0]), ms, 2.1 * hizK, 0.78) + y.omuz + kolAc * (no ? 1 : -1) * (1 - 0.7 * kalkik) + tutma * (1.8 + 1.6 * kalkik) * gezin(sn, 10 + no) + kalkik * tutma * -2.5 + gulme * 1.5,
      dirsek: izle(dizi((d) => al(d)[1]), ms, 2.3 * hizK, 0.72, 40) + y.dirsek + Math.abs(kolAc) * 0.6 + tutma * (2.6 + 4.4 * kalkik) * gezin(sn, 20 + no) - kalkik * kolVurgu * 8 * elK + kalkik * konus * 4 * elK, bilek: izle(dizi((d) => al(d)[2]), ms, 2.6 * hizK, 0.6, 85) + y.bilek + tutma * (3.5 + 5.5 * kalkik) * gezin(sn * 1.15, 30 + no) - kalkik * kolVurgu * 5 * elK, ...dogru(simdi[3], simdi[0] + simdi[1]) };
  };
  const el = p.elde.findLast((e) => ms >= e.bas && ms < e.son + CIKAR), tasiyor = !!el && ms >= el.bas + CIKAR * 0.8 && ms < el.son + CIKAR * 0.8;
  // Eşya ele gelene kadar kol taşımaya geçmiş olur, eşya gidince yavaşça boşa döner
  const tasima = p.elde.reduce((m, e) => Math.max(m, yumusak(0, CIKAR * 0.8, ms - e.bas) * (1 - yumusak(CIKAR * 0.8, CIKAR * 1.6, ms - e.son))), 0);
  const yk = kol((d) => d.y, yakinEl, { omuz: s.yakin.omuz * ara(1, 0.15, tasima), dirsek: s.yakin.dirsek * ara(1, 0.15, tasima), bilek: s.yakin.bilek * (1 - tasima) }, 0), uzakK = kol((d) => d.u, uzakEl, s.uzak, 1);
  for (const e of p.salla) if (ms > e.bas) { const uk = uzakK, g = yumusak(0.32, 0.6, (ms - e.bas) / 1000) * (1 - yumusak(-0.12, 0.05, (ms - e.son) / 1000)), d = Math.sin(2 * Math.PI * 1.9 * ((ms - e.bas) / 1000 - 0.35)); uk.dirsek += g * SALLAMA * d * ara(0.7, 1.2, ayar.elHareketi / 100); uk.bilek += g * 13 * Math.sin(2 * Math.PI * 1.9 * ((ms - e.bas) / 1000 - 0.43)); }

  // Zıplama: çömelir, havalanır, iner ve bir kez yaylanır
  let zipla = 0, cok = 0; for (const z of p.ziplar) { const t = ms - z, r = (t - ZIPLA.cok) / ZIPLA.hava; cok += zipCokmesi(t); if (r >= 0 && r < 1) zipla = k.boy * 0.13 * canli * 4 * r * (1 - r); }
  // Dönerken dizler bir kez kırılır; resim bu sırada yön değiştirir
  for (const t of donusler(p)) { const u = (ms - t + 150) / 400; if (u > 0 && u < 1) cok += 0.022 * Math.sin(Math.PI * u) ** 2; }
  // Yürüyüş bitince ağırlık bir kez iner; şaşırınca karakter hafifçe sıçrar
  for (const y of p.yollar) { const t = (ms - y.bas - y.w.sure) / 1000 + 0.12; if (t > 0 && t < 1.2) cok += 0.016 * canli * Math.exp(-t * 6) * Math.sin(t * 15); }
  const sicra = duygu.duygu === 'saskin' && p.duygular[0] !== duygu ? vurus(duyguT, 0.07, 0.2) : 0; zipla += sicra * k.boy * 0.022 * canli; const nefes = Math.sin(2 * Math.PI * sn * 0.27), agirlik = izle(p.agirlik, ms, 0.95, 0.85) * canli * (1 - guc), gecisT = (ms - sonuncu(p.agirlik, ms).ms) / 1000, gecis = p.agirlik[0] === sonuncu(p.agirlik, ms) ? 0 : vurus(gecisT, 0.24, 0.45) * canli * (1 - guc);
  // Vurguda omuz ve göğüs öne gelir, baş 70 ms sonra izler
  const canliV = Math.min(1, canli), basVurgu = (ses ? ses.vurgular.reduce((m, v) => m + vurus((ms - v - 10) / 1000, 0.12, 0.36), 0) : 0) * canliV;
  cok += izle(dizi((d) => d.coks ?? 0), ms, 2, 0.8) + tavir((t) => t.coks, 2, 0.8) + 0.0016 * nefes + 0.0022 * Math.abs(agirlik) + 0.005 * gecis + 0.004 * sars * (1 + Math.sin(2 * Math.PI * 4.6 * sn + 0.6)); const pop = p.duygular[0] !== duygu ? yayla(duyguT, 5, 0.42) - 1 : 0;
  const gulT = (ms - (p.duygular.findLast((x) => x.duygu === 'kahkaha' && x.ms <= ms)?.ms ?? ms)) / 1000;
  const govde = izle(dizi((d) => d.govde ?? 0), ms, 1.7 * hizK, 0.8) + s.govde + tavir((t) => t.govde, 2, 0.72) - 2.1 * agirlik + 0.5 * nefes + konus * 0.8 * canli + vurgu * 2.2 * canliV + gulme * 1.6 + sars * canli * (6 - 10 * Math.cos(2 * Math.PI * 0.55 * gulT));
  const bas = izle(dizi((d) => d.bas ?? 0), ms, 2.2 * hizK, 0.7, 60) * basK + s.bas * basK + tavir((t) => t.bas, 2.5, 0.65, 40) + (2.4 * canli * gezin(sn * 0.8, 50) + (ses ? 1 : 0) * 2.4 * konus * salin(sn * 1.7, 60) + 5.5 * basVurgu + 1.1 * izle(p.araBas, ms, 1.5, 0.85) * canliV) * basK * 0.8 - 0.4 * nefes + gulme * 1.6 - govde * 0.35;
  // Kaş, vurguların yarısında ve bir şey gösterirken kalkar
  const kas = Math.min(1, (ses ? ses.vurgular.reduce((m, v, i) => m + (tohum(i * 31 + 9) > 0.4 ? vurus((ms - v + 90) / 1000, 0.09, 0.42) : 0), 0) : 0) + izle(p.eylemler.map((e) => ({ ms: e.ms, deger: e.eylem === 'tut' || e.eylem === 'goster' ? 0.7 : 0 })), ms, 3, 0.8)) * (duygu.duygu === 'sakin' || duygu.duygu === 'gulumse' ? 1 : 0.4);
  const konusuyor = ses?.parcalar.some(([a, b]) => ms >= a && ms < b) ?? false, sekil = konusuyor ? ses!.sekil(ms) : 'kapali';
  return {
    x, yon: yol?.yon ?? yer.yon, kalcaX: s.kalcaX + agirlik * p.bacak * 0.027 + izle(dizi((d) => ((d.govde ?? 0) > 20 ? -p.bacak * 0.09 : 0)), ms, 1.7, 0.8), kalcaY: s.kalcaY * olcu + cok * k.boy, govde, bas, basEsne: 1 + 0.05 * pop * canli, esne: 1 + 0.005 * nefes + s.esne + 0.006 * vurgu - cok * 0.25, zipla, omuzKalk: izle(dizi((d) => d.omuz ?? 0), ms, 2.6, 0.65) + tavir((t) => t.omuz, 2.4, 0.7) + 0.1 * nefes + 0.4 * vurgu * canliV + 0.25 * sars * (1 + Math.sin(2 * Math.PI * 4.6 * sn)),
    yakinKol: yk, uzakKol: uzakK, uzakOnde: !!sonuncu(l, ms - 60).d.uzakOnde, yakin, uzak, duygu: duygu.duygu, sekil, konus: konusuyor, kirpik: kirpikMi(p, ms), kas, elde: tasiyor ? 'yakin' : null, tasima,
  };
}
/** Ayaktaki kalçanın yerden yüksekliği. */
export const kalcaYuksekligi = (k: Kukla): number => Math.max(...[k.yakinBacak, k.uzakBacak].map((b) => (kemik(b)[0] + kemik(b)[1]) * 0.996)) + k.yakinBacak.taban;
