/** Eşya tutan kolun duruşları. Kol serbest bir noktaya uzanmaz: üst kol gövdenin yanından iner, dirsek kaburganın yanında kalır, eşyayı ön kol kaldırır. */
import { ara, kis } from '../sahne/zaman.ts';
import { iskelet, kavrananYer } from './ciz.ts';
import { BILEK, type KolAcisi, kolSinirla, TUTUS_ACISI } from './el.ts';
import { kuklaPozu } from './poz.ts';
import type { Kukla, Nokta, Poz, Rol, Tutus, Yan } from './tur.ts';
import { avuc, coz, git, kemik } from './uzuv.ts';

/** Tutulan eşyanın kukla birimindeki ölçüsü. ustu: tutulan yerden tepesine. */
export interface TutulanOlcu { en: number; ustu: number }
type KolAdi = 'yakinKol' | 'uzakKol';

/** Uzak el eşya taşıyabilir mi? Avucu yukarı bakan eli çizilmemişse taşıyamaz. */
export const uzakTutar = (k: Kukla): boolean => !!k.uzakKollar.sun?.tasir;
/** Kolu açılarına getirir. w: 0 kendi pozunda, 1 yeni açıda. */
function kolaVer(z: Poz, yan: Yan, omuz: number, dirsek: number, el: number, w: number): Poz {
  const ad: KolAdi = `${yan}Kol`, a = z[ad], [o, d] = kolSinirla(omuz, dirsek), bilek = kis(el - (o - z.govde + d), -BILEK, BILEK), tut = w > 0.4; return { ...z, [ad]: { omuz: ara(a.omuz, o, w), dirsek: ara(a.dirsek, d, w), bilek: ara(a.bilek, bilek, w), el: tut ? (yan === 'yakin' ? 'kavra' : 'sun') : a.el, ayna: tut ? false : a.ayna } };
}
/** Gösterirken sırayla denenen açılar: önce üst kol dışarı açılır, yetmezse ön kol iner. */
const DENE = Array.from({ length: 12 }, (_, i) => [34, 38, 42].map((o) => [o, 106 - 2 * i] as const)).flat();
/** Yüzün önü ve altı, kukla biriminde. */
function yuzKutusu(k: Kukla, z: Poz): { on: number; alt: number } {
  const b = k.baslar.get('sakin'), { boyun } = iskelet(k, z), a = ((z.govde + z.bas) * Math.PI) / 180, s = k.basOlcek, yer = ([x, y]: Nokta): Nokta => [boyun[0] + s * (x * Math.cos(a) - y * Math.sin(a)), boyun[1] + s * (x * Math.sin(a) + y * Math.cos(a))], u = yer(b.onu), c = yer(b.ceneUcu); return { on: Math.max(u[0], c[0]), alt: Math.max(u[1], c[1]) };
}
const gosterilen = new WeakMap<Kukla, Map<string, readonly [omuz: number, dirsek: number]>>(), DURAN: Rol = [{ ms: 0 }];
/** Gösterirken üst kolun ve dirseğin açısı. Eşya yüzün önüne gelmez: üst kol dışarı açılır, sığmazsa ön kol iner. Ayakta duran karaktere göre bir kez bulunur; baş kıpırdayınca el yerinde kalır. */
export function gosterAcisi(k: Kukla, esya: TutulanOlcu = { en: 0.055 * k.boy, ustu: 0.11 * k.boy }, yan: Yan = 'yakin'): readonly [omuz: number, dirsek: number] {
  let m = gosterilen.get(k); if (!m) gosterilen.set(k, (m = new Map())); const iz = `${yan}/${Math.round(esya.en)}/${Math.round(esya.ustu)}`, eski = m.get(iz); if (eski) return eski;
  const z = kuklaPozu(k, DURAN, null, 0), f = yuzKutusu(k, z), PAY = 0.025 * k.boy, sigar = ([o, d]: readonly [number, number]) => { const { el } = iskelet(k, kolaVer(z, yan, o, d, TUTUS_ACISI.goster.el, 1))[`${yan}Kol`], [x, y] = yan === 'uzak' ? el.yer : kavrananYer(el, esya.en); return x - esya.en / 2 > f.on + PAY || y - esya.ustu > f.alt + PAY; }, s = DENE.find(sigar) ?? DENE.at(-1)!; m.set(iz, s); return s;
}
/** Adı verilen tutuş. w: 0 kendi pozunda, 1 tutuşta. Uzak el eşyayı avucunun üstünde taşır. */
export function tut(k: Kukla, z0: Poz, tutus: Tutus, { w = 1, el: yan = 'yakin', esya }: { w?: number; el?: Yan; esya?: TutulanOlcu } = {}): Poz {
  if (w <= 0) return z0; const t = TUTUS_ACISI[tutus], [omuz, dirsek] = tutus === 'goster' ? gosterAcisi(k, esya, yan) : [t.omuz, t.dirsek]; return kolaVer({ ...z0, govde: z0.govde + t.govde * w }, yan, omuz, dirsek, yan === 'uzak' ? 90 : t.el, w);
}
/** Kulağa giden elin yönü: parmaklar yukarı ve az geriye bakar. */
const KULAK_EL = 200;
/** Yakın eldeki küçük eşyayı yüzün yanına, kulakla ağzın arasına götürür; yakın göz açıkta kalır. Baş eğilince el onunla gelir. w: 0 kendi pozunda, 1 kulakta. */
export function kulagaTut(k: Kukla, z: Poz, w: number, en = 0.045 * k.boy): Poz {
  if (w <= 0) return z; const b = k.baslar.get('sakin')!, goz = (b.kas?.goz ?? b.cene - 0.4 * b.boy) - b.boyun[1], a = ((z.govde + z.bas) * Math.PI) / 180, s = k.basOlcek, x = Math.min(-0.12 * b.onu[0], b.goz ? b.goz.x - b.boyun[0] : 0), y = ara(goz, b.ceneUcu[1], 0.6), { boyun, yakinKol: { kok, el, u } } = iskelet(k, { ...z, yakinKol: { ...z.yakinKol, el: 'kavra' } }), yer: Nokta = [boyun[0] + s * (x * Math.cos(a) - y * Math.sin(a)), boyun[1] + s * (x * Math.sin(a) + y * Math.cos(a))], [l1, l2] = kemik(u), pay = el.on - Math.min(en / 2, el.on * 0.95);
  /* bilek sınırına yarım adımlarla yaklaşır; tam adımda iki çözüm arasında gidip gelir ve el titrer */ let yon = KULAK_EL, c = { ust: 0, alt: 0 }; for (let n = 0; n < 14; n++) { c = coz(kok, git(yer, yon, -pay), l1, l2, -1); if (c.ust < -90) c = { ust: c.ust + 360, alt: c.alt + 360 }; /* el omzun arkasına geçince açı ters dönmez */ yon = ara(yon, kis(KULAK_EL, c.alt - BILEK, c.alt + BILEK), 0.5); }
  const o = z.yakinKol; return { ...z, yakinKol: { omuz: ara(o.omuz, c.ust + z.govde, w), dirsek: ara(o.dirsek, c.alt - c.ust, w), bilek: ara(o.bilek, yon - c.alt, w), el: w > 0.4 ? 'kavra' : o.el, ayna: w > 0.4 ? false : o.ayna } };
}
/** Boştaki eli kendi dizinin üstüne koyar. */
function dizeDaya(k: Kukla, z: Poz, yan: Yan, w: number): Poz {
  if (w <= 0) return z; const i = iskelet(k, z), b = i[`${yan}Bacak`], kol = i[`${yan}Kol`], [l1, l2] = kemik(kol.u), diz = git(b.kok, b.aci[0], kemik(k[`${yan}Bacak`])[0]), s = coz(kol.kok, [diz[0], diz[1] - 0.05 * k.boy], l1, l2 + avuc(kol.u), -1), a = z[`${yan}Kol`]; return { ...z, [`${yan}Kol`]: { ...a, omuz: ara(a.omuz, s.ust + z.govde, w), dirsek: ara(a.dirsek, Math.min(150, s.alt - s.ust), w), bilek: ara(a.bilek, 0, w) } };
}
/** El yerdeyken kol sarkar. */
const ALMA: KolAcisi = { omuz: 64, dirsek: 10, el: 22, govde: 0 }; const EGIL = 58, COKME = 0.26;
/** Yerdeki veya alçaktaki noktaya iner: gövde öne eğilir, dizler bükülür, kol sınırında kalır. El noktanın yüksekliğine gelir; nokta uzaktaysa karakter önce yaklaşır, erisim ne kadar yaklaşacağını verir. */
export function yerdenAl(k: Kukla, z0: Poz, hedef: Nokta, w = 1, yan: Yan = 'yakin'): Poz {
  const obur: Yan = yan === 'yakin' ? 'uzak' : 'yakin', poz = (t: number, w: number): Poz => kolaVer(dizeDaya(k, { ...z0, govde: ara(z0.govde, Math.max(z0.govde, 6 + EGIL * t), w), bas: ara(z0.bas, z0.bas - 22 * t, w), kalcaY: z0.kalcaY + COKME * k.boy * t * w }, obur, w * t), yan, ALMA.omuz, ALMA.dirsek, ALMA.el, w); let a = 0, b = 1;
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (iskelet(k, poz(m, 1))[`${yan}Kol`].el.yer[1] < hedef[1]) a = m; else b = m; } return poz(b, w);
}
/** Yerden alırken elin karaktere göre x'i. Karakter, eşya burada kalacak yere yürür. */
export const erisim = (k: Kukla, z: Poz, y: number, yan: Yan = 'yakin'): number => iskelet(k, yerdenAl(k, z, [0, y], 1, yan))[`${yan}Kol`].el.yer[0];
