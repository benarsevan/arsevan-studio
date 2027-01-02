/** Kullanıcıya gösterilen bütün hatalar. Kod belgeler/HATALAR.md dosyasında aynen aranır; test, eksik kalan kodu yakalar. */
export const HATALAR = {
  'ARS-102': ['Video hazırlayan program (FFmpeg) bu bilgisayarda yok.', 'Siyah pencereyi kapat, Arsevan-Studio dosyasına yeniden çift tıkla. Eksik parça kendiliğinden iner. Hazırladıkların durur.'],
  'ARS-103': ['Arsevan Studio açılamadı, başka bir program engelliyor.', 'Bilgisayarı yeniden başlat, sonra Arsevan-Studio dosyasına çift tıkla.'],
  'ARS-104': ['Program bu isteği kabul etmedi.', 'Sayfayı yenile. Sürerse Arsevan Studio’yu kapatıp yeniden aç.'],
  'ARS-105': ['Program yanıt vermiyor.', 'Bu sayfayı kapatma, yaptıkların burada duruyor. Arsevan-Studio dosyasına yeniden çift tıkla. Program açılınca yaptıkların kendiliğinden saklanır.'],
  'ARS-106': ['Diskte yer kalmadı.', 'Bu sayfayı kapatma. Bilgisayarında en az 1 GB yer aç, sonra yeniden dene. Kaydın yerinde duruyor.'],
  'ARS-201': ['Bu video bulunamadı.', 'Yukarıdaki Videolarım’a gir, oradan birini seç.'],
  'ARS-202': ['Yaptıkların henüz diske yazılamadı.', 'Birkaç saniyede bir kendim yeniden deniyorum, bu sayfayı kapatma. Bu uyarı kalkmazsa diskte boş yer aç. Yer varsa virüs programın engelliyor olabilir.'],
  'ARS-203': ['Dosya çok büyük.', 'Ses en çok 50 MB, resim en çok 15 MB olabilir. Daha küçük bir dosya seç.'],
  'ARS-204': ['Bu dosya kullanılamıyor.', 'Bir ses dosyası veya resim seç.'],
  'ARS-205': ['Bu video başka sekmede değişti.', 'Bu sayfayı yenile, son hâli gelsin. Burada yaptıkların da kalsın istersen önce "Ayrı video olarak sakla"ya bas.'],
  'ARS-301': ['Bu ses dosyası açılamadı.', 'Başka bir ses dosyası seç veya sesini burada kaydet.'],
  'ARS-302': ['Ses çok uzun.', 'Bir bölüm en çok 60 saniye sürer. Daha kısa bir ses seç, kalanı için "Bir bölüm daha ekle"ye bas.'],
  'ARS-303': ['Ses duyulmuyor.', 'Kayıtsa mikrofonunu kontrol et ve yeniden kaydet. Dosyaysa içinde ses olan başka bir dosya seç.'],
  'ARS-304': ['Mikrofon açılamadı.', 'Adres çubuğunun solundaki simgeye bas ve mikrofona izin ver. İstersen "Ses dosyası seç"e bas.'],
  'ARS-305': ['Mikrofon takılı değil.', 'Mikrofonu tak veya sesini telefonuna kaydet, sonra "Ses dosyası seç"e bas.'],
  'ARS-306': ['Kaydın çok kısa oldu.', 'En az 1 saniye konuş. 10-20 saniye bir video için yeter.'],
  'ARS-307': ['Kaydındaki gürültü silinemedi.', 'Kaydın duruyor, böyle de devam edebilirsin. İstersen "Gürültüyü sil"e yeniden bas.'],
  'ARS-401': ['Burada kullanılacak bir cevap yok.', 'ChatGPT’nin cevabının altındaki kopyala simgesine bas, sonra buraya yapıştır.'],
  'ARS-402': ['Bu cevap bu videoya uymuyor.', 'Yukarıdaki metni yeniden kopyala, ChatGPT’ye yapıştır ve yeni cevabını buraya koy.'],
  'ARS-403': ['Yapıştırdığın metin çok uzun.', 'Yalnız sohbetin son cevabını kopyala.'],
  'ARS-404': ['Bu resim açılamadı.', 'Resmi PNG, JPG veya WebP olarak kaydet ve yeniden seç.'],
  'ARS-405': ['Resmin boyutu uymuyor.', 'Çok küçük veya çok büyük olmayan başka bir resim seç.'],
  'ARS-406': ['Karakterin açılamadı.', 'Resmin silinmedi. "Kendi karakterim"e basıp yeniden seç veya hazır bir karakterle devam et.'],
  'ARS-407': ['Bu bizim sorumuz.', 'Onu ChatGPT’ye yapıştır. ChatGPT’nin verdiği cevabı da buraya yapıştır.'],
  'ARS-501': ['Video yapılamadı.', '"Yeniden dene" düğmesine bas. Kaydın yerinde duruyor.'],
  'ARS-502': ['Videoyu durdurdun.', 'Hazır olunca "Yeniden dene" düğmesine bas.'],
  'ARS-503': ['Başka bir video hazırlanıyor.', 'Onun bitmesini bekle, sonra "Yeniden dene" düğmesine bas.'],
  'ARS-504': ['Video hazırlandı ama son kontrolden geçmedi.', '"Yeniden dene" düğmesine bas.'],
  'ARS-505': ['Video uzun süre ilerlemedi ve durdu.', '"Yeniden dene" düğmesine bas ve bitene kadar bu sayfayı açık tut.'],
  'ARS-506': ['Bu video başka sekmede yeniden yapılıyor.', 'Öbür sekmeye geç. Bu sekmeyi kapatabilirsin.'],
  'ARS-601': ['Gemini anahtarı girilmedi.', 'Anahtarını yaz veya metni ChatGPT’nin sitesine yazdır.'],
  'ARS-602': ['Gemini anahtarı kabul edilmedi.', 'Anahtarı Google AI Studio’dan yeniden kopyala.'],
  'ARS-603': ['Gemini kullanım sınırına ulaşıldı.', 'Bir süre bekle ya da Google AI Studio’da kotanı kontrol et. İstek kendiliğinden yinelenmedi.'],
  'ARS-604': ['Gemini zamanında cevap vermedi.', 'İnternetini kontrol et. Yeniden istemeden önce kullanımına bak, ilk istek ücretlenmiş olabilir.'],
  'ARS-605': ['Gemini’nin cevabı kullanılamadı.', 'Yeniden iste veya metni sohbetten kopyala. Önceki yazıların değişmedi.'],
  'ARS-606': ['Gemini isteği tamamlayamadı.', 'Ayrıntıya bak. Ödeme veya erişim gerekiyorsa Google AI Studio’dan düzenle.'],
  'ARS-607': ['İstek onaylanmadı.', 'Gidecek bilgiyi ve ücreti görüp onayla.'],
  'ARS-701': ['İnternete ulaşılamadı.', 'Kaydın duruyor. İnterneti açıp yeniden dene veya kendin yaz.'],
  'ARS-702': ['İnen dosya bozuk çıktı.', 'Kaydın duruyor. Başka bir internet bağlantısıyla yeniden dene veya kendin yaz.'],
  'ARS-703': ['Bu bilgisayar sesini yazıya dökemedi.', 'Kaydın duruyor. Ne dediğini kutuya kendin yaz, videon yine olur.'],
  'ARS-704': ['Windows’un bir parçası eksik, sesin yazıya dökülemedi.', 'Kaydın duruyor. Ne dediğini kutuya kendin yaz. Kendisi yazsın istersen Microsoft’un sitesinden "Visual C++ Redistributable x64" kur, sonra yeniden dene.'],
  'ARS-705': ['Diskte yeterli yer kalmadı.', 'Kaydın duruyor. En az 1 GB boş yer aç ve yeniden dene veya ne dediğini kutuya kendin yaz.'],
  'ARS-706': ['Seste söz duyulmadı.', 'Kaydını dinle. Konuşman duyuluyorsa ne dediğini kutuya kendin yaz.'],
  'ARS-707': ['Başka bir ses yazıya dökülüyor.', 'Onun bitmesini bekle, sonra yeniden dene.'],
  'ARS-801': ['ChatGPT’ye bağlı değilsin.', 'Yukarıdaki Bağlantılar’a gir, "ChatGPT ile devam et"e bas.'],
  'ARS-802': ['Giriş tamamlanmadı.', 'Yeniden dene. Açılan sayfada hesabına gir ve izin ver, sonra buraya dön.'],
  'ARS-803': ['ChatGPT planın burada kullanılamıyor.', 'Bağlantılar’dan yeniden bağlan ve plan kullanımına izin ver. Yine olmazsa başka bir ChatGPT hesabıyla dene.'],
  'ARS-804': ['ChatGPT kullanım sınırına ulaştın.', '"Kullanımı yönet"e bas ve ne kadar kaldığına bak. Yazdıkların duruyor, sınır açılınca kaldığın yerden devam edersin.'],
  'ARS-805': ['Cevap gelmedi.', 'İnternetini kontrol et, sonra "Yeniden dene"ye bas. Yaptıkların duruyor.'],
  'ARS-806': ['Bu servise bağlanılamadı.', 'Biraz sonra yeniden dene. Kendin eklediysen adresini kontrol et.'],
  'ARS-807': ['Servisin girişi kapanmış.', 'Yukarıdaki Bağlantılar’a gir, servisi yeniden bağla.'],
  'ARS-808': ['Yardımcın hâlâ çalışıyor.', 'Bitmesini bekle veya "Durdur"a bas.'],
  'ARS-901': ['Yeni sürüm inemedi.', 'Şimdiki sürüm çalışmaya devam eder. İnternetini kontrol et, sonra yeniden dene.'],
  'ARS-902': ['Yeni sürüm için diskte yer yok.', 'Bilgisayarında en az 1 GB yer aç, sonra yeniden dene. Şimdiki sürüm çalışmaya devam eder.'],
  'ARS-903': ['Yeni sürüm kurulamadı.', 'Eski sürümle devam edebilirsin, yaptıkların duruyor. Yeniden dene. Yine olmazsa yeni sürümü arsevan.studio/indir sayfasından indir.'],
  'ARS-904': ['Programda süren bir iş var.', 'Bitmesini bekle, sonra güncelle.'],
} as const satisfies Record<string, readonly [string, string]>;
export type HataKodu = keyof typeof HATALAR;
/** macOS ve Linux'ta çift tıklanacak dosya ve siyah pencere yoktur, program npm start ile açılır; orada "ne yapmalı" sözü bunlarla değişir. */
export const WINDOWS_DISI: Partial<Record<HataKodu, string>> = {
  'ARS-102': 'FFmpeg’i kur. Sonra terminal penceresini kapat ve programın klasöründe yeniden npm start çalıştır. Hazırladıkların durur.',
  'ARS-103': 'Bilgisayarı yeniden başlat, sonra programın klasöründe npm start çalıştır.',
  'ARS-105': 'Bu sayfayı kapatma, yaptıkların burada duruyor. Programın klasöründe yeniden npm start çalıştır. Program açılınca yaptıkların kendiliğinden saklanır.',
};
/** Hatanın ekranda görünen iki sözü. sistem: programın çalıştığı sistem (process.platform). */
export const hataSozu = (kod: HataKodu, sistem: string): readonly [string, string] => { const [ne, cozum] = HATALAR[kod]; return [ne, (sistem !== 'win32' && WINDOWS_DISI[kod]) || cozum]; };
/** Program kapanınca açık kalan sayfanın sözü. */
export const kapaliSozu = (sistem: string): string => `Program kapalı. ${sistem === 'win32' ? 'Arsevan-Studio dosyasına çift tıkla' : 'Programın klasöründe npm start çalıştır'}, bu sayfa kendiliğinden devam eder. Yeni bir sekme açılırsa bunu kapat.`;

export class ArsHata extends Error {
  readonly kod: HataKodu; readonly ayrinti: string;
  constructor(kod: HataKodu, ayrinti = '') { super(`${kod}: ${HATALAR[kod][0]}${ayrinti ? ` ${ayrinti}` : ''}`); this.kod = kod; this.ayrinti = ayrinti; }
}
export const hataKoduMu = (v: unknown): v is HataKodu => typeof v === 'string' && Object.hasOwn(HATALAR, v);
