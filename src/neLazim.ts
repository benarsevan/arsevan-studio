/** "Neye ihtiyacım var?" soruları. Aynı sözler README'nin başında da durur; birim testi ikisini karşılaştırır. Sayılar 29.12.2026 ölçümüdür. */
export const NE_LAZIM: readonly (readonly [soru: string, cevap: string])[] = [
  ['Yapay zekâ bağlayacak mıyım?', 'Kendin yapıyorsan hayır. Hazır bir karakterle video yapmak için yapay zekâ, hesap veya anahtar gerekmez. Yapay zekân yapsın istersen ChatGPT hesabınla programın içinden girersin, başka uygulama kurmazsın. Ücretsiz ChatGPT hesabıyla henüz denemedik. Claude veya Gemini’yi, klasör açabilen kendi uygulamasıyla kullanabilirsin.'],
  ['Ekran kartım yeter mi?', 'Yeter. Ayrı bir ekran kartı gerekmez. Aşağıdaki ölçümü de ekran kartını kullanmadan yaptık.'],
  ['RAM’im yeter mi?', '8 GB öneriyoruz. 60 saniyelik bir videoda tarayıcı ve yardımcı programlar birlikte yaklaşık 3,5 GB kullanıyor. İşlemcinin dört çekirdeğiyle video yaklaşık bir dakikada hazırlandı. Ölçtüğümüz bilgisayarda Intel i7-13620H işlemci ve 32 GB RAM vardı. Bilgisayar başka işlerle doluyken aynı video 2 dakika 42 saniye sürdü. Süreyi kısaltmak için video ekranında "Daha hızlı" seçeneğini kullan. Daha zayıf bir bilgisayarda denemedik, orada daha uzun sürer.'],
  ['Abonelik gerekir mi?', 'Kendin yapıyorsan gerekmez. Sayfadaki Gemini anahtarı isteğe bağlıdır. O anahtarla resim çizdirmek ücretlidir ve sohbet aboneliğin bu ücreti karşılamaz.'],
  ['İnternet ve boş yer?', 'İnternet ilk açılışta ve kaydını programa ilk kez yazdırırken gerekir. Yapay zekâ da internetle çalışır. Program diskte yaklaşık 0,5 GB yer tutar, 1 GB boş yer yeter.'],
];
