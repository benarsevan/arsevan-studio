/** Kurgu dosyasındaki sahne dilini okur: mekânlar, eşyalar, yan karakterler ve bir sözde olanlar. Dosya açmaz. Yanlışı hangi sözde olduğuyla ve nasıl düzeleceğiyle söyler. */
import { kelimeAni, yalin } from '../cekim/plan.ts';
import { BEN, bosMalzeme, bosOlan, bosSahnesi, type CekimSahnesi, DUYGULAR, type Esya, ESYA_ISLERI, type EsyaIsi, GUNLER, KADRAJLAR, type Mekan, type Olan, SAHNE_SINIRI, type SahneMalzemesi, type Yan, YAPILANLAR, YONLER } from '../cekim/sahne-tur.ts';
import type { Oyun, SahnePlani } from '../cekim/sahne-plan.ts';
import type { Soz } from '../cekim/tur.ts';
import { nesne } from '../ortak.ts';
import { adYap, BOS, DISARI, dur, ESYA_BOYU, MEKAN_YERI, olcuOku, sayiOku, sec, sozdenSayi, tani, YAN_BOYU, YER_SOZU } from './alan.ts';

type N = Record<string, unknown>;
export const MALZEME = ['mekanlar', 'esyalar', 'yanlar'] as const;
/** Çekimde yalnız kuklalı karakterle kullanılan alanlar. */
export const SAHNE_ALANI = ['mekan', 'kadraj', 'bak', 'gun', 'soyleyen', 'olanlar'] as const;
const ORNEK = { mekanlar: '"mekanlar": { "sokak": { "resim": "dosyalar/sokak.png" } }', esyalar: '"esyalar": { "termos": { "kagit": "dosyalar/esya.png", "sira": 1 } }', yanlar: '"yanlar": { "uzun": { "kagit": "dosyalar/yan.png", "sira": 1 } }' };
/** Yer ve boy sözleri; eşya ve kişi bu adları alamaz. */
const YER_ADLARI: readonly string[] = [...Object.keys(YER_SOZU), ...Object.keys(DISARI)], YERLER = Object.keys(YER_SOZU).join(', ');
const adlar = (o: object) => Object.keys(o).join(', '), tirnakli = (l: readonly string[]) => l.map((x) => `"${x}"`).join(', ');

/** Mekânı, eşyayı ve yan karakteri adıyla okur. Resim ve kağıt alanları hâlâ kişinin klasöründeki yoldur. Dosyada yazılmayan bölüm öncekinden kalır. */
export function malzemeOku(g: N, once: SahneMalzemesi = bosMalzeme()): SahneMalzemesi {
  const oku = <T>(tur: (typeof MALZEME)[number], enCok: number, coz: (x: N, yer: string) => T): Record<string, T> | null => {
    const v = g[tur]; if (v === undefined) return null; if (typeof v !== 'object' || v === null || Array.isArray(v)) return dur(`"${tur}" adıyla yazılır. Örnek: ${ORNEK[tur]}`);
    const l = Object.entries(v), y: Record<string, T> = {}; if (l.length > enCok) dur(`"${tur}" içinde en çok ${enCok} tane olabilir, ${l.length} tane yazılmış.`);
    for (const [k, x] of l) { const ad = adYap(k), yer = `"${tur}" içinde "${k}" için`; if (!ad || ad === BEN || (YONLER as readonly string[]).includes(ad) || YER_ADLARI.includes(ad)) dur(`"${tur}" içinde "${k}" ad olamaz. Başka bir ad ver.${ad === BEN ? ` "${BEN}" anlatan karakterdir.` : ''}`); if (y[ad]) dur(`"${tur}" içinde "${ad}" adı iki kez yazılmış.`); y[ad] = coz(typeof x === 'string' ? { [tur === 'mekanlar' ? 'resim' : 'kagit']: x } : nesne(x), yer); }
    return y;
  };
  const yol = (yer: string, ad: string, v: unknown): string => (typeof v === 'string' && !BOS.has(v) ? v.trim() : dur(`${yer} "${ad}" yok. Resmin yolunu yaz: "dosyalar/...png"`)), goz = (yer: string, ad: string, v: unknown, son: number) => { const n = sayiOku(yer, ad, v, 0, son); return n === null || Number.isInteger(n) ? n : dur(`${yer} "${ad}" tam sayı olmalı.`); };
  const mekanlar = oku('mekanlar', SAHNE_SINIRI.mekan, (x, yer) => { tani(x, ['resim', 'yer'], yer); return { resim: yol(yer, 'resim', x.resim), yer: olcuOku(yer, 'yer', x.yer, MEKAN_YERI, 50, 90) ?? undefined } as Mekan; });
  const esyalar = oku('esyalar', SAHNE_SINIRI.esya, (x, yer) => {
    tani(x, ['kagit', 'sira', 'acik', 'boy', 'buhar'], yer); const kagit = yol(yer, 'kagit', x.kagit), sira = goz(yer, 'sira', x.sira, 4) || dur(`${yer} "sira" yok. Eşyanın kağıttaki gözünü yaz: 1 sol üst, 2 sağ üst, 3 sol alt, 4 sağ alt.`), acik = goz(yer, 'acik', x.acik, 4) ?? 0;
    if (acik === sira) dur(`${yer} "sira" ile "acik" aynı göz olamaz. "acik", eşyanın açık hâlinin gözüdür. Açılmıyorsa "acik" yazma.`); if (x.buhar !== undefined && typeof x.buhar !== 'boolean') dur(`${yer} "buhar" için true veya false yaz.`); if (x.buhar === true && !acik) dur(`${yer} "buhar" yalnız eşya açıkken çıkar. Açık hâlinin gözünü "acik" ile yaz.`);
    return { kagit, sira, acik, boy: olcuOku(yer, 'boy', x.boy, ESYA_BOYU, 3, 120) ?? undefined, buhar: x.buhar === true } as Esya;
  });
  const yanlar = oku('yanlar', SAHNE_SINIRI.yan, (x, yer) => { tani(x, ['kagit', 'sira', 'boy'], yer); return { kagit: yol(yer, 'kagit', x.kagit), sira: goz(yer, 'sira', x.sira, 2) || dur(`${yer} "sira" yok. Üst sıradaki kişi için 1, alt sıradaki için 2 yaz.`), boy: olcuOku(yer, 'boy', x.boy, YAN_BOYU, 30, 150) ?? undefined } as Yan; });
  const m = { mekanlar: mekanlar ?? once.mekanlar, esyalar: esyalar ?? once.esyalar, yanlar: yanlar ?? once.yanlar }, iki = Object.keys(m.yanlar).find((a) => a in m.esyalar); if (iki) dur(`"${iki}" hem eşyanın hem yan karakterin adı. Birinin adını değiştir.`); return m;
}
/** Malzemedeki dosya yolları, tekrarsız. */
export const malzemeYollari = (m: SahneMalzemesi): string[] => [...new Set([...Object.values(m.mekanlar).map((x) => x.resim), ...Object.values(m.esyalar).map((x) => x.kagit), ...Object.values(m.yanlar).map((x) => x.kagit)])];
export const malzemeDegis = (m: SahneMalzemesi, yeni: (yol: string) => string): SahneMalzemesi => ({ mekanlar: Object.fromEntries(Object.entries(m.mekanlar).map(([a, x]) => [a, { ...x, resim: yeni(x.resim) }])), esyalar: Object.fromEntries(Object.entries(m.esyalar).map(([a, x]) => [a, { ...x, kagit: yeni(x.kagit) }])), yanlar: Object.fromEntries(Object.entries(m.yanlar).map(([a, x]) => [a, { ...x, kagit: yeni(x.kagit) }])) });

/** Çekim çekim ilerlerken sahnede ne var? Elde olmayan eşya bırakılamaz, gelmemiş eşya açılamaz. */
export interface SahneHali { mekan: string; /** sahnede duran, elde veya omuzda olan eşyalar */ gelen: Set<string>; elde: string; /** öbür eldeki eşya; ancak birinci el doluyken */ ikinci: string }
/** Çantadan bir şey çıkarılacaksa çanta baştan omuzdadır. */
export const ilkHal = (cekimler: readonly unknown[]): SahneHali => ({ mekan: '', elde: '', ikinci: '', gelen: new Set(cekimler.flatMap((c) => { const o = nesne(c).olanlar; return (Array.isArray(o) ? o : [o]).flatMap((x) => { const n = nesne(x).nereden; return typeof n === 'string' ? [adYap(n)] : []; }); })) });

/** Sözün içinde istenene en çok benzeyen kelime. */
function yakin(soz: string, istenen: string): string {
  const v = yalin(istenen); let en = '', fark = Infinity;
  for (const k of soz.split(/\s+/)) { const w = yalin(k); if (!w) continue; let s = Array.from({ length: v.length + 1 }, (_, i) => i); for (let i = 0; i < w.length; i++) { const y = [i + 1]; for (let j = 1; j <= v.length; j++) y[j] = Math.min(s[j]! + 1, y[j - 1]! + 1, s[j - 1]! + (v[j - 1] === w[i] ? 0 : 1)); s = y; } if (s[v.length]! < fark) { fark = s[v.length]!; en = k.replace(/[.,!?…:;"“”]+$/, ''); } } return en;
}
/** Bir çekimin sahne alanlarını okur ve sahnenin hâlini ilerletir. yer: hatanın başına yazılan çekim adı. */
export function sahneOku(x: N, yer: string, soz: string, m: SahneMalzemesi, h: SahneHali): CekimSahnesi {
  const s = bosSahnesi(), kisiler = [BEN, ...Object.keys(m.yanlar)], esyalar = Object.keys(m.esyalar);
  const ad = (alan: string, v: unknown, l: readonly string[], ne: string, y = yer): string => { if (BOS.has(v)) return ''; const a = adYap(String(v)); return l.includes(a) ? a : dur(`${y} "${alan}" için "${String(v)}" diye bir ${ne} yok. ${l.length ? `Tanımlı olanlar: ${l.join(', ')}.` : `Önce kurgu dosyasının başında tanımla: ${ne === 'mekân' ? ORNEK.mekanlar : ORNEK.esyalar}`}${alan === 'kim' ? ` Anlatan karakter için "${BEN}" yaz.` : ''}${alan === 'soyleyen' ? ` Öbür kişiyi kurgu dosyasının başında tanımla: ${ORNEK.yanlar}. Sözü anlatan karakter söylüyorsa "soyleyen" yazma.` : ''}`); };
  s.mekan = ad('mekan', x.mekan, Object.keys(m.mekanlar), 'mekân'); s.kadraj = sec(yer, 'kadraj', x.kadraj, KADRAJLAR); s.gun = sec(yer, 'gun', x.gun, GUNLER); s.bak = ad('bak', x.bak, [...kisiler, ...esyalar], 'kişi veya eşya'); { const kim = ad('soyleyen', x.soyleyen, kisiler, 'kişi'); s.soyleyen = kim === BEN ? '' : kim; }
  if (!s.mekan && !h.mekan) { const l = Object.keys(m.mekanlar); if (l.length > 1) dur(`${yer} "mekan" yok. İlk çekimde hikâyenin nerede başladığını yaz: ${tirnakli(l)}.`); s.mekan = l[0] ?? ''; } const tasindi = !!s.mekan && !!h.mekan && s.mekan !== h.mekan; h.mekan = s.mekan || h.mekan;
  if (BOS.has(x.olanlar)) return s; const l = Array.isArray(x.olanlar) ? x.olanlar : [x.olanlar]; if (l.length > SAHNE_SINIRI.olan) dur(`${yer} "olanlar" içinde en çok ${SAHNE_SINIRI.olan} iş olabilir, ${l.length} tane var. Sözü ikiye böl.`);
  const kelimeler = soz.split(/\s+/).map((k, i) => ({ soz: k, bas: i, son: i + 1 })), sirali = l.map((v, i): { o: Olan; an: number; i: number } => {
    const o = nesne(v), y = `${yer} ${i + 1}. işte`; tani(o, Object.keys(bosOlan()), y); const an = BOS.has(o.an) ? '' : String(o.an).trim(), t = an ? kelimeAni(kelimeler, 0, kelimeler.length, an) : -1;
    if (t === null) dur(`${y} "an" için "${an}" bu sözde geçmiyor, en yakını "${yakin(soz, an)}". "an", çekimin sözündeki bir kelimedir. Başka bir sözde olacaksa o çekime yaz.`); return { o: olanOku(o, y, an), an: t!, i };
  });
  if (tasindi && sirali.some(({ o }) => o.kim === BEN && (o.yap === 'yuru' || typeof o.yer === 'number'))) dur(`${yer} hem mekân değişiyor hem karakter yürüyor, ikisi aynı söze sığmaz. Yürüyüşü bir önceki veya bir sonraki söze yaz.`);
  // Hâl, işlerin sesteki sırasıyla ilerler
  for (const { o, i } of [...sirali].sort((a, b) => a.an - b.an || a.i - b.i)) { const y = `${yer} ${i + 1}. işte`; if (o.esya) esyaIlerle(o, y); else if (o.yap === 'otur' && typeof o.yer === 'string' && (!h.gelen.has(o.yer) || h.elde === o.yer || h.ikinci === o.yer)) dur(`${y} "${o.yer}" yerde durmuyor, üstüne oturulmaz. Önce yere getir: { "esya": "${o.yer}", "nasil": "zipla", "yer": "orta" }`); } s.olanlar = sirali.map((k) => k.o); return s;

  function olanOku(o: N, y: string, an: string): Olan {
    const kim = ad('kim', o.kim, kisiler, 'kişi', y), esya = ad('esya', o.esya, esyalar, 'eşya', y), bas = an ? `"an": "${an}", ` : '', yerSayi = kim ? sozdenSayi(o.yer, { ...YER_SOZU, ...DISARI }) : sozdenSayi(o.yer, YER_SOZU), yazi = typeof o.yer === 'string' && yerSayi === null && !/^-?\d+([.,]\d+)?$/.test(o.yer.trim());
    if (kim && esya) dur(`${y} hem "kim" hem "esya" var. Her iş ayrı yazılır: { ${bas}"kim": "${kim}", "yap": "..." }, { ${bas}"esya": "${esya}", "nasil": "..." }`); if (!kim && !esya) dur(`${y} "kim" veya "esya" yok. Kişinin işi: { ${bas}"kim": "${BEN}", "yap": "omuzSilk" }. Eşyanın işi: { ${bas}"esya": "termos", "nasil": "cikar" }`);
    if (kim) {
      const fazla = (['nasil', 'nereden'] as const).find((a) => !BOS.has(o[a])); if (fazla) dur(`${y} "${fazla}" eşya işidir, "kim" ile yazılmaz. Ayrı bir iş yaz: { ${bas}"esya": "...", "nasil": "..." }`);
      const yap = sec(y, 'yap', o.yap, YAPILANLAR, (ESYA_ISLERI as readonly unknown[]).includes(o.yap) ? ` "${String(o.yap)}" eşya işidir: { ${bas}"esya": "...", "nasil": "${String(o.yap)}" }` : ''), duygu = sec(y, 'duygu', o.duygu, kim === BEN ? DUYGULAR : (['sakin', 'saskin'] as const), kim === BEN ? '' : ' Yan karakterin iki çizimi vardır.'), bak = ad('bak', o.bak, [...kisiler, ...esyalar, ...YONLER], 'kişi, eşya veya yön', y);
      const nereye = `${YERLER}. Kareden çıkmak için ${Object.keys(DISARI).join(', ')}`, esyayaOturur = yap === 'otur' && kim === BEN, hedef = BOS.has(o.yer) ? null : yerSayi !== null ? yerSayi : !yazi ? sayiOku(y, 'yer', o.yer, -30, 130) : esyayaOturur ? ad('yer', o.yer, esyalar, 'eşya', y) : kim === BEN && yap === 'yuru' ? ad('yer', o.yer, [...Object.keys(m.yanlar), ...esyalar], 'kişi veya eşya', y) : dur(`${y} "yer" için "${String(o.yer)}" olmaz. Şunlardan birini yaz: ${nereye}.${kim === BEN ? ' Birinin yanına gitsin istersen "yap": "yuru" yaz.' : ''}`);
      if (yap === 'yuru' && hedef === null) dur(`${y} "yuru" için "yer" yok. Nereye yürüdüğünü yaz: ${nereye}. Örnek: { ${bas}"kim": "${kim}", "yap": "yuru", "yer": "orta" }`); if (!yap && !duygu && !bak && hedef === null) dur(`${y} "${kim}" için ne yaptığı yok. "yap", "duygu", "bak" veya "yer" yaz.`);
      return { ...bosOlan(), an, kim, yap, duygu, bak, yer: hedef };
    }
    const fazla = (['yap', 'duygu', 'bak'] as const).find((a) => !BOS.has(o[a])); if (fazla) dur(`${y} "${fazla}" kişinin işidir, "esya" ile yazılmaz. Ayrı bir iş yaz: { ${bas}"kim": "${BEN}", "${fazla}": "..." }`);
    const nasil = sec(y, 'nasil', o.nasil, ESYA_ISLERI), nereden = ad('nereden', o.nereden, esyalar, 'eşya', y); if (nereden && nasil !== 'cikar') dur(`${y} "nereden" yalnız "nasil": "cikar" ile yazılır.`); if (nereden === esya) dur(`${y} "${esya}" kendi içinden çıkamaz.`);
    let hedef: Olan['yer'] = BOS.has(o.yer) ? null : yerSayi !== null ? yerSayi : yazi ? ad('yer', o.yer, [...kisiler, ...esyalar], 'kişi veya eşya', y) : sayiOku(y, 'yer', o.yer, 0, 100); if (hedef === esya) dur(`${y} "${esya}" kendi üstünde duramaz.`); if (!nasil && hedef === null) dur(`${y} "nasil" yok. "${esya}" ne yapıyor? Şunlardan birini yaz: ${ESYA_ISLERI.join(', ')}.`);
    if ((['cikar', 'al'] as EsyaIsi[]).includes(nasil as EsyaIsi)) { if (hedef !== null && hedef !== BEN) dur(`${y} "${nasil}" eşyayı "${BEN}" karakterinin eline getirir, "yer" yazma. Yere koysun istersen sonra "birak" yaz.`); hedef = BEN; }
    else if (nasil && hedef === BEN) { if (nasil === 'uzat' || nasil === 'kulak') hedef = null; else dur(`${y} "${nasil}" ile eşya ele gelmez. Eline alsın istersen "cikar" veya "al" yaz.`); } else if (nasil === 'uzat' && hedef !== null && !(hedef in m.yanlar)) dur(`${y} "uzat" için "yer" yalnız bir yan karakterin adı olabilir: ${adlar(m.yanlar) || 'bu videoda yan karakter yok, "yer" yazma'}.`); else if (nasil === 'kulak' && hedef !== null) dur(`${y} "kulak" ile "yer" yazılmaz. "${esya}" karakterin kulağına gider.`);
    if (nasil === 'kulak' && !(m.esyalar[esya]!.boy <= 1.6 * ESYA_BOYU.kucuk) /* boyu yazılmamış eşya ortaya yakındır */) dur(`${y} "${esya}" kulağa götürülmeyecek kadar büyük. "boy" değerini "kucuk" yap.`);
    if (nasil === 'degis' && !m.esyalar[esya]!.acik) dur(`${y} "${esya}" açılamaz, açık hâli tanımlı değil. Kağıtta açık hâli varsa "esyalar" içinde "acik" ile gözünü yaz.`); return { ...bosOlan(), an, esya, nasil, nereden, yer: hedef };
  }
  function esyaIlerle({ esya: e, nasil }: Olan, y: string) {
    const yok = !h.gelen.has(e); if (nasil === 'al' && yok) dur(`${y} "${e}" sahnede yok, alınamaz. Çantadan veya arkasından çıkarıyorsa "nasil": "cikar" yaz. Yerde duruyorsa önce getir: { "esya": "${e}", "nasil": "zipla", "yer": "sag" }`);
    const tutuyor = h.elde === e || h.ikinci === e; if (nasil === 'birak' && !tutuyor) dur(`${y} "${e}" elinde değil, bırakılamaz. Önce eline al: { "esya": "${e}", "nasil": "${yok ? 'cikar' : 'al'}" }`); if ((nasil === 'degis' || nasil === 'git') && yok) dur(`${y} "${e}" sahnede yok, ${nasil === 'git' ? 'gidemez' : 'açılamaz'}. Önce getir: { "esya": "${e}", "nasil": "cikar" }`);
    if (nasil === 'git') h.gelen.delete(e); else h.gelen.add(e); if (nasil === 'degis' || nasil === '') return;
    // İki el de doluysa öbür eldeki kalkar, yenisi onun yerine gelir
    if (nasil === 'kulak' && (h.ikinci === e || (!tutuyor && h.elde))) dur(`${y} "${e}" kulağa gitmez, öbür elinde "${h.elde}" var. Önce onu bıraktır: { "esya": "${h.elde}", "nasil": "birak" }`);
    if (nasil === 'cikar' || nasil === 'al' || nasil === 'uzat' || nasil === 'kulak') { if (tutuyor) return; if (!h.elde) h.elde = e; else { if (h.ikinci) h.gelen.delete(h.ikinci); h.ikinci = e; } } else if (h.elde === e) h.elde = ''; else if (h.ikinci === e) h.ikinci = '';
  }
}

type Sahne = { plan: SahnePlani; oyun: Oyun };
const KADRAJ_ADI = { genis: 'tam boy', orta: 'belden yukarı', yakin: 'yakın' } as const;
/** Yerin sözü: yardımcı ne yazdıysa onu görür. */
const yerYaz = (v: Olan['yer']): string => (v === null ? '' : typeof v === 'string' ? ` ${v}` : ` ${Object.entries({ ...YER_SOZU, ...DISARI }).find(([, n]) => n === v)?.[0] ?? v}`);
const sozu = (g: SahnePlani['gruplar'][number], l: readonly Soz[]) => l.filter((k) => k.bas >= g.sozBas && k.bas < g.sozSon).map((k) => k.soz).join(' ');
/** Her sözde kameranın ne gösterdiği ve ne olduğu. */
export const sahneYaz = ({ plan, oyun }: Sahne, sozler: readonly Soz[]): string[] => plan.gruplar.map((g, i) => {
  const l = oyun.kamera.filter((k) => k.son > g.bas && k.ms < g.son).map((k) => `${KADRAJ_ADI[k.kadraj]}${k.bak && k.bak !== BEN ? ` (${k.bak})` : ''}`), kare = g.resim ? 'bütün resim' : l.filter((x, n) => x !== l[n - 1]).join(', '), isler = g.olaylar.map((o) => `${o.an ? `"${o.an}": ` : ''}${o.kim ? [o.kim, o.yap, o.duygu, o.bak && `${o.bak} bakar`].filter(Boolean).join(' ') : `${o.esya} ${o.nasil}${o.nereden ? ` ${o.nereden} içinden` : ''}`}${o.yer === BEN ? '' : yerYaz(o.yer)}`);
  return `${i + 1}. ${sozu(g, sozler)}\n   ${kare}${oyun.konusan.some((x) => x.bas === g.bas) ? ` | bu sözü ${g.soyleyen} söyler` : ''}${isler.length ? ` | ${isler.join(' | ')}` : ''}`;
});
/** Sahnenin özeti; videoda az şey oluyorsa söyler. */
export function sahneOzeti({ plan }: Sahne): string {
  const { gruplar: l } = plan, olay = l.flatMap((g) => g.olaylar), say = (v: string[]) => new Set(v.filter(Boolean)).size, bos = l.filter((g) => !g.olaylar.length && !g.resim).length, yan = say(olay.map((o) => (o.kim === BEN ? '' : o.kim)));
  return [`${l.length} söz, ${say(plan.mekanlar.map((m) => m.ad))} mekân, ${say(olay.map((o) => o.esya))} eşya${yan ? `, ${yan} yan karakter` : ''}.`, ...(l.length > 3 && bos > l.length / 2 ? [`${bos} sözde hiçbir şey olmuyor. Karaktere hareket, duygu veya eşya ekle.`] : [])].join(' ');
}
/** Kontrol kareleri: işlerin sonucu görünsün diye her işten biraz sonrası; bir sözden en çok üç kare. */
export const sahneAnlari = ({ plan }: Sahne, sozler: readonly Soz[]): { ms: number; no: number; soz: string }[] => plan.gruplar.flatMap((g, i) => {
  const son = Math.max(g.bas, g.son - 60), l = g.olaylar.map((o) => Math.min(son, o.ms + (o.esya ? 700 : 450))), an = (l.length ? l : [g.bas + (g.son - g.bas) * 0.6]).filter((t, n, h) => n === 0 || t - h[n - 1]! > 350), secili = an.length > 3 ? [an[0]!, an[an.length >> 1]!, an.at(-1)!] : an; return secili.map((ms) => ({ ms, no: i + 1, soz: sozu(g, sozler) }));
});
