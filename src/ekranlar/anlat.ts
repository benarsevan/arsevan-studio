/** 3. ekran: bölümün sesi. Bir bölüm ve bir kayıt video için yeter. */
import { alan, baglanti, dosyaSec, dugme, h, katli, RESIM, secim, SES } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { bosSahne, EN_COK_SAHNE, KADRAJLAR, MIZACLAR, type Sahne, SINIR } from '../ortak.ts';
import { AcilmayanKayit, kaydet, type Kayit, sesAc } from '../ses/kayit.ts';
import { mikrofonSatiri } from './mikrofonSatiri.ts';
import { arkaPlanPenceresi, metinPenceresi } from './metin.ts';
import { type Baglam, cekimliVideo, duyuru, geriKoy, geriSatiri, geriSil, type Panel, saniye } from './ortak.ts';
import { bagliMi, yaptirPenceresi } from './yaptir.ts';
import { yazdir, yazdirPaneli } from './yazdir.ts';

/** mesgul: ses hazırlanıyor veya mikrofon açılıyor; bitmeden ikinci kayıt başlamaz. doldu: son kayıt süre sınırında kesildi. */
let yaziAcik = false, mesgul = false, doldu = false, sonHata: unknown = null, kayitta = false;
/** Süren temizleme. uzadi: kişi ham sesle devam etmeyi seçebilir. */
let temizlik: { dur: AbortController; uzadi: boolean } | null = null;
/** Çoğu kayıt bir iki saniyede temizlenir; bundan uzun sürerse kişi beklemek zorunda kalmaz (ms). */
const UZADI = 4000;
async function temizlet(b: Baglam, s: Sahne): Promise<void> {
  const bu: NonNullable<typeof temizlik> = { dur: new AbortController(), uzadi: false }, goster = () => { if (b.ekran === 2) b.tazele(); }, sayac = setTimeout(() => { bu.uzadi = true; goster(); }, UZADI); temizlik = bu; goster();
  try { await b.d.sesTemizle(s, bu.dur.signal); } catch (x) { if (!bu.dur.signal.aborted) throw x; } finally { clearTimeout(sayac); temizlik = null; }
}
/** Temizleme veya yazıya dökme hatası; kayıt yenidir ve yerindedir. */
const yaziHatasi = (x: unknown) => x instanceof ArsHata && /^ARS-(307|7)/.test(x.kod);
/** Mikrofon açıkken sayfa kapanırsa tarayıcı sorsun. */
export const kaydediliyor = () => kayitta || mesgul;
/** İki kayıt arasında gidip gelinir; hiçbiri kaybolmaz. */
function kayitDegisti(b: Baglam, s: Sahne, oteki: NonNullable<Sahne['ses']>, yeni = true): void { geriKoy(b, yeni ? 'Yeni kaydın kondu.' : 'Önceki kaydın kondu.', () => { const simdiki = s.ses; b.d.sesDegis(s, oteki); void b.d.hazirla(); if (simdiki) kayitDegisti(b, s, simdiki, !yeni); }, yeni ? 'Önceki kayda dön' : 'Yeni kayda dön'); }
/** Sesi bölüme koyar. Ekran değişse de, taslak kapanmak üzere olsa da iş biter; eski ses geri alınabilir. */
function sesiKoy(b: Baglam, s: Sahne, ses: Promise<Float32Array>, ad: string): void {
  const { d } = b, eski = s.ses; mesgul = true; sonHata = null; b.tazele();
  d.surec = (async () => { try { await d.sesKoy(s, await ses, ad); await temizlet(b, s).catch((x: unknown) => console.error(x)); if (eski) kayitDegisti(b, s, eski); } catch (x) { sonHata = x; doldu = false; } finally { mesgul = false; b.tazele(); } })();
}
/** Yapay zekâsı bağlı olan kişinin metnini o yazar. Öbür kişi ChatGPT'nin sitesinden kopyalar; klasör yolu o pencerenin altındadır. */
const metniYazdir = (b: Baglam): void => { if (bagliMi()) klasorden(b); else metinPenceresi(b, () => klasorden(b)); }, klasorden = (b: Baglam): void => yaptirPenceresi({ baslik: 'Metni yapay zekâma yazdır', konu: { deger: b.d.proje.konu, degisti: (v) => b.d.degistir((p) => { p.konu = v; }) }, mesaj: () => `Bu klasördeki AGENTS.md dosyasını oku. Son videomun konuşma metnini yaz, önce bana göster. ${b.d.proje.konu.trim() ? `Videonun konusu: ${b.d.proje.konu.trim()}` : 'Videonun konusunu bana sor.'}`, olmazsa: { soz: 'Metni ChatGPT’nin sitesinde de yazdırabilirsin. Cevabını kopyalayıp buraya yapıştırırsın.', yazi: 'Siteden yapıştıracağım', git: () => metinPenceresi(b, () => klasorden(b)) } });
export function anlatEkrani(b: Baglam): Panel {
  const { d, o } = b, l = d.proje.sahneler, i = (b.sahne = Math.min(b.sahne, l.length - 1)), s = l[i]!, bilgi = duyuru(), hazirSes = d.sahneSesi(i), baska = l.some((x, n) => n !== i && x.ses); o.sahne = i; b.cikista(() => { o.sahne = -1; if (b.ekran !== 2) { geriSil(); sonHata = null; doldu = false; } });
  const ustune = (n: number) => { b.sahne = n; o.dur(); document.querySelector('.icerik')!.scrollTop = 0; sonHata = null; doldu = false; b.tazele(); }, /** kaydı olmayan sıradaki bölüm */ eksik = [...l.keys()].filter((n) => !l[n]!.ses && n !== i).sort((x, y) => Number(x < i) - Number(y < i) || x - y)[0] ?? -1, videoya = dugme('Videoya geç', () => b.git(3), 'sade'), dosya = dosyaSec('Ses dosyası seç', SES, (f) => { doldu = false; sesiKoy(b, s, sesAc(f[0]!, true), f[0]!.name); }, 'sade');
  const sekmeler = l.length > 1 && h('div', { sinif: 'sekmeler', role: 'group', 'aria-label': 'Bölümler' }, ...l.map((x, n) => h('button', { type: 'button', 'aria-pressed': n === i ? 'true' : 'false', onclick: () => ustune(n) }, `${n + 1}. bölüm`, !x.ses && h('small', {}, 'kaydedilmedi'))));
  const yazi = (yaziAcik || s.anlati) && alan(s.ses?.duyulan.length ? 'Altyazın, yanlış varsa düzelt' : 'Okuyacağın metin', { deger: s.anlati, satir: 3, enCok: SINIR.anlati, degisti: (v) => d.degistir(() => { s.anlati = v; if (!v.trim()) s.sesten = false; }) });
  const resmiKaldir = () => { const eski = s.resim; d.degistir(() => { s.resim = ''; }); geriKoy(b, 'Resim kaldırıldı.', () => d.degistir(() => { s.resim = eski; })); b.tazele(); };
  const ayar = !cekimliVideo(d.proje) && katli('Bu bölümün görüntüsünü değiştir', secim('Karakter ne kadar yakından görünsün?', KADRAJLAR, s.kadraj, (v) => d.degistir(() => { s.kadraj = v; })), secim('Nasıl konuşsun?', MIZACLAR, d.proje.mizac, (v) => d.degistir((p) => { p.mizac = v; })), h('div', { sinif: 'sira' }, dosyaSec(s.resim ? 'Bu bölümün resmini değiştir' : 'Bu bölüme ayrı resim koy', RESIM, (f) => { const eski = s.resim; d.resimKoy(i, f[0]!).then(() => { if (eski) geriKoy(b, 'Yeni resim kondu.', () => d.degistir(() => { s.resim = eski; }), 'Önceki resme dön'); b.tazele(); }, bilgi.hata); }, 'sade'), s.resim && dugme('Resmi kaldır', resmiKaldir, 'sade'), dugme('Bu bölümün resmini ChatGPT’ye çizdir', () => arkaPlanPenceresi(b), 'sade')));
  const sil = l.length > 1 && dugme('Bölümü sil', () => { d.degistir((p) => { p.sahneler.splice(i, 1); }); geriKoy(b, `${i + 1}. bölüm silindi.`, () => { d.degistir((p) => { p.sahneler.splice(i, 0, s); }); b.sahne = i; }, 'Geri al', true); ustune(Math.max(0, i - 1)); }, 'sade');
  const ekle = () => { /* son boş yer dolunca silinen bölüm geri gelemez */ if (l.length + 1 >= EN_COK_SAHNE) geriSil(true); d.degistir((p) => { p.sahneler.splice(i + 1, 0, bosSahne()); }); ustune(i + 1); }, ekleDugmesi = l.length < EN_COK_SAHNE && dugme('Bir bölüm daha ekle', ekle, 'sade'), bolumler = sil && katli('Bölümler', h('div', { sinif: 'sira' }, (s.ses || baska) && ekleDugmesi, sil)), kayda = () => void baslat(b, i, bilgi); if (sonHata) bilgi.hata(sonHata);
  if (mesgul && temizlik) { const { dur, uzadi } = temizlik; return { govde: [sekmeler, h('p', { sinif: 'buyuk', role: 'status' }, 'Kaydın saklandı. Arkadaki gürültüyü siliyorum.'), h('progress', { 'aria-label': 'Ses temizleniyor' }), uzadi && h('p', {}, 'Beklenenden uzun sürüyor. Beklemek istemezsen gürültüyü sonra da silebilirsin.'), uzadi && h('div', { sinif: 'sira' }, dugme('Beklemeden devam et', () => dur.abort(), 'orta'))], geri: null }; }
  if (mesgul) return { govde: [sekmeler, h('p', { sinif: 'buyuk', role: 'status' }, 'Ses hazırlanıyor.')], geri: null };
  const yazilamadi = (x: unknown) => { sonHata = x; yaziAcik = true; b.tazele(); }, yaziyor = yazdirPaneli(b, s, yazilamadi, () => { yaziAcik = true; b.tazele(); }); if (yaziyor) return yaziyor;
  const isle = (x: Promise<unknown>) => { x.then(b.tazele, (h: unknown) => { sonHata = h; b.tazele(); }); }, temizle = () => { mesgul = true; sonHata = null; b.tazele(); const x = temizlet(b, s).finally(() => { mesgul = false; }); d.surec = x.catch(() => undefined); isle(x); };
  const ses = s.ses && hazirSes && (s.ses.oteki ? secim('Hangi kayıt kullanılsın?', { temiz: 'Gürültüsü silinmiş', ham: 'İlk hâli' }, s.ses.temiz ? 'temiz' : 'ham', (v) => { o.dur(); isle(d.sesSec(s, v === 'temiz')); }) : h('div', { sinif: 'uyari bilgi' }, h('span', {}, 'Arkadaki gürültü silinmedi.'), dugme('Gürültüyü sil', temizle, 'sade'))); if (s.ses?.oteki && ses) ses.classList.add('satir');
  const ust = [sekmeler, bilgi.yer, sonHata instanceof AcilmayanKayit && h('div', { sinif: 'uyari bilgi' }, h('span', {}, 'Kaydın silinmedi.'), baglanti('Kaydımı indir', sonHata.adres, 'sade', { download: 'kaydim.webm' })), geriSatiri(b)];
  if (s.ses) return {
    govde: [...ust, doldu && h('p', { sinif: 'uyari' }, '60 saniye doldu. Buraya kadar söylediklerin saklandı, kalanını yeni bir bölümde söyle.'), h('p', { sinif: 'buyuk' }, !hazirSes ? 'Bu kayıt açılamadı.' : sonHata && !yaziHatasi(sonHata) ? `Önceki kaydın duruyor, ${saniye(s.ses.sureMs)}.` : `Kaydın hazır, ${saniye(s.ses.sureMs)}.`), !hazirSes && h('p', { sinif: 'uyari' }, 'Dosya silinmedi. Sayfayı yenile veya yeniden kaydet.'), h('div', { sinif: 'sira' }, hazirSes && dugme('Dinle', () => void o.film([d.film().find((x) => x.sahne === s)!]).catch(bilgi.hata), 'orta'), dugme('Yeniden kaydet', kayda, 'orta'), dosya), !(sonHata && yaziHatasi(sonHata)) && mikrofonSatiri(bilgi.hata), ses, s.anlati.trim() && s.ses.metin !== s.anlati && !s.ses.duyulan.length && h('p', { sinif: 'uyari' }, 'Yazını kayıttan sonra değiştirdin. Kaydında hâlâ eskisi duyuluyor.'), yazi, h('div', { sinif: 'sira' }, hazirSes && !s.ses.duyulan.length && dugme(s.anlati.trim() && !s.sesten ? 'Altyazıyı sesime göre ayarla' : 'Konuşmamdan altyazı çıkar', () => { sonHata = null; void yazdir(b, s).catch(yazilamadi); }, 'sade'), s.anlati && dugme('Yapay zekâ yazsın', () => metniYazdir(b), 'sade'), !sil && ekleDugmesi), bolumler, ayar],
    ana: eksik < 0 ? dugme('Devam', () => b.git(3), 'ana') : dugme(`${eksik + 1}. bölümü kaydet`, () => ustune(eksik), 'ana'), yan: [eksik >= 0 && videoya],
  };
  return {
    govde: [...ust, baska ? h('p', { sinif: 'uyari' }, 'Bu bölümü daha kaydetmedin. Kaydetmezsen videoda olmaz.') : h('p', {}, 'Düğmeye bas ve konuş. 10-20 saniye yeter, en çok 60 saniye. Beğenmezsen yeniden kaydedersin.'), mikrofonSatiri(bilgi.hata), yazi, h('div', { sinif: 'sira' }, !yazi && dugme('Önce ne diyeceğimi yazayım', () => { yaziAcik = true; b.tazele(); document.querySelector<HTMLElement>('.icerik textarea')?.focus(); }, 'sade'), yazi && dugme('Yapay zekâ yazsın', () => metniYazdir(b), 'sade'), dosya), bolumler, ayar],
    ana: dugme('Kaydı başlat', kayda, 'ana kayit'), yan: [baska && videoya],
  };
}
/** Metni kutuya sığana kadar küçültür. En küçük boyda da sığmazsa okuma hızında kendiliğinden kayar; fare gerekmez. */
function okunsun(q: HTMLElement): (gecenMs: number) => void {
  let boy = parseFloat(getComputedStyle(q).fontSize); while (q.scrollHeight > q.clientHeight + 1 && boy > 14) q.style.fontSize = `${(boy -= 1)}px`; const harf = q.textContent!.length, tasan = q.scrollHeight - q.clientHeight; return (ms) => { if (tasan > 1) q.scrollTop = tasan * Math.min(1, Math.max(0, ms / 1000 / (harf / 15) - 0.1) / 0.8); };
}
/** Kâğıtta yalnız metin ve "Bitir" kalır; lamba yanar, kahramanın ağzı mikrofonla oynar. Ekrandan çıkılırsa kayıt silinmez, bölüme konur. */
async function baslat(b: Baglam, i: number, bilgi: ReturnType<typeof duyuru>) {
  if (mesgul || kayitta) return; const { d, o } = b, ekran = b.ekran, proje = d.proje, s = proje.sahneler[i]!; o.dur(); mesgul = true; bilgi.yaz('Tarayıcı mikrofonu sorarsa "İzin ver"e bas.'); let k: Kayit | null = null;
  const bitir = () => { if (!k) return; const ses = k.bitir(); k = null; kayitta = false; doldu = performance.now() - bas > SINIR.sesMs - 1000; sesiKoy(b, s, ses, 'Mikrofon kaydı'); }; let bas = performance.now();
  try { k = await kaydet(bitir); } catch (x) { mesgul = false; if (b.ekran === ekran) { sonHata = x instanceof ArsHata ? x : new ArsHata('ARS-304'); b.tazele(); } return; } mesgul = false; if (b.ekran !== ekran || d.proje !== proje || !bilgi.yer.isConnected) { k.vazgec(); b.tazele(); return; }
  bas = performance.now(); kayitta = true; sonHata = null; const sure = h('span', { sinif: 'sure' }, '0,0 saniye'), kalan = h('span', { sinif: 'kalan' }), sozu = s.anlati.trim(), metin = sozu && h('blockquote', {}, sozu); let dongu = 0, kaydir: ((ms: number) => void) | null = null;
  b.kayit({ baslik: 'Dinliyorum', sag: h('p', { sinif: 'kayitta', role: 'timer' }, sure, kalan), govde: [metin || h('p', {}, 'Konuş. Bitince düğmeye bas.'), k.mikrofon && h('p', { sinif: 'not' }, `Mikrofon: ${k.mikrofon}`)], ana: dugme('Bitir', bitir, 'ana kayit'), geri: null, yan: [dugme('Kaydı sil', () => { const ses = k?.bitir(); k = null; kayitta = false; if (ses) { ses.catch(() => undefined); geriKoy(b, 'Kaydı sildin.', () => sesiKoy(b, s, ses, 'Mikrofon kaydı')); } b.tazele(); }, 'sade')] }); if (metin) kaydir = okunsun(metin);
  o.sahne = i; let agiz = 0; o.agiz = () => { agiz += ((k ? Math.min(1, k.duzey() * 1.8) : 0) - agiz) * 0.35; return agiz; }; b.lamba(true);
  const say = () => { const ms = performance.now() - bas; sure.textContent = saniye(ms); kalan.textContent = `${Math.max(0, Math.ceil((SINIR.sesMs - ms) / 1000))} saniye kaldı`; kaydir?.(ms); dongu = requestAnimationFrame(say); }; say();
  b.cikista(() => { cancelAnimationFrame(dongu); o.agiz = null; o.sahne = -1; b.lamba(false); bitir(); });
}
