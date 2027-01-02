/** Sahne: yazılmayan şey değişmez, eşya ele gelir ve yerinde kalır, kamera konuşurken yakındadır, kağıdın dört gözü doğru kesilir. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { gozlereAyir } from '../src/cekim/kagit.ts';
import { agziKapanir, BEN_BOY, dinler, esyaSesleri, type EsyaAni, KUCAK, kucakBoyu, oyunKur, type Oyun, sahnePlani, yanOnay, yanSesi, yanSigdir, yanYurur, yolda, yuzKapatan } from '../src/cekim/sahne-plan.ts';
import { bosOlan, type Olan, type SahneMalzemesi } from '../src/cekim/sahne-tur.ts';
import { oturakOlc } from '../src/cekim/sahne-ciz.ts';
import { sahneUyarilari } from '../src/cekim/sahne-uyari.ts';
import { bosCekim, type CekimAyari, type Soz } from '../src/cekim/tur.ts';
import { ESYA_BOYU } from '../src/ajan/alan.ts';
import { oturakUygun } from '../src/kukla/otur.ts';
import type { Kukla } from '../src/kukla/tur.ts';
import { Taslaklar } from '../sunucu/taslak.ts';

const MALZEME: SahneMalzemesi = {
  mekanlar: { col: { resim: 'col.png', yer: 66, on: '' }, ev: { resim: 'ev.png', yer: 74, on: '' } },
  esyalar: { termos: { kagit: 'esya.png', sira: 1, acik: 2, boy: 22, buhar: true }, canta: { kagit: 'esya.png', sira: 4, acik: 0, boy: 30, buhar: false }, kapak: { kagit: 'esya.png', sira: 3, acik: 0, boy: 8, buhar: false } },
  yanlar: { uzun: { kagit: 'yan.png', sira: 1, boy: 92 } },
};
const olan = (o: Partial<Olan>): Olan => ({ ...bosOlan(), ...o }), cekim = (soz: string, o: Partial<CekimAyari> = {}, ...olanlar: Partial<Olan>[]): CekimAyari => ({ ...bosCekim(soz), ...o, olanlar: olanlar.map(olan) });
/** Her söz 400 ms, cümle sonunda 300 ms durak. */
function kur(...l: CekimAyari[]): { oyun: Oyun; sozler: Soz[]; plan: ReturnType<typeof sahnePlani> } {
  let t = 200; const sozler = l.flatMap((c) => c.soz.split(' ').map((soz): Soz => { const s = { soz, bas: t, son: t + 380 }; t += /[.?!]$/.test(soz) ? 700 : 400; return s; })), plan = sahnePlani(sozler, l, t + 800); return { plan, sozler, oyun: oyunKur(plan, MALZEME, { boy: 100, bacak: 45 }) };
}
const an = (sozler: Soz[], soz: string) => sozler.find((s) => s.soz.startsWith(soz))!.bas, sonAn = (o: Oyun, ad: string): EsyaAni => o.esyalar.get(ad)!.at(-1)!, kadrajlar = (o: Oyun) => o.kamera.map((k) => k.kadraj);

/** Çanta büyük eşyadır, iki kolla taşınır; agir verilirse hiç taşınmaz. */
function kucakla(agir: boolean, ...l: CekimAyari[]) { const { plan, sozler } = kur(...l); return { plan, sozler, oyun: oyunKur(plan, MALZEME, { boy: 100, bacak: 45, tasima: (ad) => (ad !== 'canta' ? 'el' : agir ? 'agir' : 'kucak'), kucakX: () => 150, yanYari: () => 90 }) }; }
/** Oturabileceği en yüksek eşya boyunun sinir kadarı olan karakter. */
function oturan(sinir = 0.223): Kukla { const b = { en: 110, boy: 740, kok: [55, 50], orta: [55, 340], uc: [55, 630], topuk: -30, burun: 90, taban: 40 }, kol = { en: 100, boy: 610, kok: [50, 50], orta: [50, 235], uc: [50, 410] }, k = { govde: { en: 260, boy: 500, boyun: [130, 10], omuzYakin: [60, 70], omuzUzak: [190, 70], kalcaYakin: [110, 440], kalcaUzak: [150, 440] }, kollar: { rahat: kol, sun: kol }, uzakKollar: { rahat: kol, sun: kol }, yakinBacak: b, uzakBacak: b, baslar: new Map([['sakin', { en: 512, boy: 512, boyun: [250, 480], cene: 400, ceneUcu: [60, -90], onu: [110, -100], agizlar: {}, goz: null, kas: null }]]), basOlcek: 0.8, boy: 1400 } as unknown as Kukla; return { ...k, boy: (oturakUygun(k).enCok * k.boy) / sinir }; }
const uyari = (o: Oyun) => sahneUyarilari(o).slice(1).map((x) => x.trim());

describe('yazıldığı gibi olmayan işler', () => {
  it('söze sığmayan işi, gecikmesini ve kendisini geciktiren işi söyler; sığan işte susar', () => {
    const { oyun } = kur(cekim('Ben geldim işte buraya abi.', {}, { kim: 'ben', yap: 'yuru', yer: 20 }), cekim('Şimdi gittim aldım. ', {}, { an: 'gittim', kim: 'ben', yap: 'yuru', yer: 90 }, { an: 'aldım.', esya: 'termos', nasil: 'cikar' })), [x] = uyari(oyun);
    expect(oyun.aksayan).toHaveLength(1); expect(oyun.aksayan[0]).toMatchObject({ no: 1, neden: 'sira', once: { is: { yap: 'yuru' } } }); expect(oyun.aksayan[0]!.gec).toBeGreaterThan(700); expect(x).toMatch(/^2\. çekim: "termos cikar" bu söze sığmadı, \d,\d sn sonra oluyor\. O sırada "yuru" sürüyor\./);
    expect(uyari(kur(cekim('Termosu çıkardım bak burada duruyor işte.', {}, { an: 'çıkardım', esya: 'termos', nasil: 'cikar' })).oyun)).toEqual([]);
  });
  it('eli doluyken olmayan hareketi ve hemen ardından gelen işin sildiği hareketi söyler', () => {
    const dolu = kur(cekim('Termosu çıkardım bak burada duruyor.', {}, { esya: 'termos', nasil: 'cikar' }), cekim('Bak işte orada duruyor o.', {}, { an: 'orada', kim: 'ben', yap: 'goster' }), cekim('Ben de sustum kaldım öyle.')).oyun; expect(uyari(dolu)).toEqual(['2. çekim: "goster" olmadı, elinde "termos" var. Önce bıraktır: { "esya": "termos", "nasil": "birak" }']);
    const silinen = kur(cekim('Ben buradayım işte böyle abi.'), cekim('Şuna bak bir hele sen.', {}, { an: 'bak', kim: 'ben', yap: 'goster' }, { an: 'bak', kim: 'ben', yap: 'omuzSilk' })).oyun; expect(uyari(silinen)).toEqual(['2. çekim: "goster" görünmedi, hemen ardından "omuzSilk" geliyor. İkisini ayrı sözlere yaz.']);
    expect(uyari(kur(cekim('Bak işte orada duruyor o.', {}, { an: 'orada', kim: 'ben', yap: 'goster' })).oyun)).toEqual([]);
  });
  it('kare dışında yazılan ilk yer başlangıçtır, oraya yürünmez', () => { const { oyun } = kur(cekim('Ben geldim işte buraya abi.', {}, { kim: 'ben', yer: -25 }, { kim: 'ben', yap: 'yuru', yer: 20 })); expect(oyun.benYol).toHaveLength(1); expect(oyun.benYol[0]).toMatchObject({ x0: -180, x1: 144 }); expect(oyun.aksayan).toEqual([]); });
  it('dışarıdan gelen karakter filmin ilk karesinde görünür ve oradan yürür', () => { const { plan } = kur(cekim('Ben geldim işte buraya abi.', {}, { kim: 'ben', yer: -25 }, { kim: 'ben', yap: 'yuru', yer: 50 })), o = oyunKur(plan, MALZEME, { boy: 100, bacak: 45, giris: [96, 624] }); expect(o.benYol).toHaveLength(1); expect(o.benYol[0]!.x0).toBe(96); expect(o.rol[0]).toMatchObject({ ms: 0, x: (96 / BEN_BOY) * 100 }); expect(o.rol[1]).toMatchObject({ ms: 1, eylem: 'yuru' }); });
  it('yer yazılmadan oturan karakter az önce bıraktığı kutuya oturur; bardak kadar küçük veya boyundan yüksek eşya varken yere oturur, yer yazıldıysa küçüğe de oturur', () => {
    const { plan } = kur(cekim('Çantamı çıkardım işte buraya şimdi.', {}, { an: 'çıkardım', esya: 'canta', nasil: 'cikar' }), cekim('Sonra da yere koydum onu.', {}, { an: 'yere', esya: 'canta', nasil: 'birak' }), cekim('Üstüne oturdum ben de biraz.', {}, { an: 'oturdum', kim: 'ben', yap: 'otur' })), k = oturan(), otur = (en: number, boy: number, p = plan) => oyunKur(p, MALZEME, { boy: 100, bacak: 45, oturma: (ad) => oturakOlc(k, ad ? { en: en * k.boy, boy: boy * k.boy } : { en: 0, boy: 0 }) }).oturma[0]!.esya;
    /* kutu, bardak, telefon, ince uzun şişe, dolap */ expect([otur(0.3, 0.22), otur(0.07, 0.1), otur(0.05, 0.1), otur(0.05, 0.2), otur(0.4, 0.5)]).toEqual(['canta', '', '', '', '']);
    const yazili = { ...plan, gruplar: plan.gruplar.map((g) => ({ ...g, olaylar: g.olaylar.map((e) => (e.yap === 'otur' ? { ...e, yer: 'canta' } : e)) })) }; expect(otur(0.07, 0.1, yazili)).toBe('canta');
  });
  it('sözü başkası söylerken yazılan şaşkınlığın ağzı 0,35 saniye sonra kapanır; kendi sözünde ve gülerken açık kalır', () => {
    const rol = [{ ms: 0 }, { ms: 1500, duygu: 'saskin' as const }, { ms: 2200, duygu: 'saskin' as const }], l = [{ bas: 1000, son: 3000, ad: 'uzun' }], bak = (r: Oyun['rol'], ...anlar: number[]) => anlar.map((ms) => agziKapanir(r, l, ms));
    expect(bak(rol, 1200, 1600, 1849, 1850, 2300, 3000)).toEqual([false, false, false, true, true, false]); expect(bak([{ ms: 0, duygu: 'saskin' }], 1300, 1350)).toEqual([false, true]); expect(bak([{ ms: 0, duygu: 'kahkaha' }], 2000)).toEqual([false]); expect(agziKapanir(rol, [], 2000)).toBe(false);
  });
  it('kollarını açan kişi kareye sığmıyorsa sıçrarken içeri bir adım atar, sığıyorsa yerinde kalır', () => {
    const yollar = [{ bas: 0, son: 800, x0: 880, x1: 610 }, { bas: 4000, son: 4400, x0: 610, x1: 500 }], yap = (saskin: [number, number][]) => yanSigdir({ yollar, saskin }, 110, 150);
    expect(yap([])).toEqual(yollar); expect(yap([[2000, 3000]])).toEqual([yollar[0], { bas: 2000, son: 2380, x0: 610, x1: 570 }, { bas: 4000, son: 4400, x0: 570, x1: 500 }]); expect(yap([[5000, 6000]])).toEqual(yollar);
    /* yürürken şaşıran içeride durur, sıçrama yolu yarıda kesilirse sonraki yol oradan sürer */ expect(yap([[500, 1400]]).map((q) => q.x1)).toEqual([570, 500]); const l = yap([[3900, 4500]]); for (let i = 1; i < l.length; i++) { expect(l[i]!.x0).toBe(l[i - 1]!.x1); expect(l[i]!.bas).toBeGreaterThanOrEqual(l[i - 1]!.son); }
  });
  it('orta boy eşya, sınırı en düşük karakterde de oturaktır ve sınırdan yüksek çizilmez', () => {
    /* sınırı boyunun yüzde 22,3'ü ve 21'i olan iki karakter */ for (const sinir of [0.223, 0.21]) { const k = oturan(sinir), o = oturakOlc(k, { en: 0.3 * k.boy, boy: (ESYA_BOYU.orta / 100) * k.boy }); expect([o.tur, o.rahat]).toEqual(['oturak', true]); expect(o.y).toBeLessThanOrEqual(sinir * BEN_BOY + 0.01); expect(o.y).toBeGreaterThan(0.2 * BEN_BOY); }
  });
  it('birinin yüzünü kapatan eşyayı söyler, alçak veya uzaktaki eşyada susar', () => {
    const bak = (boy: number, yer: number) => { const l = [cekim('Uzun da geldi yanıma işte.', {}, { kim: 'uzun', yap: 'yuru', yer: 72 }), cekim('Çanta da burada duruyor ama.', {}, { esya: 'canta', nasil: 'dus', yer })], { plan, oyun } = kur(...l); return yuzKapatan(plan, oyun, { ...MALZEME, esyalar: { ...MALZEME.esyalar, canta: { ...MALZEME.esyalar.canta!, boy } } }, () => 90, 0.7 * BEN_BOY).map((x) => [x.no, x.is.esya, x.ad]); };
    expect(bak(68, 60)).toEqual([[1, 'canta', 'uzun']]); expect(bak(40, 60)).toEqual([]); expect(bak(68, 14)).toEqual([]);
  });
});

describe('büyük eşya', () => {
  const GETIR = cekim('Çanta burada duruyor işte bak.', {}, { esya: 'canta', nasil: 'dus', yer: 80 }), AL = cekim('Aldım onu elime de öyle gittim ben buradan.', {}, { esya: 'canta', nasil: 'al' });
  it('yanına yürünür, eğilip kaldırılır, taşınırken kısa adım atılır, konduğu yerde kalır', () => {
    const { oyun } = kucakla(false, GETIR, AL, cekim('Sonra öbür tarafa götürdüm ben onu yavaşça.', {}, { kim: 'ben', yap: 'yuru', yer: 30 }), cekim('Orada bıraktım onu ve hemen eve döndüm.', {}, { an: 'bıraktım', esya: 'canta', nasil: 'birak' })), [u] = oyun.kucak, l = oyun.esyalar.get('canta')!; expect(oyun.kucak).toHaveLength(1);
    expect(u!.x0).toBe(576); expect(oyun.benYol[0]!.x1).toBe(426); expect(u!.al).toBeGreaterThanOrEqual(oyun.benYol[0]!.son); expect(l[1]).toMatchObject({ nasil: 'al', ms: u!.kalk, yer: { tur: 'el', kucak: true } }); expect(oyun.benYol[1]!.bas).toBeGreaterThanOrEqual(u!.al + KUCAK);
    expect(l[2]).toMatchObject({ nasil: 'birak', yer: { tur: 'zemin', x: 216 - 150 } }); expect(l[2]!.ms).toBeGreaterThan(u!.birak); expect(oyun.rol.filter((r) => r.yuk !== undefined).map((r) => r.yuk)).toEqual([true, false]); expect(oyun.sunum).toEqual([]); expect(oyun.uzanma).toEqual([]);
  });
  it('eli doluysa önce elindekini koyar; kucağındayken başka eşya çıkarmak için de büyük eşyayı koyar, ikisini de söyler', () => {
    const { oyun } = kucakla(false, GETIR, cekim('Termosu çıkardım bak burada duruyor.', {}, { esya: 'termos', nasil: 'cikar' }), AL, cekim('Termosu gene aldım elime de içtim çayımı.', {}, { an: 'gene', esya: 'termos', nasil: 'al' })); expect(oyun.aksayan.filter((x) => x.neden === 'kondu').map((x) => [x.no, x.is.esya, x.ad])).toEqual([[2, 'canta', 'termos'], [3, 'termos', 'canta']]); expect(sonAn(oyun, 'termos').yer.tur).toBe('el'); expect(sonAn(oyun, 'canta').yer.tur).toBe('zemin');
  });
  it('taşınmayacak kadar büyük eşya yerinde kalır ve söylenir', () => { const { oyun } = kucakla(true, GETIR, AL); expect(oyun.kucak).toEqual([]); expect(sonAn(oyun, 'canta').yer).toEqual({ tur: 'zemin', x: 576 }); expect(uyari(oyun)).toEqual(['2. çekim: "canta" taşınmayacak kadar büyük, yerinde kaldı. "boy" değerini "orta" yap.']); });
  it('kucağa sığmayan eşya sığacak boya iner, çok büyük yazılan olduğu gibi kalır', () => { expect([22, 50, 55, 56, 100].map((x) => kucakBoyu(x, 34))).toEqual([22, 34, 34, 56, 100]); });
  it('birinin yanına giderken eşya onun yüzüne binmeden durur', () => { const { oyun } = kucakla(false, cekim('Uzun da geldi yanıma işte.', {}, { kim: 'ben', yer: -25 }, { esya: 'canta', nasil: 'al' }, { kim: 'uzun', yap: 'yuru', yer: 90 }), cekim('Ben de yanına gittim onun hemen.', {}, { kim: 'ben', yap: 'yuru', yer: 60 })); expect(oyun.kucak).toHaveLength(1); expect(oyun.benYol.at(-1)!.x1).toBeCloseTo(0.9 * 720 - 90 - (300 - 0.1 * BEN_BOY)); });
});

describe('öbür kişinin sesi', () => {
  const kamera = kur(cekim('Uzun da geldi yanıma işte.', {}, { kim: 'uzun', yap: 'yuru', yer: 72 }), cekim('Sessiz ol dedi bana o.', { kadraj: 'yakin', bak: 'uzun' })).oyun.kamera, o = { kamera, konusan: [] }, onda = kamera.find((k) => k.bak === 'uzun')!, ben = kamera.find((k) => k.bak !== 'uzun')!;
  it('kamera ondayken sesle canlanır, sınırı aşmaz; sessizlikte ve kamera başkasındayken durur', () => {
    const l = Array.from({ length: 40 }, (_, i) => yanSesi(o, 'uzun', () => 1, onda.ms + i * 25)); expect(Math.max(...l.map((x) => x.boy))).toBeCloseTo(0.02); expect(Math.max(...l.map((x) => Math.abs(x.egim)))).toBeLessThanOrEqual(1.5); expect(new Set(l.map((x) => x.egim.toFixed(2))).size).toBeGreaterThan(5);
    expect(yanSesi(o, 'uzun', () => 0, onda.ms + 500)).toEqual({ boy: 0, egim: 0 }); expect(yanSesi(o, 'uzun', () => 1, ben.ms + 100)).toEqual({ boy: 0, egim: 0 });
  });
  const GEL = cekim('Uzun da geldi yanıma işte.', {}, { kim: 'uzun', yap: 'yuru', yer: 72 }), SOZ = { soyleyen: 'uzun' };
  it('sözü öbür kişi söylerse anlatan susar ve ona bakar, kamera o kişidedir; sonraki sözde anlatan yine konuşur', () => {
    const { oyun, plan } = kur(GEL, cekim('Asansör çalışıyordu yavrum benim.', SOZ), cekim('Öyle deyince kaldım tabii.')), [g] = [plan.gruplar[1]!], ses = dinler({ sekil: () => 'a', guc: () => 0.8, vurgular: plan.vurgular, parcalar: plan.parcalar }, oyun.konusan), orta = (g.bas + g.son) / 2;
    expect(oyun.konusan).toEqual([{ bas: g.bas, son: g.son, ad: 'uzun' }]); expect([ses.sekil(orta), ses.guc(orta)]).toEqual(['kapali', 0]); expect([ses.sekil(g.son + 100), ses.guc(g.son + 100)]).toEqual(['a', 0.8]); expect(ses.vurgular.some((v) => v >= g.bas && v < g.son)).toBe(false); expect(ses.parcalar.every(([a, b]) => b <= g.bas || a >= g.son)).toBe(true);
    expect(oyun.kamera.find((k) => orta >= k.ms && orta < k.son)).toMatchObject({ kadraj: 'orta', bak: 'uzun' }); expect(Math.max(...Array.from({ length: 40 }, (_, i) => yanSesi(oyun, 'uzun', () => 1, g.bas + 100 + i * 25).boy))).toBeCloseTo(0.035); expect(uyari(oyun)).toEqual([]);
  });
  it('sahnede olmayan kişi konuşamaz, sözü anlatan söyler ve bu söylenir; alan boşsa ses olduğu gibi kalır', () => {
    const { oyun } = kur(cekim('Asansör çalışıyordu yavrum benim.', SOZ)); expect(oyun.konusan).toEqual([]); expect(uyari(oyun)[0]).toMatch(/^1\. çekim: "uzun" sahnede yokken konuşuyor/); const s = { sekil: () => 'a' as const, guc: () => 1, vurgular: [], parcalar: [] }; expect(dinler(s, [])).toBe(s);
  });
  it('yürürken adım adım ilerler: yola çıktığı ve vardığı yer değişmez, geri gitmez, ayakları sırayla kalkar', () => {
    const y = { bas: 0, son: 1520, x0: 860, x1: 524 }, l = Array.from({ length: 77 }, (_, i) => ({ ...yanYurur(y, i * 20), x: yolda([y], i * 20, 0) + yanYurur(y, i * 20).kay })); expect(l[0]!.x).toBeCloseTo(860); expect(l.at(-1)!.x).toBeCloseTo(524); expect(l.every((a, i) => !i || a.x <= l[i - 1]!.x + 0.01)).toBe(true);
    expect([l[0]!.aci, l.at(-1)!.aci].map((x) => Math.abs(x) < 0.01)).toEqual([true, true]); expect(new Set(l.map((a) => a.ayak)).size).toBe(2); expect(Math.max(...l.map((a) => a.kalk))).toBeGreaterThan(8);
  });
  it('dinlerken vurgulu sözde baş sallar, art arda gelen vurguların hepsine sallamaz', () => { const v = [1000, 1600, 2200, 3000]; expect(yanOnay(v, 1380)).toBeGreaterThan(0.9); expect(yanOnay(v, 1980)).toBe(0); expect(yanOnay(v, 3380)).toBeGreaterThan(0.9); expect(yanOnay([], 500)).toBe(0); });
});

describe('uzun söz', () => {
  const GEL = cekim('Uzun da geldi yanıma işte.', {}, { kim: 'uzun', yap: 'yuru', yer: 72 }), UZUN = 'bir de baktım ki uzun uzun üzülerek yavrum dedi bana ve sonra sustu kaldı öylece orada.';
  it('tam boy yazılsa da olaysız uzun sözde kamera adı geçen kişiye yaklaşır, olaydan önce geri açılır', () => {
    const { oyun, plan, sozler } = kur(GEL, cekim(UZUN, { kadraj: 'genis' }, { an: 'sustu', kim: 'uzun', duygu: 'saskin' })), g = plan.gruplar[1]!, l = oyun.kamera.filter((k) => k.ms >= g.bas); expect(l[0]!.kadraj).toBe('genis'); expect(l.some((k) => k.kadraj === 'orta' && k.bak === 'uzun')).toBe(true); expect(oyun.kamera.find((k) => an(sozler, 'sustu') >= k.ms && an(sozler, 'sustu') < k.son)!.kadraj).toBe('genis');
    expect(oyun.kamera.every((k, i) => !i || k.ms === oyun.kamera[i - 1]!.son)).toBe(true); expect(oyun.kamera.at(-1)!.son).toBe(g.son); expect(Math.min(...l.map((k) => k.son - k.ms))).toBeGreaterThan(500);
  });
  it('yakına gidilecek kişi hâlâ yürüyorsa kamera onu bekler', () => { const { oyun } = kur(cekim('Uzun geldi.', {}, { an: 'geldi', kim: 'uzun', yap: 'yuru', yer: 72 }), cekim('Sessiz ol dedi bana uzun uzun bakarak orada.', { kadraj: 'yakin', bak: 'uzun' })), { son } = oyun.yanlar.get('uzun')!.yollar[0]!, i = oyun.kamera.findIndex((k) => k.kadraj === 'yakin' && k.bak === 'uzun'); expect(oyun.kamera[i]!.ms).toBe(son); expect(oyun.kamera[i - 1]).toMatchObject({ kadraj: 'genis', son }); });
  it('kısa söz ve bir şey olurken bölünmez', () => { const { oyun } = kur(GEL, cekim('Kısa bir söz bu.', { kadraj: 'genis' }), cekim('Sonra da gitti buradan.', { kadraj: 'genis' })); expect(kadrajlar(oyun).slice(-2)).toEqual(['genis', 'genis']); });
});

describe('sahne planı', () => {
  it('yalnız sözler yazılınca karakter anlatır; tam boyla girer, kamera yaklaşır ve son sözde yüze gider', () => {
    const { oyun } = kur(cekim('Ben çölde çay içerim abi.'), cekim('Arkadaşlar bana hep gülüyor ama.'), cekim('Sonra gelip bir bardak istiyorlar.'), cekim('Termosu açınca herkes susuyor.'), cekim('Kimse bir şey demiyor artık.')); expect(kadrajlar(oyun)).toEqual(['genis', 'orta', 'orta', 'orta', 'yakin']); expect(oyun.kamera.map((k) => k.kes)).toEqual([false, false, false, false, false]);
    expect(new Set(oyun.rol.map((r) => r.eylem))).toEqual(new Set(['anlat'])); for (const [i, k] of oyun.kamera.entries()) if (i) expect(k.ms).toBe(oyun.kamera[i - 1]!.son);
  });
  it('çıkarılan eşya söylendiği sözde ele gelir, sonraki sözde yazılmasa da elde kalır', () => {
    const { oyun, sozler } = kur(cekim('Su yok dedim çay var.', {}, { an: 'çay', esya: 'termos', nasil: 'cikar', nereden: 'canta' }), cekim('Sabah koyuyorum akşam açıyorum.')); const l = oyun.esyalar.get('termos')!; expect(l).toHaveLength(1); expect(l[0]!.yer).toMatchObject({ tur: 'el' });
    expect(Math.abs(l[0]!.ms - an(sozler, 'çay'))).toBeLessThan(200); expect(oyun.esyalar.get('canta')).toEqual([{ ms: 0, deger: 0, nasil: '', yer: { tur: 'omuz' } }]); expect(oyun.rol.some((r) => r.elde === false)).toBe(false); expect(oyun.rol.some((r) => r.elde)).toBe(true);
  });
  it('bırakılan eşya bırakıldığı yerde durur, el oraya eşyayla aynı anda varır, sonra oradan alınır', () => {
    const { oyun } = kur(cekim('Termosu çıkardım işte burada duruyor.', {}, { esya: 'termos', nasil: 'cikar' }), cekim('Şimdi yere koyuyorum bunu abi.', {}, { an: 'yere', esya: 'termos', nasil: 'birak' }), cekim('Bir şey olmadı bak gördün.'), cekim('Tekrar alıyorum elime termosu bak.', {}, { an: 'elime', esya: 'termos', nasil: 'al' }));
    const [, koy, al] = oyun.esyalar.get('termos')!, [u1, u2] = oyun.uzanma; expect(koy!.yer.tur).toBe('zemin'); expect(u1!.deger).toBe(koy!.ms); expect(u1!.x).toBe((koy!.yer as { x: number }).x); expect(al!.yer).toMatchObject({ tur: 'el' }); expect(u2!.deger).toBe(al!.ms); expect(u2!.x).toBe(u1!.x);
    const w = oyun.kamera.filter((k) => k.kadraj === 'genis'); for (const t of [koy!.ms, al!.ms]) expect(w.some((k) => t >= k.ms && t <= k.son)).toBe(true);
  });
  it('yürüyüş karakterin son yerinden başlar ve sonraki sözde orada kalınır', () => {
    const { oyun } = kur(cekim('Ben geldim çöle abi.', {}, { kim: 'ben', yap: 'yuru', yer: 30 }), cekim('Şimdi buradayım işte böyle duruyorum.'), cekim('Sonra öbür tarafa gidiyorum.', {}, { an: 'öbür', kim: 'ben', yap: 'yuru', yer: 70 })); const [a, b] = oyun.benYol; expect(a!.x0).toBeLessThan(0); expect(a!.x1).toBe(216); expect(b!.x0).toBe(a!.x1); expect(b!.x1).toBeCloseTo(504); expect(yolda(oyun.benYol, a!.son + 100, -1)).toBe(216);
    const adim = oyun.rol.filter((r) => r.eylem === 'yuru'); expect(adim.map((r) => Math.round((r.x! / 100) * BEN_BOY))).toEqual([216, 504]);
  });
  it('yakın planda eldeki eşya yüzün yanına kalkar, tam boydan yakına kesmeyle geçilir', () => {
    const { oyun } = kur(cekim('Termosu çıkardım bak burada.', { kadraj: 'genis' }, { esya: 'termos', nasil: 'cikar' }), cekim('Bu termos çayı sıcak tutar.', { kadraj: 'yakin', bak: 'termos' }, { an: 'sıcak', esya: 'termos', nasil: 'degis' })); expect(kadrajlar(oyun)).toEqual(['genis', 'yakin']); expect(oyun.kamera[1]!.kes).toBe(true); expect(oyun.sunum).toHaveLength(1); expect(oyun.sunum[0]!.son).toBe(oyun.kamera[1]!.son); expect(oyun.acilma.get('termos')).toHaveLength(1);
  });
  it('eşyanın üstüne yürüyüp oturur, sonraki sözde oturur kalır; eşya altından alınınca kalkar', () => {
    const { oyun } = kur(cekim('Çanta burada duruyor işte bak.', {}, { esya: 'canta', nasil: 'dus', yer: 80 }), cekim('Üstüne oturdum rahat rahat abi.', {}, { an: 'oturdum', kim: 'ben', yap: 'otur', yer: 'canta' }), cekim('Hiçbir şey olmadı ona bak.'), cekim('Aldım elime şimdi gidiyorum artık.', {}, { esya: 'canta', nasil: 'al' })); const [s] = oyun.oturma, al = sonAn(oyun, 'canta');
    expect(oyun.oturma).toHaveLength(1); expect(s!.esya).toBe('canta'); expect(s!.y).toBeCloseTo(0.3 * BEN_BOY); expect(oyun.benYol).toHaveLength(1); expect(oyun.benYol[0]!.x1 - 0.13 * BEN_BOY).toBeCloseTo(576); expect(s!.bas).toBeGreaterThanOrEqual(oyun.benYol.at(-1)!.son); expect(al.yer.tur).toBe('el'); expect(s!.son).toBeLessThanOrEqual(al.ms); expect(al.ms - s!.son).toBeLessThan(900);
  });
  it('oturunca yanındaki kişiye döner; kişi geri çekilir, yer dar kalırsa karakter eğilmeden oturur, hiç yoksa öbür yana döner', () => {
    const otur = (yer: number) => { const { plan } = kur(cekim('Çanta burada duruyor işte bak.', {}, { kim: 'ben', yer: 20 }, { esya: 'canta', nasil: 'dus', yer }), cekim('Uzun da geldi yanıma işte.', {}, { kim: 'uzun', yap: 'yuru', yer: yer + 25 }), cekim('Üstüne oturdum rahat rahat abi.', {}, { an: 'oturdum', kim: 'ben', yap: 'otur', yer: 'canta' })), o = oyunKur(plan, MALZEME, { boy: 100, bacak: 45, oturma: () => ({ tur: 'oturak', x: 0.13 * BEN_BOY, y: 0.3 * BEN_BOY, rahat: true }), yanYari: () => 100 }); return [o.benYol.at(-1)!.x1 > (yer / 100) * 720, o.oturma[0]!.dik, Math.round(o.yanlar.get('uzun')!.yollar.at(-1)!.x1)]; };
    expect(otur(30)).toEqual([true, false, 570]); expect(otur(40)).toEqual([true, true, 635]); expect(otur(55)).toEqual([false, false, 576]);
  });
  it('kendi koyduğu eşyanın önüne geçip oturur', () => {
    const { oyun } = kur(cekim('Termosu çıkardım bak burada.', {}, { esya: 'termos', nasil: 'cikar' }), cekim('Üstüne oturdum rahat rahat abi.', {}, { esya: 'termos', nasil: 'birak' }, { an: 'oturdum', kim: 'ben', yap: 'otur', yer: 'termos' })); const son = sonAn(oyun, 'termos'); expect(oyun.benYol).toHaveLength(1); expect(oyun.benYol[0]!.x1 - 0.13 * BEN_BOY).toBeCloseTo((son.yer as { x: number }).x); expect(oyun.oturma[0]).toMatchObject({ esya: 'termos', arkada: ['termos'] }); expect(oyun.oturma[0]!.bas).toBeGreaterThanOrEqual(sonAn(oyun, 'termos').deger);
  });
  it('eldeki eşyadan çıkan eşya öbür ele gelir ve eldeki açılır; uzaktaki kişiye bir adım yaklaşıp uzatır; film o eşyayla yakın biter', () => {
    const { oyun, plan } = kur(cekim('Uzun da geldi yanıma işte.', {}, { kim: 'ben', yer: 20 }, { kim: 'uzun', yap: 'yuru', yer: 90 }), cekim('Termosu çıkardım bak burada duruyor.', {}, { an: 'çıkardım', esya: 'termos', nasil: 'cikar' }), cekim('Kapağı da bardak oluyor bunun. Siz de alın bir tane.', {}, { an: 'bardak', esya: 'kapak', nasil: 'cikar', nereden: 'termos' }, { an: 'Siz', esya: 'kapak', nasil: 'uzat', yer: 'uzun' }), cekim('Çay bardakta da soğumuyordu bak.'));
    expect(sonAn(oyun, 'termos').yer).toEqual({ tur: 'el', iki: false }); expect(sonAn(oyun, 'kapak').yer).toEqual({ tur: 'el', iki: true }); expect(oyun.ikinci).toMatchObject([{ ustten: true }]); expect(oyun.acilma.get('termos')).toHaveLength(1);
    const adim = oyun.benYol.at(-1)!, [uzat] = oyun.uzatma; expect(adim.x1).toBeGreaterThan(adim.x0); expect(0.9 * 720 - adim.x1).toBeCloseTo(0.5 * BEN_BOY); expect(uzat).toMatchObject({ kime: 'uzun', iki: true }); expect(uzat!.bas).toBeGreaterThanOrEqual(adim.son - 1);
    const son = oyun.kamera.at(-1)!; expect(son).toMatchObject({ kadraj: 'yakin', bak: 'kapak' }); expect(son.ms).toBeGreaterThanOrEqual(plan.gruplar.at(-1)!.bas); expect(oyun.sunum.at(-1)).toMatchObject({ iki: true, son: son.son });
  });
  it('kulağa giden eşya yeni işine kadar orada kalır ve o sırada ayrıca gösterilmez; öbür eldeki kulağa gitmez', () => {
    const cikar = cekim('Kapağı çıkardım hemen şimdi.', {}, { esya: 'kapak', nasil: 'cikar' }), { oyun, sozler } = kur(cikar, cekim('Alo dedim kulağıma koydum.', { kadraj: 'yakin' }, { an: 'Alo', esya: 'kapak', nasil: 'kulak' }), cekim('Uzun uzun konuştum sonra da.', { kadraj: 'yakin', bak: 'kapak' }), cekim('Kapattım gitti işte o kadar.', {}, { an: 'Kapattım', esya: 'kapak', nasil: 'al' })), [k] = oyun.kulakta;
    expect(oyun.kulakta).toHaveLength(1); expect(k!.bas).toBeGreaterThanOrEqual(an(sozler, 'Alo')); expect(k!.son).toBe(an(sozler, 'Kapattım')); expect(oyun.aksayan).toEqual([]); for (const s of oyun.sunum) expect(s.son <= k!.bas || s.bas >= k!.son).toBe(true); expect(sonAn(oyun, 'kapak').yer).toEqual({ tur: 'el', iki: false });
    expect(kur(cikar, cekim('Yere koydum gitti.', {}, { esya: 'kapak', nasil: 'birak' })).oyun.kulakta).toEqual([]); const iki = kur(cekim('Termosu çıkardım bak burada.', {}, { esya: 'termos', nasil: 'cikar' }), cekim('Alo dedim kapağa doğru.', {}, { esya: 'kapak', nasil: 'kulak' })).oyun; expect(iki.kulakta).toEqual([]); expect(iki.aksayan).toMatchObject([{ neden: 'dolu', ad: 'termos' }]);
  });
  it('öbür el eşya tutamıyorsa çıkan kapak eldeki termosun üstünde durur', () => {
    const { oyun, plan } = kur(cekim('Termosu çıkardım bak burada duruyor.', {}, { an: 'çıkardım', esya: 'termos', nasil: 'cikar' }), cekim('Kapağı da bardak oluyor bunun.', {}, { an: 'bardak', esya: 'kapak', nasil: 'cikar', nereden: 'termos' })), tek = oyunKur(plan, MALZEME, { boy: 100, bacak: 45, ikiEl: false });
    expect(sonAn(oyun, 'kapak').yer.tur).toBe('el'); expect(sonAn(tek, 'kapak').yer).toEqual({ tur: 'ust', esya: 'termos' }); expect(tek.ikinci).toEqual([]);
  });
  it('yan karakter konuşur gibi öne eğilir, karakter ona bakar', () => {
    const { oyun, sozler } = kur(cekim('Uzun da geldi yanıma işte.', {}, { kim: 'uzun', yap: 'yuru', yer: 72 }), cekim('Geçen gün su var mı dedi.', {}, { an: 'su', kim: 'uzun', yap: 'zipla' }), cekim('Yok dedim ben de ona.')); const t = an(sozler, 'su'), [e] = oyun.yanlar.get('uzun')!.egilme; expect(Math.abs(e! - t)).toBeLessThan(150); expect(oyun.bakis.some((b) => b.bas >= t - 50 && b.bas < t + 400)).toBe(true); expect(oyun.kamera.some((k) => k.kadraj === 'genis' && t >= k.ms - 200 && t < k.son)).toBe(true);
  });
  it('mekân değişince yerdeki eşya ve yan karakter eski yerde kalır, dönülünce oradadır; eldeki eşya gelir', () => {
    const { oyun } = kur(cekim('Çölde uzun ile karşılaştım abi.', { mekan: 'col' }, { esya: 'canta', nasil: 'dus', yer: 80 }, { esya: 'termos', nasil: 'cikar' }, { kim: 'uzun', yap: 'yuru', yer: 72 }), cekim('Sonra eve geldim oturdum biraz.', { mekan: 'ev' }), cekim('Çöle geri döndüm yine sonra.', { mekan: 'col' }));
    const canta = oyun.esyalar.get('canta')!, uzun = oyun.yanlar.get('uzun')!.yollar, ev = oyun.kamera.filter((k) => k.kes); expect(ev).toHaveLength(2); expect(canta.map((a) => a.yer.tur)).toEqual(['zemin', 'yok', 'zemin']); expect(canta[2]!.yer).toEqual(canta[0]!.yer); expect(canta[1]!.ms).toBe(ev[0]!.ms); expect(yolda(uzun, ev[0]!.ms + 50, 0)).toBeLessThan(-1000); expect(yolda(uzun, ev[1]!.ms + 50, 0)).toBe(518.4); expect(sonAn(oyun, 'termos').yer.tur).toBe('el');
  });
  it('sözde bulunamayan an kelimesi bildirilir ve olay sözün başında olur; aynı girdi aynı planı verir', () => {
    const l = [cekim('Ben çölde yürürüm.', {}, { an: 'deniz', kim: 'ben', yap: 'zipla' })], { plan, oyun } = kur(...l); expect(plan.bulunamayan).toEqual([{ soz: 'deniz', yakin: '' }]); expect(plan.gruplar[0]!.olaylar[0]!.ms).toBe(plan.gruplar[0]!.bas); expect(kur(...l).oyun).toEqual(oyun);
  });
  it('düşen eşya yere değdiği anda ses çıkarır, bütün resim gösterilen sözde çıkarmaz', () => {
    const { plan } = kur(cekim('Çanta yere düştü birden.', {}, { an: 'düştü', esya: 'canta', nasil: 'dus' }), cekim('Yine düştü aynı çanta.', { resim: 'tam.png' }, { an: 'düştü', esya: 'canta', nasil: 'dus' })); expect(esyaSesleri(plan)).toEqual([{ ms: plan.gruplar[0]!.olaylar[0]!.ms, ad: 'pat' }]);
  });
});

describe('sahnenin kaydı', () => {
  let kok = ''; beforeEach(async () => { kok = await mkdtemp(join(tmpdir(), 'ars-sahne-')); }); afterEach(() => rm(kok, { recursive: true, force: true }));
  it('malzeme ve çekimin sahne alanları kaydedilip açılınca kalır', async () => {
    const t = new Taslaklar(kok), { id } = await t.yarat(), cekimler = [cekim('Su yok, çay var.', { mekan: 'col', kadraj: 'orta', bak: 'termos', gun: 'aksam', soyleyen: 'uzun' }, { an: 'çay', esya: 'termos', nasil: 'cikar', nereden: 'canta', yer: 'ben' }, { an: 'var', kim: 'uzun', duygu: 'saskin', bak: 'ben', yer: 72 })];
    await t.yaz(id, { malzeme: MALZEME, cekimler }); const p = await new Taslaklar(kok).ac(id); expect(p.malzeme).toEqual(MALZEME); expect(p.cekimler).toEqual(cekimler); await t.yaz(id, p); expect((await t.ac(id)).cekimler).toEqual(cekimler);
  });
});

describe('eşya kağıdı', () => {
  it('göz çizgisini taşan çizim yarım kalmaz, boş göz null döner', () => {
    const en = 100, boy = 100, data = new Uint8ClampedArray(en * boy * 4), kutu = (x: number, y: number, a: number, b: number) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) data.set([200, 80, 40, 255], (j * en + i) * 4); }; kutu(10, 10, 44, 20); kutu(70, 8, 12, 30); kutu(20, 60, 15, 30);
    const { gozler } = gozlereAyir({ data, en, boy }); expect(gozler.map((g) => g?.kutu ?? null)).toEqual([{ x: 10, y: 10, en: 44, boy: 20 }, { x: 70, y: 8, en: 12, boy: 30 }, { x: 20, y: 60, en: 15, boy: 30 }, null]);
  });
});
