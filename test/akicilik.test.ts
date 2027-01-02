/** Akıcılık: karakterin eli ve boynu hiçbir anda bir yerden öbürüne atlamaz, konuşurken kol fırlamaz. Atlama, çok kısa bir sürede kalan farktır; hızlı ama sürekli hareket atlama sayılmaz. */
import { describe, expect, it } from 'vitest';
import { dirsegiKir } from '../src/cekim/sahne-ciz.ts';
import { iskelet } from '../src/kukla/ciz.ts';
import { otur } from '../src/kukla/otur.ts';
import { kuklaPozu } from '../src/kukla/poz.ts';
import { EYLEMLER, type Kukla, type KuklaSesi, type Nokta, type Poz, type Rol } from '../src/kukla/tur.ts';
import { kulagaTut } from '../src/kukla/tutus.ts';

const resim = {} as CanvasImageSource, kol = { resim, en: 100, boy: 610, kok: [50, 50], orta: [50, 235], uc: [50, 410] }, bacak = { resim, en: 110, boy: 740, kok: [55, 50], orta: [55, 340], uc: [55, 630], topuk: -30, burun: 90, taban: 40 };
const KUKLA = { govde: { resim, on: null, en: 260, boy: 500, boyun: [130, 10], omuzYakin: [60, 70], omuzUzak: [190, 70], kalcaYakin: [110, 440], kalcaUzak: [150, 440] }, kollar: { rahat: kol, sun: kol, kavra: kol }, uzakKollar: { rahat: kol, sun: kol }, yakinBacak: bacak, uzakBacak: bacak, baslar: new Map([['sakin', { resim, en: 512, boy: 512, boyun: [250, 480], cene: 440, ceneUcu: [60, -90], onu: [110, -100], agizlar: {}, goz: { resim, x: 190, y: 250 }, kas: { y: 210, goz: 270 } }]]), basOlcek: 0.8, boy: 1400 } as unknown as Kukla;
const B = KUKLA.boy, noktalar = (z: Poz): Nokta[] => { const i = iskelet(KUKLA, z); return [i.yakinKol.el.yer, i.uzakKol.el.yer, i.boyun].map(([x, y]) => [z.x + z.yon * x, y - z.zipla]); }, fark = (a: readonly Nokta[], b: readonly Nokta[]) => Math.max(...a.map((p, n) => Math.hypot(p[0] - b[n]![0], p[1] - b[n]![1]))) / B;
/** En büyük atlama, boyun oranı. Kareler arasındaki büyük fark yarılanarak 0,25 ms'ye kadar daraltılır. */
function atlama(poz: (ms: number) => Poz, son: number): { en: number; ms: number } {
  const al = (ms: number) => { const z = poz(ms); return { yon: z.yon, n: noktalar(z) }; }; let once = al(0), en = 0, yer = 0;
  for (let ms = 40; ms <= son; ms += 40) { const simdi = al(ms); if (simdi.yon === once.yon && fark(once.n, simdi.n) > 0.02) { let a = ms - 40, b = ms, x = once, y = simdi; while (b - a > 0.25) { const o = (a + b) / 2, m = al(o); if (fark(x.n, m.n) > fark(m.n, y.n)) { b = o; y = m; } else { a = o; x = m; } } const f = fark(x.n, y.n); if (f > en) { en = f; yer = a; } } once = simdi; }
  return { en, ms: yer };
}
const SINIR = 0.012, rolu = (a: (typeof EYLEMLER)[number], b: (typeof EYLEMLER)[number], elde: readonly [boolean, boolean]): Rol => [{ ms: 0, eylem: a, elde: elde[0], ...(a === 'yuru' && { x: 60 }) }, { ms: 1200, eylem: b, elde: elde[1], ...(b === 'yuru' && { x: 140 }) }, { ms: 2400, eylem: 'dur' }];
/** a hareketinden öbürlerine geçişlerde atlayanlar. Her ilk hareket ayrı testtir; hepsi tek testte yavaş bilgisayarda süreyi aşıyordu. */
const atlayan = (a: (typeof EYLEMLER)[number], poz: (rol: Rol) => (ms: number) => Poz): string[] => EYLEMLER.flatMap((b) => ([[false, false], [false, true], [true, false]] as const).flatMap((elde) => { const s = atlama(poz(rolu(a, b, elde)), 3200); return s.en > SINIR ? [`${a} > ${b} ${elde.join('/')} @${Math.round(s.ms)}: ${s.en.toFixed(3)}`] : []; }));

describe('akıcılık', () => {
  it.each(EYLEMLER)('ayakta, %s: öbür harekete geçerken el ve boyun atlamaz', (a) => { expect(atlayan(a, (rol) => (ms) => kuklaPozu(KUKLA, rol, null, ms))).toEqual([]); });
  it.each(EYLEMLER)('otururken, %s: el uyluğun ucundan geçerken ve eşya alınıp bırakılırken atlamaz', (a) => { expect(atlayan(a, (rol) => (ms) => otur(KUKLA, kuklaPozu(KUKLA, rol, null, ms), { y: 0.2 * B }))).toEqual([]); });
  it('konuşurken kol fırlamaz: her vurguda poz değişmez, el saniyede yaklaşık bir boydan fazla yol almaz', () => {
    const ses: KuklaSesi = { sekil: () => 'kapali', guc: () => 0.5, vurgular: Array.from({ length: 24 }, (_, i) => 400 + i * 650), parcalar: [[200, 7000], [7500, 16000]] }, rol: Rol = [{ ms: 0, eylem: 'anlat' }]; const hizlar: number[] = []; let once = noktalar(kuklaPozu(KUKLA, rol, ses, 0));
    for (let ms = 10; ms <= 16000; ms += 10) { const n = noktalar(kuklaPozu(KUKLA, rol, ses, ms)); hizlar.push(fark(once, n) * 100); once = n; } hizlar.sort((a, b) => a - b); expect(hizlar[Math.floor(hizlar.length * 0.98)]!).toBeLessThan(1.1); expect(hizlar.at(-1)!).toBeLessThan(1.6);
  });
  it('bağlı kol çözülürken dirsek geriye büküklükten düze bir anda geçmez', () => { for (const dirsek of [-110, -40, 0, 30]) { let once = dirsegiKir({ omuz: 20, dirsek }); for (let omuz = 20; omuz <= 70; omuz += 0.1) { const a = dirsegiKir({ omuz, dirsek }); expect(Math.abs(a.dirsek - once.dirsek)).toBeLessThan(1); once = a; } } });
});

describe('telefon kulakta', () => {
  const elde = kuklaPozu(KUKLA, [{ ms: 0, elde: true }], null, 1500), kulakta = (bas: number) => kulagaTut(KUKLA, { ...elde, bas }, 1);
  it('el yüzün yanına gelir, dirsek aşağıda kalır; başlamadan poz değişmez', () => {
    expect(kulagaTut(KUKLA, elde, 0)).toBe(elde); const i = iskelet(KUKLA, kulakta(0)), [x, y] = i.yakinKol.el.yer, goz = i.boyun[1] + 0.8 * (270 - 480), cene = i.boyun[1] - 0.8 * 90;
    expect(y).toBeGreaterThan(goz - 0.03 * B); expect(y).toBeLessThan(cene + 0.03 * B); expect(x).toBeLessThan(i.boyun[0] + 0.02 * B); expect(i.yakinKol.el.bilek[1]).toBeGreaterThan(y);
  });
  it('baş eğilince el onunla gelir ve hiçbir açıda atlamaz', () => { let once = noktalar(kulakta(-25)); const ilk = once; for (let bas = -25; bas <= 25; bas += 0.1) { const n = noktalar(kulakta(bas)); expect(fark(once, n)).toBeLessThan(0.002); once = n; } expect(fark(ilk, once)).toBeGreaterThan(0.03); });
});
