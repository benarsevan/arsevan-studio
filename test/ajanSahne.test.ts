import { describe, expect, it } from 'vitest';
import { bulunamayanYaz, cekimleriOku, filmSorunu, saklanan } from '../src/ajan/cekim.ts';
import { malzemeDegis, malzemeOku, malzemeYollari, sahneYaz } from '../src/ajan/sahne.ts';
import { oyunKur, sahnePlani } from '../src/cekim/sahne-plan.ts';
import { bosMalzeme, bosOlan, type SahneMalzemesi } from '../src/cekim/sahne-tur.ts';
import { bosCekim } from '../src/cekim/tur.ts';
import { cekimCoz, projeCoz } from '../src/ortak.ts';
import { kurguDosyalari } from '../sunucu/komut.ts';

const IZ = '0123456789abcdef'.repeat(4), KURGU = {
  mekanlar: { çöl: { resim: 'dosyalar/col.png', yer: 72 } }, yanlar: { Uzun: { kagit: 'dosyalar/yan.png', sira: 1 } },
  esyalar: { termos: { kagit: 'dosyalar/esya.png', sira: 1, acik: 2, boy: 22, buhar: true }, çanta: { kagit: 'dosyalar/esya.png', sira: 4 } },
}, M = malzemeOku(KURGU), cek = (l: unknown[], m: SahneMalzemesi = M) => cekimleriOku(l, [], [], m), bir = (o: unknown, soz = 'Su yok dedim, çay var') => () => cek([{ soz, olanlar: [o] }]);

describe('mekânlar, eşyalar ve yan karakterler', () => {
  it('adları sadeleştirir, taslağın kabul ettiği biçime girer', () => {
    expect(Object.keys(M.mekanlar)).toEqual(['col']); expect(malzemeYollari(M)).toEqual(['dosyalar/col.png', 'dosyalar/esya.png', 'dosyalar/yan.png']);
    const y = projeCoz({ malzeme: malzemeDegis(M, (a) => saklanan(a, IZ)) }, 'a').malzeme; expect(y).toEqual({ mekanlar: { col: { resim: saklanan('col.png', IZ), yer: 72, on: '' } }, yanlar: { uzun: { kagit: saklanan('yan.png', IZ), sira: 1, boy: 90 } }, esyalar: { termos: { kagit: saklanan('esya.png', IZ), sira: 1, acik: 2, boy: 22, buhar: true }, canta: { kagit: saklanan('esya.png', IZ), sira: 4, acik: 0, boy: 20, buhar: false } } });
  });
  it('dosyada yazılmayan bölüm öncekinden kalır', () => { expect(malzemeOku({ mekanlar: { ev: 'dosyalar/ev.png' } }, M)).toMatchObject({ mekanlar: { ev: { resim: 'dosyalar/ev.png' } }, esyalar: M.esyalar, yanlar: M.yanlar }); });
  it('iş başlamadan bütün kağıtları arar', () => { expect(kurguDosyalari(KURGU)).toEqual(['dosyalar/col.png', 'dosyalar/esya.png', 'dosyalar/yan.png']); });
  it.each<[unknown, string]>([
    [{ mekanlar: ['dosyalar/col.png'] }, '"mekanlar" adıyla yazılır. Örnek:'], [{ mekanlar: { col: {} } }, '"resim" yok'], [{ esyalar: { termos: { kagit: 'd/e.png' } } }, '1 sol üst, 2 sağ üst'], [{ esyalar: { termos: { kagit: 'd/e.png', sira: 5 } } }, '"sira" 0 ile 4 arasında'],
    [{ esyalar: { termos: { kagit: 'd/e.png', sira: 1, acik: 1 } } }, 'aynı göz olamaz'], [{ esyalar: { termos: { kagit: 'd/e.png', sira: 1, buhar: true } } }, '"buhar" yalnız eşya açıkken'], [{ yanlar: { ben: { kagit: 'd/y.png', sira: 1 } } }, '"ben" ad olamaz'], [{ yanlar: { termos: { kagit: 'd/y.png', sira: 1 } }, esyalar: { termos: { kagit: 'd/e.png', sira: 1 } } }, 'hem eşyanın hem yan karakterin'],
    [{ yanlar: { a: { kagit: 'd/y.png', sira: 1 }, b: { kagit: 'd/y.png', sira: 2 }, c: { kagit: 'd/z.png', sira: 1 } } }, 'en çok 2 tane'],
  ])('yanlışı nasıl düzeleceğiyle söyler: %j', (g, soz) => { expect(() => malzemeOku(g as Record<string, unknown>)).toThrow(soz); });
});

describe('sözde olanlar', () => {
  it('yalnız sözü yazılmış çekim geçerlidir, tek mekân kendiliğinden gelir', () => { expect(cek([{ soz: 'Ben deveyim' }, { soz: 'kırk gün' }])).toEqual([{ ...bosCekim('Ben deveyim'), mekan: 'col' }, bosCekim('kırk gün')]); expect(cekimleriOku([{ soz: 'x' }], [], [], bosMalzeme())).toEqual([bosCekim('x')]); });
  it('işleri okur, taslak olduğu gibi kabul eder', () => {
    const l = cek([{ soz: 'Ben deveyim, kırk gün susuz dururum.', mekan: 'Çöl', kadraj: 'genis', gun: 'ogle', olanlar: [{ kim: 'ben', yap: 'yuru', yer: 45 }, { an: 'kırk', kim: 'ben', yap: 'goster', duygu: 'bikkin' }, { kim: 'uzun', yer: '80' }] }, { soz: 'Su yok dedim, çay var.', bak: 'termos', olanlar: [{ an: 'Çay', esya: 'termos', nasil: 'cikar', nereden: 'çanta', yer: 'ben' }, { an: 'var', kim: 'uzun', duygu: 'saskin' }] }, { soz: 'Bak sıcak', olanlar: { an: 'sıcak', esya: 'termos', nasil: 'degis' } }, { soz: 'Yere koydum', olanlar: [{ esya: 'termos', nasil: 'birak' }] }]);
    expect(l[0]).toMatchObject({ mekan: 'col', kadraj: 'genis', gun: 'ogle', olanlar: [{ ...bosOlan(), kim: 'ben', yap: 'yuru', yer: 45 }, { ...bosOlan(), an: 'kırk', kim: 'ben', yap: 'goster', duygu: 'bikkin' }, { ...bosOlan(), kim: 'uzun', yer: 80 }] }); expect(l[1]!.olanlar[0]).toEqual({ ...bosOlan(), an: 'Çay', esya: 'termos', nasil: 'cikar', nereden: 'canta', yer: 'ben' }); expect(l.map(cekimCoz)).toEqual(l);
  });
  it.each<[unknown, string]>([
    [{ an: 'termos', kim: 'ben', yap: 'dur' }, '"an" için "termos" bu sözde geçmiyor, en yakını'], [{ kim: 'Cem', yap: 'dur' }, '"Cem" diye bir kişi yok. Tanımlı olanlar: ben, uzun.'], [{ esya: 'bardak', nasil: 'cikar' }, 'Tanımlı olanlar: termos, canta.'], [{ an: 'çay', kim: 'ben', yap: 'tut', esya: 'termos' }, 'Her iş ayrı yazılır'], [{ an: 'çay' }, '"kim" veya "esya" yok'],
    [{ kim: 'ben', yap: 'cikar' }, '"cikar" eşya işidir'], [{ kim: 'ben', yap: 'yuru' }, '"yuru" için "yer" yok'], [{ kim: 'ben' }, 'ne yaptığı yok'], [{ kim: 'uzun', duygu: 'kizgin' }, 'Yan karakterin iki çizimi vardır'], [{ kim: 'uzun', yap: 'yuru', yer: 'ben' }, '"yer" için "ben" olmaz'], [{ kim: 'ben', yap: 'yuru', yer: 200 }, '-30 ile 130 arasında'],
    [{ esya: 'termos', duygu: 'saskin' }, 'kişinin işidir'], [{ esya: 'termos' }, '"nasil" yok'], [{ esya: 'termos', nasil: 'dus', nereden: 'canta' }, 'yalnız "nasil": "cikar"'], [{ esya: 'termos', nasil: 'cikar', yer: 60 }, '"yer" yazma'], [{ esya: 'termos', nasil: 'dus', yer: 'ben' }, 'ile eşya ele gelmez'], [{ esya: 'canta', nasil: 'degis' }, 'açık hâli tanımlı değil'],
    [{ esya: 'termos', nasil: 'birak' }, 'elinde değil, bırakılamaz'], [{ esya: 'termos', nasil: 'al' }, 'sahnede yok, alınamaz'], [{ esya: 'termos', nasil: 'degis' }, 'sahnede yok, açılamaz'], [{ kim: 'ben', yap: 'ucur' }, '"yap" için "ucur" olmaz'],
    [{ esya: 'termos', nasil: 'kulak', yer: 60 }, '"kulak" ile "yer" yazılmaz'], [{ esya: 'termos', nasil: 'kulak' }, 'kulağa götürülmeyecek kadar büyük'], [{ esya: 'canta', nasil: 'kulak' }, '"boy" değerini "kucuk" yap'],
  ])('yanlış işi sözüyle ve doğrusuyla söyler: %j', (o, soz) => { expect(bir(o)).toThrow(soz); expect(bir(o)).toThrow('1. çekimde ("Su yok dedim, çay var") 1. işte'); });
  it('eşyanın hâli işlerin sesteki sırasıyla ilerler', () => { expect(() => cek([{ soz: 'Önce açtım sonra kapattım', olanlar: [{ an: 'sonra', esya: 'termos', nasil: 'degis' }, { an: 'Önce', esya: 'termos', nasil: 'cikar' }] }])).not.toThrow(); expect(() => cek([{ soz: 'aldım', olanlar: [{ esya: 'termos', nasil: 'cikar' }] }, { soz: 'gitti', olanlar: [{ esya: 'termos', nasil: 'git' }] }, { soz: 'bıraktım', olanlar: [{ esya: 'termos', nasil: 'birak' }] }])).toThrow('elinde değil'); });
  it('birden çok mekân varsa ilk çekimde sorar, tanımsız mekânda adları sayar', () => { const m = malzemeOku({ mekanlar: { ev: 'd/ev.png', sokak: 'd/s.png' } }); expect(() => cek([{ soz: 'x' }], m)).toThrow('İlk çekimde hikâyenin nerede başladığını yaz: "ev", "sokak".'); expect(() => cek([{ soz: 'x', mekan: 'okul' }], m)).toThrow('"okul" diye bir mekân yok. Tanımlı olanlar: ev, sokak.'); });
  it('eski alanın yerine ne yazılacağını söyler, bütün sahne resmini kabul eder', () => { expect(() => cek([{ soz: 'x', poz: 'saskin' }])).toThrow('"poz" bu karakterde kullanılmaz. Karakter kendisi oynar.'); expect(() => cek([{ soz: 'x', kamera: 'yaklas' }])).toThrow('"kadraj"'); expect(cek([{ soz: 'x', resim: 'd/s.png', kamera: 'yaklas' }])[0]).toMatchObject({ resim: 'd/s.png', kamera: 'yaklas' }); expect(() => cek([{ soz: 'x', resim: 'd/s.png', olanlar: [{ kim: 'ben', yap: 'dur' }] }])).toThrow('bütün kareyi kaplar'); });
  it('öbür kişinin sözünü adıyla okur; "ben" anlatan karakterdir, tanımsız kişide ne yapılacağını söyler', () => {
    const l = cek([{ soz: 'Merdiveni çıktım.', soyleyen: 'ben', olanlar: [{ kim: 'uzun', yap: 'yuru', yer: 'sag' }] }, { soz: 'Asansör çalışıyordu.', soyleyen: 'Uzun' }, { soz: 'Bir şey demedim.' }]); expect(l.map((x) => x.soyleyen)).toEqual(['', 'uzun', '']); expect(l.map(cekimCoz)).toEqual(l);
    const sozler = l.flatMap((x) => x.soz.split(' ')).map((soz, i) => ({ soz, bas: i * 600, son: i * 600 + 500 })), plan = sahnePlani(sozler, l, 5000), y = sahneYaz({ plan, oyun: oyunKur(plan, M, { boy: 100, bacak: 45 }) }, sozler); expect(y.map((x) => x.includes('bu sözü uzun söyler'))).toEqual([false, true, false]);
    expect(() => cek([{ soz: 'x', soyleyen: 'teyze' }])).toThrow('"soyleyen" için "teyze" diye bir kişi yok. Tanımlı olanlar: ben, uzun. Öbür kişiyi kurgu dosyasının başında tanımla: "yanlar"'); expect(() => cek([{ soz: 'x', resim: 'd/s.png', soyleyen: 'uzun' }])).toThrow('"soyleyen" görünmez');
  });
  it('belgedeki gibi iki söze ayrılan "yere koydum, üstüne oturdum" ve büyük kutuyu getirip almak kabul edilir', () => {
    const m = malzemeOku({ mekanlar: { ev: 'd/ev.png' }, esyalar: { kutu: { kagit: 'd/e.png', sira: 1, boy: 'buyuk' } } }); expect(cek([{ soz: 'Bir kutu geldi.', olanlar: [{ esya: 'kutu', nasil: 'kay', yer: 'sag' }] }, { soz: 'Aldım.', olanlar: [{ esya: 'kutu', nasil: 'al' }] }, { soz: 'Yere koydum,', olanlar: [{ esya: 'kutu', nasil: 'birak' }] }, { soz: 'üstüne oturdum.', olanlar: [{ kim: 'ben', yap: 'otur', yer: 'kutu' }] }], m)).toHaveLength(4);
  });
  it('parça kağıtları olmayan karakterde sahne dili yerine ne yapılacağını söyler', () => { expect(() => cekimleriOku([{ soz: 'x', kadraj: 'genis' }], ['saskin'])).toThrow('parça kağıtları yok'); });
  it('bozuk kağıdı ve duyulmayan kelimeyi adıyla yazar', () => { const m = malzemeDegis(M, (a) => saklanan(a, IZ)); expect(filmSorunu({ ad: saklanan('esya.png', IZ), neden: '2. göz boş.' }, [], [], m)).toBe('esya.png: 2. göz boş. Yalnız bu resmi yeniden çiz.'); const x = { soz: 'çay', yakin: '' }; expect(bulunamayanYaz({ cekimler: [], yazilar: [], efektler: [], bulunamayan: [x] }, [x])[1]).toContain('"an": "çay"'); });
});
