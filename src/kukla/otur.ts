/** Oturma: karakter oturağın önünde durur, ayakları yerinden oynamadan kalçasını geriye ve aşağı indirir. Ölçüler kukla birimindedir: x karakterin baktığı yöne artı, (0,0) kökün yerdeki noktasıdır. */
import { ara, kis, yumusak } from '../sahne/zaman.ts';
import { iskelet } from './ciz.ts';
import { BILEK } from './el.ts';
import { kalcaYuksekligi, kuklaPozu } from './poz.ts';
import type { Kukla, Poz, Yan } from './tur.ts';
import { avuc, coz, git, kemik, RAD, YERDE } from './uzuv.ts';

/** y: üst yüzün yerden yüksekliği, en: üst yüzün eni. */
export interface Oturak { y: number; en: number }
/** Uyluğun yataydan yukarı açısı. rahat: baldır dik kalırken diz en çok bu kadar kalkar; daha alçak oturakta ayaklar öne uzanır. enDik ve enYatik: oturağın en alçak ve en yüksek hâli. */
const UYLUK = { rahat: 18, enDik: 32, enYatik: -40 };
/** Kalçanın altındaki kalınlığın oturağın üstünde kalan payı, inerken gövdenin öne eğimi ve oturunca gövdenin açısı. */
const GOMULME = 0.88, EGIM = 30, DIK = -1;
/** alt ve ust: bacak yatayken eksenden uyluğun altına ve üstüne kalınlık. dip: yere otururken kalçanın yüksekliği. ayak: iki bileğin ortası. */
interface Olcu { l1: number; l2: number; taban: number; alt: number; ust: number; dip: number; ayak: number }
const olculer = new WeakMap<Kukla, Olcu>();
function olc(k: Kukla): Olcu {
  let o = olculer.get(k); if (o) return o; const b = k.yakinBacak, [l1, l2] = kemik(b), z = kuklaPozu(k, [{ ms: 0 }], null, 0);
  olculer.set(k, (o = { l1, l2, taban: b.taban, alt: b.uyluk?.[0] ?? b.kok[0], ust: b.uyluk?.[1] ?? b.en - b.kok[0], dip: b.uyluk?.[2] ?? b.kok[0], ayak: (z.yakin.x + z.uzak.x) / 2 })); return o;
}
/** Bu yükseklikte oturunca: kalçanın yüksekliği, uyluğun yataydan ve baldırın dikeyden açısı, kalçanın ayağın ne kadar arkasında kaldığı. alcak: 0 rahat oturak, 1 yer. */
function durus(k: Kukla, y: number): { H: number; uyluk: number; baldir: number; geri: number; alcak: number } {
  const { l1, l2, taban, alt, dip } = olc(k), sinir = taban + l2 - l1 * Math.sin(UYLUK.rahat * RAD) - alt * GOMULME, alcak = 1 - kis(y / Math.max(1, sinir), 0, 1), H = y + ara(alt * GOMULME, dip, alcak), uyluk = alcak ? ara(UYLUK.rahat, YERDE, alcak) : Math.asin(kis((taban + l2 - H) / l1, -1, 1)) / RAD;
  const baldir = Math.acos(kis((H + l1 * Math.sin(uyluk * RAD) - taban) / l2, 0.2, 1)) / RAD; return { H, uyluk, baldir, geri: l1 * Math.cos(uyluk * RAD) + l2 * Math.sin(baldir * RAD), alcak };
}
/** Oturulabilen üst yüz yüksekliği, karakterin boyuna oranla. Daha alçağı yere oturmaktır, daha yükseğinde ayaklar yere yetmez. */
export function oturakUygun(k: Kukla): { enAz: number; enCok: number } {
  const { l1, l2, taban, alt } = olc(k); let a = 0, b = taban + l2; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (durus(k, m).uyluk > UYLUK.enDik) a = m; else b = m; } return { enAz: b / k.boy, enCok: (taban + l2 - l1 * Math.sin(UYLUK.enYatik * RAD) - alt * GOMULME) / k.boy };
}
/** 'oturak': üstüne oturulur. 'yer': o kadar alçak ki yere oturulur. 'yuksek': ayaklar yere yetmez, oturulmaz. */
export function oturmaTuru(k: Kukla, y: number): 'oturak' | 'yer' | 'yuksek' { const { enAz, enCok } = oturakUygun(k); return y > enCok * k.boy + 0.5 ? 'yuksek' : y < enAz * k.boy ? 'yer' : 'oturak'; }
/** Karakterin kökünden oturağın ortasına uzaklık. Eksidir, oturak karakterin arkasındadır. Geniş oturağın ön kısmına oturulur, dar tabure kalçanın altına gelir. */
export function oturakX(k: Kukla, { y, en }: Oturak): number {
  const { alt, ayak, taban } = olc(k), d = durus(k, y), on = ayak - Math.max(0, y - taban) * Math.tan(d.baldir * RAD) - alt * 0.75; return Math.min(on - en / 2, ayak - d.geri + en * 0.1);
}
/** Sarkan eli uyluğun üstüne, alçakta dizin üstüne koyar; konuşurken inen eli de uyluğun üstünde tutar. */
function eliKoy(k: Kukla, z: Poz, yan: Yan, w: number, alcak: number): Poz {
  const ad = `${yan}Kol` as const, a = z[ad], i = iskelet(k, z), { u, kok, el } = i[ad], b = i[`${yan}Bacak`], [l1, l2] = kemik(u), aci = b.aci[0], diz = git(b.kok, aci, kemik(k[`${yan}Bacak`])[0]), kalin = (olc(k).ust + 0.006 * k.boy) * ara(1 / Math.max(0.5, Math.sin(aci * RAD)), 0.8, alcak);
  /** Uyluğun üst çizgisi. */ const oran = (x: number): number => (x - b.kok[0]) / Math.max(1, diz[0] - b.kok[0]), yuzey = (x: number): number => ara(b.kok[1], diz[1], kis(oran(x), 0, 1)) - kalin;
  /** Uyluğun altında kalan eli üstüne çıkarır. Kalçanın arkasında ve dizin önünde etkisi azalarak biter; el uyluğun ucundan geçerken sıçramaz. */ const ustunde = (x: number, y: number): number => y - Math.max(0, y - yuzey(x)) * yumusak(-0.25, 0, oran(x)) * (1 - yumusak(1, 1.25, oran(x)));
  const sarkan = (yan === 'yakin' ? 1 - (z.tasima ?? 0) : 1) * yumusak(0.66, 0.9, (el.yer[1] - kok[1]) / (l1 + l2 + avuc(u))), dx = ara(b.kok[0], diz[0], ara(yan === 'yakin' ? 0.6 : 0.72, 0.95, alcak)), x = ara(el.yer[0], dx, sarkan), y = ustunde(x, ara(el.yer[1], yuzey(dx), sarkan)), /* dirseği geriye bükük duran bağlı kol çözülene kadar yerinde kalır */ q = w * yumusak(-60, 10, a.dirsek) * yumusak(0, 0.03 * k.boy, Math.hypot(x - el.yer[0], y - el.yer[1])); if (q <= 0) return z;
  let yon = ara(el.aci, ara(kis(aci - 14, 60, 100), 72, alcak), sarkan), s = { ust: 0, alt: 0 }; for (let n = 0; n < 4; n++) { s = coz(kok, git([x, y], yon, -avuc(u)), l1, l2, -1); yon = kis(yon, s.alt - BILEK, s.alt + BILEK); }
  return { ...z, [ad]: { ...a, omuz: ara(a.omuz, s.ust + z.govde, q), dirsek: ara(a.dirsek, s.alt - s.ust, q), bilek: ara(a.bilek, yon - s.alt, q) } };
}
/** Oturur (w 1) ve kalkar (w 0). y: oturağın üst yüzü; 0 ise yere oturur. Konuşma, baş ve el hareketleri z'den gelir, otururken de sürer. Kollara dokunan öbür duruşlardan önce çağrılır. */
export function otur(k: Kukla, z: Poz, { y = 0, w = 1 }: { y?: number; w?: number } = {}): Poz {
  if (w <= 0) return z; const d = durus(k, y), t = Math.min(1, w), egim = EGIM * (0.5 - 0.5 * Math.cos(2 * Math.PI * t));
  // Önce kalça geriye gider, sonra iner; gövde dengeyi korumak için öne eğilir ve oturunca doğrulur
  const p: Poz = { ...z, yerde: d.alcak > 0.5 ? yumusak(0.55, 1, t) : 0, kalcaX: ara(z.kalcaX, olc(k).ayak - d.geri, 1 - (1 - t) ** 1.6), kalcaY: ara(z.kalcaY, kalcaYuksekligi(k) - d.H, t ** 1.25), govde: ara(z.govde, DIK + z.govde * 0.35, t) + egim, bas: z.bas - egim * 0.7 };
  return eliKoy(k, eliKoy(k, p, 'yakin', t, d.alcak), 'uzak', t, d.alcak);
}
