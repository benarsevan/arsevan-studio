/** Yardımcıya yazılan "sıradaki iş" metinleri. Resim aracına verilecek metinler resim-metinleri.md dosyasındadır; burada yalnız yerleri doldurulur. */
import type { AdimDurumu } from '../adim.ts';
import { ArsHata } from '../hatalar.ts';
import { benzerlik, type Kelime } from '../ses/kelime.ts';
import { adYap } from './alan.ts';
import { DOSYALAR } from '../kukla/kaynak.ts';
import { ILKLER, KAGITLAR, KARAKTER_DOSYASI, type KlasorHali, type VideoDosyalari } from './sirada.ts';

export interface CizimMetni { /** referans verilecek dosyalar */ ref: string[]; metin: string }
/** resim-metinleri.md içindeki başlıklar dosya adıdır; altında "Referans:" satırı ve alıntı olarak yazılmış metin vardır. */
export function metinleriOku(md: string): Map<string, CizimMetni> {
  return new Map(md.replace(/\r/g, '').split(/^## /m).slice(1).flatMap((b): [string, CizimMetni][] => { const ad = b.split('\n')[0]!.trim(), ref = /^Referans: (.*)$/m.exec(b)?.[1] ?? '', metin = [...b.matchAll(/^> ?(.*)$/gm)].map((m) => m[1]!).join('\n').trim(); return /\.png$/.test(ad) && metin ? [[ad, { ref: ref.split(',').map((x) => x.trim()).filter((x) => x.endsWith('.png')), metin }]] : []; }));
}
let sistem = 'win32';
/** Sayfa hangi sistemde çalıştığını bilemez: sunucu işle birlikte verir (AjanIsi.sistem), isci.ts burada bildirir. Bildirilmezse Windows sayılır. */
export const sistemSec = (platform = 'win32'): void => { sistem = platform; };
/** Komutun kabukta yazılışı: Windows'ta .\studio.cmd, macOS ve Linux'ta ./studio.sh. Sunucu ve studio.mjs kendi sistemini ikinci söz olarak verir. */
export const komut = (x: string, platform = sistem): string => `${platform === 'win32' ? '.\\studio.cmd' : './studio.sh'} ${x}`;
/** Sesi kayıtlı videoya başka bir hikâyenin metni yazılmaz. soylenen: seste duyulan, duyulmadıysa yazılmış sözler. Küçük düzeltme geçer. Döner: neden yazılmadığı veya boş. */
export function metinKorunur(soylenen: readonly Kelime[], metin: string, karakter: string): string {
  if (!soylenen.length || benzerlik(soylenen, metin) >= 0.5) return ''; return `Bu videonun sesi kayıtlı, yeni metin sesteki sözlerden çok farklı. Eski metin duruyor, hiçbir şey değişmedi.\nYeni video içinse önce: ${komut(karakter ? `yeni --karakter "${kabukAdi(karakter)}"` : 'yeni')}\nKişi bu videonun metnini değiştirmek istediyse: ${komut('senaryo dosyalar/<o dosya>.txt --degistir')}\nSonra kişi sesini yeniden kaydeder.`;
}
/** Komutun OLMADI: satırı. Diske yazılamayan iş ekrandaki sayfada durmaz, komut yeniden çalışınca yapılır. */
export const hataYaz = (h: unknown): string => (h instanceof ArsHata && h.kod === 'ARS-202' ? 'Bu iş diske yazılamadı, yapılmış sayma. Aynı komutu yeniden çalıştır. Yine olmazsa kişiye söyle: "Program dosyalarını kaydedemiyor. Bilgisayarında boş yer var mı? Varsa virüs programın engelliyor olabilir."' : (h as Error).message);
const sonra = (): string => `Bitince: ${komut('sirada')}`, ARAC = 'Görsel çizme aracını kullan: kodla çizme, resmi bükme, kesip yapıştırma. Resmi söylenen adla söylenen yere koy.';
export const GORUNUS_DOSYASI = 'gorunus.txt';
const GORUNUS_KURALI = `Karakter insan değilse de iki ayak üstünde durur, kolları ve elleri vardır. Kuyruk, yele ve hörgüç başa ya da gövdeye bitişik olur. Boynu açıkta kalır, üstünde yeşil renk olmaz. Kıyafetini ve ayağındakini de yaz.`;

export interface IsBaglami {
  /** kişinin karakterinin adı; hazır kahramanda boş */ ad: string;
  metinler: ReadonlyMap<string, CizimMetni>; /** karakterin klasörü, "dosyalar/cem" */ klasor: string; hal: KlasorHali | null; /** karakterin görünüşü; henüz yazılmadıysa boş */ gorunus: string;
  /** çizimler resim aracıyla yapılıyor */ resimle: boolean; /** karakterin dosyası yazıldı */ yazildi: boolean;
  /** programla gelen karakterler */ hazirlar: readonly { kim: string; ad: string }[]; /** "Karakterim" listesindeki adlar, en yenisi önce */ kayitli: string[]; /** daha önce çizilmiş karakterlerin klasörleri */ eskiler: string[]; /** klasörde duran mekân, eşya ve kişi resimleri; önceki videolardan da olabilir */ duranlar: string[]; /** karakter parça kağıtlarından oynuyor */ kukla: boolean; /** bu videonun mekân, eşya ve kişi resimlerinin denetim sonucu */ sahne: { metin: string[]; sorun: boolean; /** tutmayan resimlerin yolları */ bozuk: string[] } | null; /** bu videonun dosyaları, uzantısız: "dosyalar/mekan-2" */ dosya: VideoDosyalari; /** seste duyulan cümleler */ sozler: string[]; /** sesi yazıya döken parça inecekse boyu, MB; indiyse veya bu sistemde inmiyorsa 0 */ inecek: number;
  /** kurgunun bu hâli karelerde gösterildi */ karelerBakildi: boolean; /** son video, "videolar/..." */ video: string;
}
/** Adı söylenen kayıtlı karakter. Büyük küçük harf ve Türkçe harf farkı önemsizdir; aynı addan iki tane varsa en son kullanılan gelir. */
/** Komutun içine yazılan ad. cmd, PowerShell ve sh bu işaretlerde komutu böler veya değiştirir; karakterSec adı onlarsız da bulur. */
export const kabukAdi = (ad: string): string => ad.replace(/[&|%^<>"`$]+/g, ' ').replace(/\s+/g, ' ').trim();
export const karakterSec = <T extends { ad: string }>(l: readonly T[], ad: string): T | undefined => l.find((x) => x.ad === ad.trim()) ?? l.find((x) => adYap(x.ad) === adYap(ad) && !!adYap(ad));
/** Bir çizimin metni, referansları ve kaydedileceği yer. */
function cizimYaz(b: IsBaglami, ad: string, yer: string, refYeri = yer, hedef = `${yer}/${ad}`): string {
  const m = b.metinler.get(ad); if (!m) return hedef; return [`ÇİZİM: ${hedef}`, m.ref.length ? `Referans ver: ${m.ref.map((r) => `${refYeri}/${r}`).join(', ')}` : 'Referans yok.', 'Metin:', '"""', m.metin.replaceAll('GÖRÜNÜŞ', b.gorunus || 'GÖRÜNÜŞ'), '"""'].join('\n');
}
/** "Önce ağızlar" gibi sıra: referansı hazır olan çizimler. Kağıtlar ikişer ikişer çizilir. */
export function cizilecekler(h: KlasorHali): string[] {
  const l = h.l.filter((x) => x.hal === 'yok' || x.hal === 'bozuk').map((x) => x.ad), ilk = l.find((ad) => (ILKLER as readonly string[]).includes(ad) || ad === DOSYALAR.referans); return ilk ? [ilk] : l.filter((ad) => KAGITLAR.includes(ad)).slice(0, 2);
}
/** Kodla çizim: yardımcı karakterin tek dosyasını yazar, kağıtları komut çıkarır. */
function kodla(b: IsBaglami): string[] {
  const y = `${b.klasor}/${KARAKTER_DOSYASI}`, ciz = `Bitince: ${komut(`karakter-ciz ${b.klasor.split('/').at(-1)!}`)}`, bozuk = b.hal!.l.filter((x) => x.hal === 'bozuk'); if (!b.yazildi) return ['SIRADAKİ İŞ: karakterin çizimi.', `CIZIM.md dosyasını oku. En yakın örneği cizim/ornek klasöründen ${y} olarak kopyala, kişinin anlattığına göre değiştir.`, ciz];
  return ['SIRADAKİ İŞ: karakterin çizimi.', ...(bozuk.length ? [`Düzelt: ${y}`, ...bozuk.map((x) => `  ${x.ad}: ${x.denetim!.ayrinti}`)] : []), ciz];
}
function cizim(a: AdimDurumu, b: IsBaglami): string[] {
  if (!b.resimle) return kodla(b);
  const h = b.hal!, l = cizilecekler(h), bozuk = h.l.filter((x) => x.hal === 'bozuk' && l.includes(x.ad)), ilk = l[0] === ILKLER[0];
  return [`SIRADAKİ İŞ: karakterin çizimleri, ${a.gelen}/${a.toplam} hazır.`, ...bozuk.map((x) => `Yeniden çiz: ${b.klasor}/${x.ad}. ${x.denetim!.ayrinti}`), ...(ilk ? [`Karakterin görünüşünü bir iki cümleyle ${b.klasor}/${GORUNUS_DOSYASI} dosyasına yaz, metinlerdeki GÖRÜNÜŞ yerine o gelir. ${GORUNUS_KURALI}`, `Bu metinle birbirine benzemeyen üç aday çiz: ${b.klasor}/aday-1.png, aday-2.png, aday-3.png. Kişiye göster ve sor: "Karakterleri çizdim. Hangisi olsun?" Cevabını bekle. Seçileni ${b.klasor}/${ILKLER[0]} adıyla kaydet, görünüş dosyasını ona göre düzelt.`] : !b.gorunus ? [`Önce karakterin görünüşünü ${b.klasor}/${GORUNUS_DOSYASI} dosyasına yaz, metinlerdeki GÖRÜNÜŞ yerine o gelir.`] : []),
    ARAC, ...(l.length > 1 ? ['İkisini aynı anda çizebilirsin.'] : []), ...l.map((ad) => cizimYaz(b, ad, b.klasor)), ...(bozuk.length ? [`Aynı çizim iki kez daha tutmazsa olduğu gibi kullan: ${komut(`karakter --set ${b.klasor} --yeter`)}`] : []), sonra()];
}
function sahne(b: IsBaglami): string[] {
  const sozler = b.sozler.length ? ['Seste duyulan sözler, "soz" alanına bunlardan yaz:', ...b.sozler.map((x) => `  ${x}`)] : [], kd = `${b.dosya.kurgu}.json`, yaz = `Kurgu dosyasını yaz: ${kd}. Nasıl yazılacağı AGENTS.md "Kurgu dosyası" bölümündedir.`, koy = `Bitince: ${komut(`kurgu --dosya ${kd}`)}`, D = b.dosya;
  if (!b.kukla) return ['SIRADAKİ İŞ: çekim listesi.', ...sozler, kd + ' dosyasını yaz: { "cekimler": [ { "soz": "...", "poz": "..." } ] }. Kullanabileceğin pozları ve alanları görmek için: ' + komut('kurgu'), koy];
  const SAHNE = 'Senaryoya bak: olay nerede geçiyor, hangi eşyalar elde tutuluyor veya görünüyor, başka kim var? Bir mekân ve bir eşya kağıdı çoğu videoya yeter.', ACIK = 'Açılan veya içi görünen eşyayı kağıda iki kez koy: kapalı hâli ve açık hâli. Dörtten az eşya varsa kalan yer boş kalsın.', CIZ = `Bitince: ${komut(`ciz ${b.sahne?.bozuk.length ? b.sahne.bozuk.map((x) => x.replace(/\.\w+$/, '.mjs')).join(' ') : `${D.mekan}.mjs ${D.esya}.mjs`}`)}`;
  const DURAN = b.duranlar.length ? [`Klasörde duran çizimler: ${b.duranlar.join(', ')}. Hikâyeye uyanı yeniden çizme, kurgu dosyasında adıyla kullan. Hepsi uyuyorsa çizmeden kurgu dosyasını yaz: AGENTS.md "Kurgu dosyası", sonra ${komut(`kurgu --dosya ${kd}`)}`] : [];
  if (!b.resimle && (!b.sahne || b.sahne.sorun)) return b.sahne ? ['SIRADAKİ İŞ: tutmayan çizimi düzelt.', ...b.sahne.metin, CIZ] : ['SIRADAKİ İŞ: hikâyenin yeri ve eşyaları.', SAHNE, ...DURAN, ACIK, `Hikâyeye en yakın hazır mekânı kopyala: cizim/ornek klasöründe col, sokak, dukkan, salon ve ofis var. ${D.mekan}.mjs olarak kaydet, rengini ve birkaç eşyasını değiştir.`, `Elde tutulan eşyaları ${D.esya}.mjs dosyasına yaz, örneği cizim/ornek/esya.mjs. Başka biri görünecekse cizim/ornek/yan.mjs dosyasını ${D.yan}.mjs olarak kopyala ve değiştir. Hazır parçaların listesi CIZIM.md dosyasında.`, CIZ];
  if (!b.sahne) return ['SIRADAKİ İŞ: hikâyenin yeri ve eşyaları.', SAHNE, ACIK, ARAC, 'İkisini aynı anda çizebilirsin.', cizimYaz(b, 'mekan.png', 'dosyalar', b.klasor, `${D.mekan}.png`), cizimYaz(b, 'esya.png', 'dosyalar', b.klasor, `${D.esya}.png`), 'Hikâyede başka biri görünecekse bunu da çiz:', cizimYaz(b, 'yan.png', 'dosyalar', b.klasor, `${D.yan}.png`), sonra()];
  if (b.sahne.sorun) return ['SIRADAKİ İŞ: tutmayan resmi yeniden çiz.', ...b.sahne.metin, sonra()];
  return ['SIRADAKİ İŞ: kurgu dosyası.', ...b.sahne.metin, 'Kontrol resmi: calisma/sahne-resimleri.png. Aç ve bak.', ...sozler, yaz, koy];
}
/** Kişi karakterini anlatmadan çizim başlamaz. AGENTS.md aynı soruyu taşır. */
export const KARAKTER_SORUSU = "Karakterin nasıl biri olsun? Hangi hayvan ya da insan, kaç yaşında, ne giysin? Karar vermediysen 'sen seç' yaz.";
const TARIF = 'Kişinin yazdığını yeniden sorma. "Üç farklı karakter çiz" tarif değildir, yine sor.';
/** Sesi yazıya döken parça inmeden önce kişiye sorulan soru; ses ve senaryo işleri aynı sözü yazar. */
const INDIRME_SORUSU = (mb: number): string => `"Sesini yazıya dökmek için ${mb} MB'lık bir dosya inecek, bir kez iner. İndireyim mi?" Cevabını bekle. Daha önce evet dediyse sorma.`;
/** Sıradaki işin yardımcıya yazılan hâli. Her komutun sonunda bu yazılır; belgeyi okumayan da buradan videoya ulaşır. */
export function isYaz(a: AdimDurumu, b: IsBaglami): string {
  switch (a.adim) {
    case 'karakter': return (a.kimde === 'kisi' ? ['SIRADAKİ İŞ: karakterin ağzı.', 'calisma/karakter-noktalar.png resmini aç, ağzın ortasını oku ve yaz. Örnek: ' + komut('karakter --agiz "50 14"')]
      : [b.kayitli.length ? 'SIRADAKİ İŞ: karakteri seçtir.' : 'SIRADAKİ İŞ: karakterini sor. Cevabı gelmeden çizme.', ...(b.kayitli.length ? [`Kişiye sor: "${b.kayitli.length > 1 ? `Kayıtlı karakterlerin var: ${b.kayitli.slice(0, 6).join(', ')}. Biriyle mi devam edelim` : `${b.kayitli[0]!} ile mi devam edelim`}, yeni karakter mi yapalım?" Cevabını bekle. Kişi istemeden var olan karakteri yeniden çizme.`, `Devam derse${b.kayitli.length > 1 ? ', seçtiği adla' : ''}: ${komut(`yeni --karakter "${kabukAdi(b.kayitli[0]!)}"`)}`, `Yeni karakter derse çizmeden önce sor: "${KARAKTER_SORUSU}" Cevabını bekle. ${TARIF}`] : [`Kişiye sor: "${KARAKTER_SORUSU}" Videonun konusunu yazmadıysa aynı mesajda onu da sor: "Videonda ne anlatalım?" Cevabını bekle.`, TARIF]), 'Cevap gelince CIZIM.md dosyasını oku ve üç taslak yaz: dosyalar/taslak-1/karakter.mjs, dosyalar/taslak-2/karakter.mjs, dosyalar/taslak-3/karakter.mjs. En yakın örneği cizim/ornek klasöründen kopyalayıp değiştir. Tarifte yazanlar üçünde de olsun, yalnız gerisi değişsin. "Sen seç" derse üçü bambaşka olsun.', `Bitince: ${komut('karakter-ciz taslak-1 taslak-2 taslak-3')}`, ...(b.eskiler.length && !b.kayitli.length ? [`Kişi önceki karakterini isterse: ${b.eskiler.map((x) => komut(`karakter --set ${x}`)).join('  veya  ')}`] : []), ...(b.hazirlar.length ? [`Çizim istemiyorsa hazır karakter: ${b.hazirlar.map((x) => `${komut(`karakter --kim ${x.kim}`)} (${x.ad})`).join('  veya  ')}`] : []), `Kişi "resim aracıyla çiz" derse: ${komut('karakter --ad "Adı" --resimle')}`]).join('\n');
    case 'cizim': return cizim(a, b).join('\n');
    case 'hikaye': return ['SIRADAKİ İŞ: senaryo.', 'Kişinin anlattığını 20-40 saniyelik konuşmaya çevir, 50-90 kelime. Kısa video isterse 15-20 saniye, 35-45 kelime. Nasıl yazılacağı AGENTS.md "Senaryo" bölümündedir. Metni kişiye göster ve sor: "Bunu kendi sesinle okuyacaksın. Değiştirmek istediğin yer var mı?" Cevabını bekle.', `Onaylayınca ${b.dosya.senaryo}.txt dosyasına yaz. Bitince: ${komut(`senaryo ${b.dosya.senaryo}.txt`)}`, `Kişi sesini zaten kaydettiyse senaryo yazma: ${komut('ses dosyalar/<ses dosyası>')}`, ...(b.inecek ? [`Ses dosyasını koymadan önce kişiye sor: ${INDIRME_SORUSU(b.inecek)}`] : [])].join('\n');
    case 'ses': return (a.kimde === 'yardimci' ? ['SIRADAKİ İŞ: sesi düzenle.', `${komut('ayikla')}  (en az 10 dakika bekle)`] : ['SIRADAKİ İŞ: kişinin ses kaydı.', `Kayıt ekranını aç: ${komut('ac ses')}`, 'Kişiye söyle: "Programda kayıt ekranını açtım. \'Kaydı başlat\' düğmesine bas, ekrandaki metni sesli oku. Bitince \'Bitir\' düğmesine bas ve bana \'bitti\' yaz." Cevabını bekle. Sesi sen üretme.', `Telefonla kaydettiyse dosyayı dosyalar klasörüne koysun: ${komut('ses dosyalar/<ses dosyası>')}  (en az 10 dakika bekle)`, `Kişi "bitti" deyince: ${komut('sirada')}  (en az 10 dakika bekle)`]).flatMap((x, n) => (n || !b.inecek ? [x] : [x, `Önce kişiye sor: ${INDIRME_SORUSU(b.inecek)} Evet deyince başka soru sormadan şunları yap:`])).join('\n');
    case 'sahne': return sahne(b).join('\n');
    case 'video': return (a.kimde === 'kisi' ? ['SIRADAKİ İŞ: kişi videoyu izlesin.', komut('ac video'), `Kişiye söyle: "Videon hazır, programda açtım. Dosyası da videolar klasöründe. Değiştirmek istediğin yer var mı?"${b.video ? ` Dosya: ${b.video}.` : ''} Yalnız istediği yeri değiştir: ${b.dosya.kurgu}.json dosyasını düzelt, sonra ${komut(`kurgu --dosya ${b.dosya.kurgu}.json`)}`, `Kişiye karakterinin resimlerini de ver: ${komut('karakter-klasoru')}`, `Aynı karakterle yeni video için: ${komut(`yeni --karakter "${kabukAdi(b.ad) || 'Adı'}"`)}`]
      : b.karelerBakildi ? ['SIRADAKİ İŞ: video.', `Karelerde hikâye sessizken de anlaşılıyorsa: ${komut('video')}  (en az 10 dakika bekle)`, `Anlaşılmıyorsa ${b.dosya.kurgu}.json dosyasını düzelt: ${komut(`kurgu --dosya ${b.dosya.kurgu}.json`)}`] : ['SIRADAKİ İŞ: karelere bak.', komut('kareler')]).join('\n');
  }
}
