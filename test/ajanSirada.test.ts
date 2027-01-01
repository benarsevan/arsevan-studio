/** Yardımcıya söylenen sıradaki iş: hangi kağıt eksik, hangi klasör, hangi hazır karakter? Belgelerde adı geçen her dosya, komut ve parça gerçekten vardır. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cizilecekler, hataYaz, isYaz, type IsBaglami, kabukAdi, KARAKTER_SORUSU, karakterSec, komut, metinKorunur, metinleriOku, sistemSec } from '../src/ajan/metin.ts';
import { bosDenetim, bosKlasor, CIZIMLER, DENETIM_DOSYASI, type Denetim, type Dosya, ILKLER, KAGITLAR, karakterKlasoru, klasorHali, RESIMLE, siradakiAdim, videoDosyalari } from '../src/ajan/sirada.ts';
import type { AdimDurumu } from '../src/adim.ts';
import { ArsHata } from '../src/hatalar.ts';
import { DOSYALAR } from '../src/kukla/kaynak.ts';
import { type Proje, projeCoz } from '../src/ortak.ts';

const oku = (y: string): string => readFileSync(y, 'utf8').replaceAll('\r\n', '\n'), KODLA = CIZIMLER.slice(ILKLER.length);
const dosya = (yol: string, boyut = 100, an = 5): Dosya => ({ yol, boyut, an }), kagit = (klasor: string, l: readonly string[]): Dosya[] => l.map((ad) => dosya(`${klasor}/${ad}`));
/** Bütün dosyalara bakılmış, neden verilen dışında hepsi tutmuş. */
const bakildi = (l: readonly Dosya[], bozuk: Record<string, string> = {}): Denetim => ({ ...bosDenetim(), cizimler: Object.fromEntries(l.map((d) => { const ad = d.yol.split('/').at(-1)!; return [ad, { boyut: d.boyut, an: d.an, neden: bozuk[ad] ?? '', ayrinti: bozuk[ad] ? `${ad} düzelt` : '' }]; })) });
const proje = (x: Partial<Proje> = {}): Proje => ({ ...projeCoz({ karakter: { ad: 'Hazır' }, cizim: { tur: 'hazir', kim: 'x' } }, ''), ...x }), suren = (ad: string, klasor = ''): Proje => { const p = proje({ kendi: { ad, cizim: null } }); return { ...p, karakter: { ...p.karakter, klasor } }; };
const baglam = (x: Partial<IsBaglami> = {}): IsBaglami => ({ ad: '', kayitli: [], duranlar: [], inecek: 0, dosya: videoDosyalari([], 0), metinler: metinleriOku(oku('src/ajan/resim-metinleri.md')), klasor: 'dosyalar/cem', hal: null, gorunus: '', resimle: false, yazildi: false, hazirlar: [], eskiler: [], kukla: true, sahne: null, sozler: [], karelerBakildi: false, video: '', ...x });
const durum = (adim: AdimDurumu['adim'], kimde: AdimDurumu['kimde'] = 'yardimci'): AdimDurumu => ({ adim, kimde, gelen: 0, toplam: 0, bozuk: [], yaz: '' });

describe('karakterin kağıtları', () => {
  it('kodla çizilen karakterden resim aracının ilk iki resmi istenmez, resimle çizilenden istenir', () => {
    expect(klasorHali('dosyalar/cem', [], null).l.map((x) => x.ad)).toEqual(KODLA); expect(klasorHali('dosyalar/cem', [dosya(`dosyalar/cem/${RESIMLE}`)], null).l.map((x) => x.ad)).toEqual(CIZIMLER);
  });
  it('ad yarıda değişince klasör ve sayım aynı kalır, sıradaki kağıt gelir', () => {
    const l = kagit('dosyalar/cem', KODLA.slice(0, 3)), d = bakildi(l); for (const p of [suren('Cem', 'dosyalar/cem'), suren('Kaptan Cem', 'dosyalar/cem')]) { expect(karakterKlasoru(p)).toBe('dosyalar/cem'); expect(siradakiAdim(p, l, d)).toMatchObject({ adim: 'cizim', kimde: 'yardimci', gelen: 3, toplam: KODLA.length }); expect(cizilecekler(klasorHali(karakterKlasoru(p), l, d))[0]).toBe(KODLA[3]); }
  });
  it('aynı adlı ikinci karakter ayrı klasör alır, başka klasördeki kağıtları saymaz', () => {
    const l = kagit('dosyalar/cem', KODLA), yeni = bosKlasor('Cem', l); expect(yeni).toBe('dosyalar/cem-2'); expect(bosKlasor('Cem', [...l, dosya('dosyalar/cem-2/karakter.mjs')])).toBe('dosyalar/cem-3'); expect(bosKlasor('Nermin', l)).toBe('dosyalar/nermin'); expect(siradakiAdim(suren('Cem', yeni), l, bakildi(l))).toMatchObject({ adim: 'cizim', gelen: 0 });
  });
  it('tutmayan kağıt nedeniyle söylenir ve yeniden sıraya girer', () => {
    const l = kagit('dosyalar/cem', KODLA), h = klasorHali('dosyalar/cem', l, bakildi(l, { [DOSYALAR.agiz]: 'Ağız kağıdı eksik.' })); expect(cizilecekler(h)).toEqual([DOSYALAR.agiz]); expect(isYaz(durum('cizim'), baglam({ hal: h, yazildi: true }))).toContain(`${DOSYALAR.agiz}: ${DOSYALAR.agiz} düzelt`);
  });
  it('ses varsa çizim beklenmez', () => {
    const p = projeCoz({ ...suren('Cem'), sahneler: [{ anlati: 'Merhaba.', ses: { dosya: 'ses.wav', sureMs: 1000, metin: 'Merhaba.', duyulan: [{ soz: 'Merhaba', bas: 0, son: 500 }] } }] }, ''); expect(p.sahneler[0]!.ses).not.toBeNull(); expect(siradakiAdim(p, [], null).adim).not.toBe('cizim'); expect(siradakiAdim({ ...p, sahneler: [{ ...p.sahneler[0]!, ses: null }] }, [], null).adim).toBe('cizim');
  });
});

describe('sıradaki işin yazısı', () => {
  it('hazır karakterleri verilen listeden yazar', () => { const m = isYaz(durum('karakter'), baglam({ hazirlar: [{ kim: 'biri', ad: 'Birinci' }, { kim: 'oburu', ad: 'Öbürü' }] })); for (const x of ['biri', 'Birinci', 'oburu', 'Öbürü']) expect(m).toContain(x); expect(isYaz(durum('karakter'), baglam())).not.toContain('hazır kahraman'); });
  it('kayıtlı karakter varsa önce onunla devam edilip edilmeyeceği sorulur', () => {
    const bir = isYaz(durum('karakter'), baglam({ kayitli: ['Cem'], eskiler: ['dosyalar/cem'] })), sor = bir.indexOf('Cem ile mi devam edelim, yeni karakter mi yapalım?'); expect(sor).toBeGreaterThan(-1); expect(bir.indexOf('yeni --karakter "Cem"')).toBeGreaterThan(sor); expect(bir.indexOf('taslak-1')).toBeGreaterThan(bir.indexOf('yeni --karakter')); expect(bir).toContain('karakter-ciz taslak-1 taslak-2 taslak-3'); expect(bir).not.toContain('--set');
    expect(isYaz(durum('karakter'), baglam({ kayitli: ['Cem', 'Nermin'] }))).toContain('Cem, Nermin'); expect(isYaz(durum('karakter'), baglam())).not.toContain('yeni --karakter');
  });
  it('karakterin nasıl olacağı çizmeden önce sorulur; ekrandaki hazır mesaj da bunu ister', () => {
    const l = isYaz(durum('karakter'), baglam()).split('\n'), cizilen = l.findIndex((x) => /CIZIM\.md|taslak-1/.test(x)); expect(l[0]).toBe('SIRADAKİ İŞ: karakterini sor. Cevabı gelmeden çizme.'); expect(l[1]).toContain(KARAKTER_SORUSU); expect(l[1]).toContain('Videonda ne anlatalım?'); expect(l[1]).toMatch(/Cevabını bekle\.$/); expect(cizilen).toBeGreaterThan(1);
    const k = isYaz(durum('karakter'), baglam({ kayitli: ['Cem'] })); expect(k.indexOf(KARAKTER_SORUSU)).toBeGreaterThan(k.indexOf('yeni --karakter')); expect(k.indexOf('CIZIM.md')).toBeGreaterThan(k.indexOf(KARAKTER_SORUSU));
    const m = oku('AGENTS.md').split('## Karakter\n')[1]!.split('\n## ')[0]!; expect(m.indexOf(KARAKTER_SORUSU)).toBeGreaterThan(-1); expect(m.indexOf(KARAKTER_SORUSU)).toBeLessThan(m.indexOf('CIZIM.md')); for (const x of [m, l.join(' '), k]) for (const y of ['Kişinin yazdığını yeniden sorma', '"Üç farklı karakter çiz" tarif değildir', '"Sen seç" derse', 'Tarifte yazanlar üçünde de olsun']) expect(x).toContain(y);
    for (const y of ['README.md', 'acilis/OKU.txt', 'src/ekranlar/yaptir.ts']) { expect(oku(y)).toContain('Karakterden başla. Karakterimi tarif etmediysem önce nasıl biri olacağını sor, sonra üç taslak çiz, birini ben seçeyim.'); expect(oku(y)).not.toContain('üç farklı karakter çiz'); }
  });
  it('sesi kayıtlı videoya başka hikâyenin metni yazılmaz; duyulan sözün düzeltmesi ve sessiz videonun metni geçer', () => {
    const ses = 'Kapıma bir kutu gelmiş içeri aldım komşu merak etti'.split(' ').map((soz, i) => ({ soz, bas: i * 300, son: i * 300 + 200 })); expect(metinKorunur(ses, 'Kapıma bir kutu gelmiş, içeriye aldım. Komşum merak etti.', 'Cem')).toBe(''); expect(metinKorunur([], 'Yeni hikâye.', 'Cem')).toBe('');
    const m = metinKorunur(ses, 'Sabah otobüsü kaçırdım. Durakta yağmur başladı, şemsiyem evdeydi.', 'Cem'); for (const x of ['sesi kayıtlı', 'yeni --karakter "Cem"', '--degistir']) expect(m).toContain(x); expect(metinKorunur(ses, 'Otobüsü kaçırdım.', '')).toContain('studio.cmd yeni\n');
  });
  it('kayıtlı karakter adıyla bulunur; harf farkı önemsizdir, tutmayan ad başka karakteri getirmez', () => { const l = [{ ad: 'Hörgüç', n: 1 }, { ad: 'cem', n: 2 }, { ad: 'Cem', n: 3 }]; expect(karakterSec(l, 'horguc')?.n).toBe(1); expect(karakterSec(l, 'Cem')?.n).toBe(3); expect(karakterSec(l, 'CEM')?.n).toBe(2); for (const ad of ['Ce', '', '?']) expect(karakterSec(l, ad)).toBeUndefined(); });
  it('komuta yazılan ad komutu bölmez ve karakter yine bulunur', () => {
    for (const ad of ['Ali&Veli', 'A | B', '%PATH%', 'Cem ^ 2', 'Tom "Jerry"']) { expect(kabukAdi(ad)).not.toMatch(/[&|%^<>"`$]/); expect(karakterSec([{ ad: 'Cem' }, { ad }], kabukAdi(ad))?.ad).toBe(ad); }
    expect(isYaz(durum('karakter'), baglam({ kayitli: ['Ali&Veli'] }))).toContain('yeni --karakter "Ali Veli"'); expect(kabukAdi('Hörgüç 2!')).toBe('Hörgüç 2!');
  });
  it("ad uyarısında Windows'un imleri aynı kalır; macOS ve Linux'ta ters bölüyle birlikte $ ve ters tırnak da sayılır", () => { expect(oku('studio.mjs')).toContain("(adda ${windows ? '& | % ^' : '\\\\ $ `'} varsa yerine boşluk yaz)"); });
  it('klasörde duran çizimler yeniden çizdirilmeden önerilir', () => { expect(isYaz(durum('sahne'), baglam({ duranlar: ['dosyalar/mekan.png'] }))).toContain('dosyalar/mekan.png'); expect(isYaz(durum('sahne'), baglam())).not.toContain('Klasörde duran'); });
  it('ikinci videonun dosyaları yeni ad alır, önceki videonunkilerin üzerine yazılmaz', () => {
    const eski = [dosya('dosyalar/mekan.png', 9, 10), dosya('dosyalar/mekan.mjs', 9, 10), dosya('dosyalar/kurgu.json', 9, 12), dosya('dosyalar/senaryo.txt', 9, 5), dosya('dosyalar/cem/esya.png', 9, 1)]; expect(videoDosyalari(eski, 0)).toMatchObject({ mekan: 'dosyalar/mekan', kurgu: 'dosyalar/kurgu' });
    const iki = videoDosyalari(eski, 20); expect(iki).toEqual({ mekan: 'dosyalar/mekan-2', esya: 'dosyalar/esya', yan: 'dosyalar/yan', kurgu: 'dosyalar/kurgu-2', senaryo: 'dosyalar/senaryo-2' }); expect(videoDosyalari([...eski, dosya('dosyalar/mekan-2.png', 9, 25)], 20).mekan).toBe('dosyalar/mekan-2'); expect(videoDosyalari([...eski, dosya('dosyalar/mekan-2.png', 9, 25)], 30).mekan).toBe('dosyalar/mekan-3');
    const yer = isYaz(durum('sahne'), baglam({ dosya: iki })); expect(yer).toContain('dosyalar/mekan-2.mjs olarak kaydet'); expect(yer).toContain('ciz dosyalar/mekan-2.mjs dosyalar/esya.mjs'); expect(yer).not.toContain('dosyalar/mekan.mjs'); expect(isYaz(durum('hikaye'), baglam({ dosya: iki }))).toContain('senaryo dosyalar/senaryo-2.txt'); expect(isYaz(durum('video', 'kisi'), baglam({ dosya: iki }))).toContain('kurgu --dosya dosyalar/kurgu-2.json');
    expect(isYaz(durum('sahne'), baglam({ dosya: iki, sahne: { metin: [], sorun: true, bozuk: ['dosyalar/kutular.png'] } }))).toContain('ciz dosyalar/kutular.mjs');
  });
  it('diske yazılamayan işte komutun yeniden çalıştırılacağı söylenir, öbür hatalar olduğu gibi yazılır', () => { expect(hataYaz(new ArsHata('ARS-202'))).toMatch(/yapılmış sayma\. Aynı komutu yeniden çalıştır/); expect(hataYaz(new ArsHata('ARS-202'))).not.toContain('sayfayı'); expect(hataYaz(new Error('Kutu elinde değil.'))).toBe('Kutu elinde değil.'); });
  it('ses parçası inmediyse kişiden önce onay istenir', () => { for (const kim of ['kisi', 'yardimci'] as const) { expect(isYaz(durum('ses', kim), baglam({ inecek: 199 }))).toMatch(/^SIRADAKİ İŞ: [^\n]+\nÖnce kişiye sor: "Sesini yazıya dökmek için 199 MB'lık bir dosya inecek, bir kez iner\. İndireyim mi\?" Cevabını bekle\. Daha önce evet dediyse sorma\./); expect(isYaz(durum('ses', kim), baglam())).not.toContain('İndireyim'); } });
  it('ses parçası inmediyse kayıtlı sesi koymadan önce de onay istenir; inecek bir şey yoksa senaryo işi eskisi gibi yazılır', () => {
    const once = ['SIRADAKİ İŞ: senaryo.', 'Kişinin anlattığını 20-40 saniyelik konuşmaya çevir, 50-90 kelime. Kısa video isterse 15-20 saniye, 35-45 kelime. Nasıl yazılacağı AGENTS.md "Senaryo" bölümündedir. Metni kişiye göster ve sor: "Bunu kendi sesinle okuyacaksın. Değiştirmek istediğin yer var mı?" Cevabını bekle.', 'Onaylayınca dosyalar/senaryo.txt dosyasına yaz. Bitince: .\\studio.cmd senaryo dosyalar/senaryo.txt', 'Kişi sesini zaten kaydettiyse senaryo yazma: .\\studio.cmd ses dosyalar/<ses dosyası>'].join('\n');
    expect(isYaz(durum('hikaye'), baglam())).toBe(once); expect(once).not.toMatch(/İndireyim|MB/); expect(isYaz(durum('hikaye'), baglam({ inecek: 199 }))).toBe(`${once}\nSes dosyasını koymadan önce kişiye sor: "Sesini yazıya dökmek için 199 MB'lık bir dosya inecek, bir kez iner. İndireyim mi?" Cevabını bekle. Daha önce evet dediyse sorma.`);
  });
  it('AGENTS.md inecek dosyanın sorusunu taşımaz, program sordurursa sorulmasını söyler', () => { const m = oku('AGENTS.md'); expect(m).toContain('Ses bilgisayarda yazıya dökülür. Program bir dosya indirmeyi sordurursa kişiye bir kez sor, evet deyince yeniden sorma.'); expect(m).not.toMatch(/199 MB|İndireyim mi/); });
  it('biten videodan sonra aynı karakterle devam komutu verilir', () => { expect(isYaz(durum('video', 'kisi'), baglam({ ad: 'Cem' }))).toContain('yeni --karakter "Cem"'); });
  it('resim aracına verilecek metin her çizim için vardır', () => { const m = metinleriOku(oku('src/ajan/resim-metinleri.md')); for (const ad of [...CIZIMLER, 'mekan.png', 'esya.png', 'yan.png']) expect(m.get(ad)?.metin.length ?? 0, ad).toBeGreaterThan(40); });
  it("macOS ve Linux'ta komutlar ./studio.sh diye yazılır; sistem bildirilmezse Windows'taki yazılış kalır", () => {
    expect(komut('sirada')).toBe('.\\studio.cmd sirada'); expect(komut('sirada', 'win32')).toBe('.\\studio.cmd sirada'); expect(komut('sirada', 'darwin')).toBe('./studio.sh sirada');
    try { for (const sistem of ['darwin', 'linux']) { sistemSec(sistem); const m = (['karakter', 'hikaye', 'ses', 'sahne', 'video'] as const).map((a) => isYaz(durum(a), baglam({ resimle: true }))).join('\n'); expect(m).toContain('Bitince: ./studio.sh sirada'); expect(m).toContain('./studio.sh kareler'); expect(m).not.toContain('studio.cmd'); } } finally { sistemSec(); }
    expect(isYaz(durum('video'), baglam())).toContain('.\\studio.cmd kareler');
  });
  it('kendi karakteri sürmeyen videoda önce karakter sorulur', () => { expect(siradakiAdim(proje(), [], null)).toMatchObject({ adim: 'karakter', kimde: 'yardimci' }); expect(isYaz(durum('karakter'), baglam())).toMatch(/Kişiye sor:[^]*taslak-1[^]*taslak-3/); });
});

describe('belgelerdeki adlar', () => {
  const agents = oku('AGENTS.md'), cizim = oku('CIZIM.md'), yazilar = `${agents}\n${cizim}\n${(['karakter', 'hikaye', 'ses', 'sahne', 'video'] as const).flatMap((a) => [isYaz(durum(a), baglam()), isYaz(durum(a, 'kisi'), baglam())]).join('\n')}`;
  it('geçen her komut studio.mjs dosyasında vardır', () => { const s = oku('studio.mjs'), l = new Set([...yazilar.matchAll(/studio\.cmd ([a-z][a-z-]*)/g)].map((m) => m[1]!)); expect(l.size).toBeGreaterThan(5); for (const k of l) expect(s, k).toMatch(new RegExp(`(^|[\\s{,'"])${k}['"]?\\s*:`, 'm')); });
  it('kişiye aynen söylenen sözlerde yardımcının terimi, komutu ve dosya biçimi geçmez', () => {
    const l = [...`${yazilar}\n${oku('src/ajan/isci.ts')}\n${oku('studio.mjs')}\n${oku('studio.cmd')}\n${oku('studio.sh')}`.matchAll(/(?:söyle|sor)(?:, onay bekleme)?: "([^"\n]+)"/g)].map((m) => m[1]!); expect(l.length).toBeGreaterThan(12); for (const x of l) expect(x).not.toMatch(/kurgu|kadraj|çekim|taslak|senaryo|parça|komut|\.mjs|\.json|studio\.(?:cmd|sh)|—/i);
  });
  it('geçen her cizim dosyası vardır, her hazır mekân ve karakter örneği anlatılır', () => {
    for (const m of yazilar.matchAll(/cizim\/[\w/-]+\.(?:mjs|md)/g)) expect(statSync(m[0]).isFile(), m[0]).toBe(true); for (const ad of readdirSync('cizim/ornek')) expect(cizim, ad).toContain(ad.endsWith('.mjs') ? ad : `cizim/ornek/${ad}/karakter.mjs`);
  });
  it('geçen her hazır parça ve örnekteki her içe aktarma cizim/sahne.mjs içinde vardır', () => {
    const var_ = new Set([...oku('cizim/sahne.mjs').matchAll(/^export .*$/gm)].flatMap((m) => [...m[0].matchAll(/(?:const|let|function|,) (\w+)(?= =|\()/g)].map((x) => x[1]!))); const liste = cizim.split('## Hazır parçalar')[1]!, adlar = [...liste.matchAll(/`(\w+)`/g)].map((m) => m[1]!).filter((x) => !['ayna', 'don', 'uzak', 'ciz'].includes(x)); expect(adlar.length).toBeGreaterThan(40);
    for (const ad of [...adlar, ...[...cizim.matchAll(/import \{([^}]+)\} from '\.\.\/cizim\/sahne\.mjs'/g)].flatMap((m) => m[1]!.split(',').map((x) => x.trim()))]) expect(var_.has(ad), ad).toBe(true);
  });
  it('kağıt adları ve denetim dosyası kişiye anlatılan sırayla aynıdır', () => { expect(KAGITLAR.every((ad) => CIZIMLER.includes(ad))).toBe(true); expect(DENETIM_DOSYASI).toBe('denetim.json'); });
});
