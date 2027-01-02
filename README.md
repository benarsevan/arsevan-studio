# Arsevan Studio

**[Programı indir: Arsevan-Studio.zip](https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip)**
GitHub'ın "Download ZIP" düğmesi ve "Source code (zip)" bağlantısı programı değil, kaynak kodunu indirir.

**Windows, Mac ve Linux'ta çalışır.** Windows'ta ZIP'i indirip çift tıklarsın. Mac'te birkaç komutla açılır, adımları [arsevan.studio/indir](https://arsevan.studio/indir#mac) sayfasında. Linux için [geliştirici notlarına](belgeler/GELISTIRICI.md) bak.

ChatGPT artık programın içinde: hesabınla girersin, karakterini ve sahnelerini o çizer. Sesini yazıya dökme şimdilik yalnız Windows'ta çalışır. Telefon ve tablet sürümü yok.

Başından geçen bir olayı kendi sesinle anlatırsın. Program sesini, bir çizgi film karakterinin oynadığı dikey videoya çevirir. Kod bilmen gerekmez, her şey kendi bilgisayarında olur.

İki yolu var. Kendi karakterini ve hikâyenin sahnelerini istiyorsan işi yapay zekâya yaptır. Hazır bir karakterin senin sesinle konuşması yeterse programda kendin yap.

<table>
<tr><th width="50%">Yapay zekâm yapsın</th><th width="50%">Kendim yapacağım</th></tr>
<tr><td valign="top">

Karakterin senin anlattığın gibi çizilir. Yürür, konuşur, göz kırpar, eşya tutar. Hikâyenin geçtiği yer ve eşyalar da çizilir. ChatGPT hesabı ister.

1. [ZIP'i indir](https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip), "Tümünü ayıkla" de.
2. `Arsevan-Studio` dosyasına çift tıkla.
3. Açılan sayfada "Yapay zekâm yapsın"a, sonra "ChatGPT ile devam et"e bas.
4. Açılan sekmede hesabına gir ve izin ver, sonra programın sayfasına dön.
5. Ne anlatmak istediğini yaz.
6. Karakterini seç ve adını koy, metnini onayla, sesini kaydet. Gerisini o yapar.

</td><td valign="top">

Hazır bir karakter veya kendi resmin konuşur. Hesap gerekmez. Mac'te programı [bu adımlarla](https://arsevan.studio/indir#mac) aç, sonra 3. adımdan devam et.

1. [ZIP'i indir](https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip), "Tümünü ayıkla" de.
2. `Arsevan-Studio` dosyasına çift tıkla.
3. Açılan sayfada "Kendim yapacağım"a bas.
4. Karakterini ve arkasındaki yeri seç.
5. Sesini kaydet.
6. "Videoyu yap"a bas, bitince indir.

</td></tr>
</table>

Karakterin nasıl biri olsun istiyorsan sohbete yaz: "Kısa boylu, gözlüklü bir bakkal teyze olsun." Yazmazsan çizmeden önce sana sorar. Eski karakterinle devam edeceksen adını yaz: "Karakterim yine Cemal olsun." Sonucu beğenmezsen "termosu daha geç çıkarsın" gibi düz bir cümle yeter.

Yardımcın kendi ChatGPT planını kullanır. Sınıra gelirsen program söyler, sınır açılınca kaldığın yerden devam edersin. Ücretsiz ChatGPT hesabıyla henüz denemedik.

### Müzik, ses ve resim servisleri

"Bağlantılar" sekmesinde Suno, ElevenLabs ve Higgsfield durur. İstediğinin yanındaki "Bağla"ya bas, açılan sekmede o servisin hesabına gir. Sonra sohbete "arkaya neşeli bir müzik koy" gibi yazman yeter. Bunlar isteğe bağlıdır, bağlamadan da video yaparsın.

Servis bir şey üretmeden veya hesabında bir şeyi değiştirmeden önce program her seferinde sorar. "Evet, yap" demeden iş başlamaz, kredin harcanmaz. "Bağlantıyı kes" ile istediğin zaman çıkarsın.

Listede olmayan bir servisi de ekleyebilirsin. "Başka servis ekle"ye bas ve servisin yardım sayfasındaki MCP adresini yapıştır.

### Başka bir yapay zekâ uygulaması kullanıyorsan

Claude Code, Gemini CLI veya ChatGPT'nin Windows uygulaması da aynı işi yapar. ChatGPT'nin uygulamasında adımlar şöyledir:

1. Sol üstteki menüden **Codex**'i seç (kısayolu Alt+3).
2. Ctrl+O'ya bas, içinde `Arsevan-Studio` dosyası olan klasörü seç.
3. Aşağıdaki mesajı yapıştır, noktalı yere ne anlatmak istediğini yaz.

```
Bu klasördeki AGENTS.md dosyasını oku ve benimle bir video yap. Kod bilmiyorum, beni adım adım yönlendir.
Karakterden başla. Karakterimi tarif etmediysem önce nasıl biri olacağını sor, sonra üç taslak çiz, birini ben seçeyim.
Videonun konusu: ...
AGENTS.md dosyasını göremiyorsan başka bir şey yapma. Bana Codex'e geçip Ctrl+O ile klasörü açmamı söyle.
```

"Yapay zekâm yapsın" penceresinin altındaki "Bilgisayarımdaki uygulamayla yapacağım" yazısı da bu adımları gösterir. Klasörün yolunu ve mesajı oradan tek tıkla kopyalarsın.

**"AGENTS.md dosyasına erişemedim" derse** ChatGPT normal sohbettedir, klasörünü göremez. Codex'e geç, klasörü aç ve mesajı yeniden yapıştır.

**Claude veya Gemini kullanıyorsan** aynı klasörü Claude Code'da veya Gemini CLI'da aç, aynı mesajı yaz. Karakteri üçü de aynı yolla, kodla çizer. Resim çizme hakkın harcanmaz. Çizimin güzelliği kullandığın yapay zekâya göre değişir, beğenmediğin yeri söyle, düzeltsin.

**İzin sorarsa** yalnız bu klasördeki `studio.cmd` (Mac'te ve Linux'ta `studio.sh`) için izin ver. Başka bir şey isterse önce ne yapacağını sor. Program bu klasörün ve kendi kayıt klasörünün dışına yazmaz. Başkasından gelen `.mjs` dosyasını bu klasöre koyma, bilgisayarında program gibi çalışır.

### Karakterin sende kalır

Çizilen karakter programın "Karakterim" sekmesinde durur. Adını orada değiştirirsin. Düğmelere basınca yürür, güler, şaşırır, el sallar. Yürüme hızını ve el hareketini de oradan ayarlarsın.

Aynı karakterle devam etmek için "Bu karakterle yeni video"ya bas veya yapay zekâya "karakterim yine Cem olsun" yaz.

Yapay zekâya "karakterimin klasörünü hazırla" dersen `karakterler` klasörüne yürürken, gülerken, şaşırırken, el sallarken ve eşya tutarken resimlerini koyar. Arkaları boştur, başka yerde de kullanabilirsin.

### Neler gerekir?

- Bilgisayar: Windows 10 veya 11 (64 bit), M1 veya daha yeni işlemcili Mac ya da Linux
- İlk açılışta internet, yaklaşık 120 MB iner. Sesini programa yazdırırsan bir kez 199 MB daha iner
- Mikrofon veya hazır bir ses dosyası
- Yaklaşık 1 GB boş yer. Kurulu hâli 0,5 GB tutar, kalanı videolarına yeter
- ChatGPT hesabı, yalnız kendi karakterini çizdireceksen. Claude veya Gemini de kendi uygulamasıyla olur

Windows'ta başka bir program kurman gerekmez. Python, Node.js veya video programı aranmaz. Node.js ZIP'in içindedir, video programı ilk açılışta bu klasöre iner. Sayfa Chrome veya Edge'de çalışır, Edge Windows ile birlikte gelir.

Mac'te ve Linux'ta önce Node.js ve FFmpeg'i kurarsın, sonra programı `npm start` ile açarsın. Mac adımları [arsevan.studio/indir](https://arsevan.studio/indir#mac) sayfasında, Linux adımları [geliştirici notlarında](belgeler/GELISTIRICI.md).

![Programın ilk ekranı: videoyu yapay zekân hazırlar ya da sen kendin yaparsın](belgeler/ekran.png)

## Windows'ta kurulum

```
ZIP'i indir → "Tümünü ayıkla" de → Arsevan-Studio'ya çift tıkla
```

1. [Arsevan-Studio.zip](https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip) dosyasını indir.
2. İndirdiğin dosyaya sağ tıkla, "Tümünü ayıkla" de. Klasör yerine `C:\ArsevanStudio` yaz, sonra "Ayıkla"ya bas. Masaüstü ve Belgeler OneDrive'a bağlıysa oraya koyduğun videolar internete de yüklenir.
3. Açılan klasördeki `Arsevan-Studio` dosyasına çift tıkla.

İlk açılışta siyah bir pencere gelir ve yaklaşık 120 MB indirir. Bitince program tarayıcında bir sekmede açılır. Sonraki açılışlarda internet gerekmez.

Varsayılan tarayıcın Chrome veya Edge ise sekme orada açılır. Başkaysa bilgisayardaki Chrome, o yoksa Edge kullanılır. İkisi de yoksa varsayılan tarayıcın açılır. Studio tek sekmede kalır. Yapay zekâ çalışırken bu sekmeyi açık bırak, yaptığı değişiklik orada hemen görünür.

Sesini ilk kaydettiğinde tarayıcı mikrofon için izin sorar. "Siteyi ziyaret ederken izin ver"e veya "İzin ver"e bas.

Program siyah pencere açıkken çalışır. Onu küçültebilirsin, kapatırsan program da kapanır. Sekmeyi kapattıysan `Arsevan-Studio` dosyasına yeniden çift tıkla, yaptıkların durur.

**Yeni sürüme geçmek için:** Yeni sürüm çıkınca programın üstünde "Yeni sürüm çıktı, güncelle" yazar. Ona bas. Program yeni sürümü indirir, kapanıp kendiliğinden yeniden açılır. Yaptıkların ve klasörün aynı kalır, yapay zekâda da başka klasör açman gerekmez.

Programın kendi dosyalarından birini değiştirdiysen eskisi `onceki-surum` klasöründe durur. `sahneler` klasöründeki dosyalarda senin değiştirdiğin kalır.

**Sürümün 0.3.0 veya daha eskiyse** program kendini güncelleyemez, bir kez elle geçersin:

1. Siyah pencereyi ve programın sekmesini kapat. [Yeni ZIP'i](https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip) yeni bir klasöre ayıkla, örneğin `C:\ArsevanStudio-2`.
2. Eski klasördeki `dosyalar`, `karakterler` ve `videolar` klasörlerini yeni klasöre kopyala, sonra oradaki `Arsevan-Studio` dosyasına çift tıkla. Video programı bir kez daha iner.
3. Yapay zekâyla çalışıyorsan ChatGPT'de de yeni klasörü aç.

"Karakterim" ve "Videolarım" sekmeleri kendiliğinden dolu gelir, çünkü o kayıtlar `%LOCALAPPDATA%\ArsevanStudio` klasöründe durur.

**Programı silmek için:** Klasörü silmeden önce `dosyalar`, `karakterler` ve `videolar` klasörlerini başka yere kopyala, yoksa onlar da silinir. "Karakterim" ve "Videolarım" sekmelerindekileri de istemiyorsan `%LOCALAPPDATA%\ArsevanStudio` klasörünü de sil.

Programı yapay zekâ açtıysa siyah pencere yoktur. Sekmeyi kapattıktan sonra program 10 dakika daha çalışır, klasörü o yüzden hemen silemeyebilirsin.

### Windows açtırmazsa

**"Dosya Aç - Güvenlik Uyarısı" çıkarsa:** Pencerede "Bilinmeyen Yayımcı" yazar, çünkü programın dijital imzası yok. ZIP'i bu sayfadan indirdiysen "Çalıştır"a bas. "Bu dosyayı açmadan önce her zaman sor" kutusunun işaretini kaldırırsan bir daha sormaz.

**"Windows kişisel bilgisayarınızı korudu" çıkarsa:** Önce "Ek bilgi"ye, sonra "Yine de çalıştır"a bas.

**Virüs programın dosyayı silerse veya "Truva Atı" derse:** 0.2.1 ve önceki sürümlerde Windows Defender `Arsevan-Studio` dosyasını silebiliyordu, son sürümü indir. Son sürümde de olursa virüs programını kapatma, [sorunu yaz](https://github.com/benarsevan/arsevan-studio/issues) ve uyarıda görünen adı ekle.

**Akıllı Uygulama Denetimi engellerse veya çift tıklayınca hiçbir şey olmazsa:**

1. Ayıkladığın klasörü sil.
2. İndirdiğin ZIP dosyasına sağ tıkla ve "Özellikler"i aç.
3. En alttaki "Engellemeyi kaldır" kutusunu işaretle, "Tamam"a bas.
4. ZIP'i yeniden ayıkla ve `Arsevan-Studio` dosyasına çift tıkla.

Bu kutu yalnız o dosyayı etkiler. Windows'un korumasını kapatma. Bu yolu Akıllı Uygulama Denetimi açık bir bilgisayarda henüz denemedik.

### Program açılmazsa veya video çıkmazsa

Sorun sürerse https://github.com/benarsevan/arsevan-studio/issues adresine yaz, bu klasördeki SORUN-RAPORU.txt dosyasını da ekle. GitHub hesabı gerekir, yazdığını herkes görür. Dosyada bilgisayarının özellikleri, hata kodları ve programın son günlük satırları yazar. Sesin, resmin, yazdıkların, adın ve klasör yolların içinde yoktur. Program bu dosyayı kendiliğinden göndermez.

## İlk videon

Sayfa ilk açıldığında "Videonu kim hazırlasın?" diye sorar. Bu bölüm "Kendim yapacağım" yolunu anlatır.

```
Kim konuşsun? → Arkasında ne olsun? → Ne anlatsın? → Videon
```

1. **Kim konuşsun?** Kedi Şevket zaten seçili. İstersen at Doru'yu veya deveyi seç. "Devam"a bas veya önce "Örnek videoyu izle" de.
2. **Arkasında ne olsun?** Bir yer seç veya "Kendi resmim" ile kendi resmini koy.
3. **Ne anlatsın?** "Kaydı başlat"a bas, konuş, "Bitir" de. 10-20 saniye yeter. Mikrofonunu da aynı ekrandan seçersin. Telefonundaki bir ses dosyasını da seçebilirsin (m4a, mp3, ogg, wav).
4. **Videon.** Kamera hareketlerini program ayarlar. "Önce ekranda izle" ile bak, sonra "Videoyu yap"a bas ve sayfayı açık tut. Bitince "Videoyu indir" ile al.

Sayfanın üstünde dört sekme vardır. "Videom" şu an yaptığın videodur. Karakterlerin "Karakterim"de, bütün videoların "Videolarım"da durur. ChatGPT'yi ve öbür servisleri "Bağlantılar"dan yönetirsin.

### Sesin ve sözlerin

Program kaydını kendiliğinden temizler: arkadaki uğultuyu azaltır, sesini aynı düzeye getirir, uzun durakları kısaltır. İlk kaydın silinmez. "Hangi kayıt kullanılsın?" satırından "Gürültüsü silinmiş" veya "İlk hâli" seçersin.

"Konuşmamdan altyazı çıkar"a basarsan program söylediklerini yazar, yanlış yazdığı sözü kutuda düzeltirsin. İlk seferde 199 MB iner, sonra internet gerekmez. Metni önceden yazdıysan düğmenin adı "Altyazıyı sesime göre ayarla" olur ve yazın değişmez.

Yazma süresi bilgisayara bağlıdır. Bizim bilgisayarda 15 saniyelik kayıt 11, 60 saniyelik kayıt 29 saniyede yazıldı.

### Bölümler ve kayıtların

Bir bölüm en çok 60 saniye sürer. Daha uzun bir hikâye için "Bir bölüm daha ekle"ye bas, en çok 5 bölüm olur. Sesi olmayan bölüm videoya girmez, ekranda bunu görürsün.

Yaptıkların kendiliğinden saklanır. Yapay zekâya yaptırdıkların da içinde, bütün videoların "Videolarım" sekmesindedir. "Düzenle" videoyu yeniden açar, "Klasörde göster" dosyasının yerini açar. Kayıtların, resimlerin ve videoların Windows'ta `%LOCALAPPDATA%\ArsevanStudio\taslaklar` klasöründedir. Program bunları silmez.

## Kamera ve altyazı

```
Görünüşünü seç → izle → beğenmediğin cümleyi değiştir → Videoyu yap
```

Sen yeni bir cümleye geçerken kamera yaklaşır veya uzaklaşır. Söylediklerin altyazı olarak çıkar, altyazı yüzün üstüne gelmez. "Videon" ekranındaki "Kamera ve altyazı" satırında dört seçenek vardır:

| Seçenek | Nasıl görünür |
|---|---|
| Sakin | Kamera az değişir, altyazı sadedir. Baştan bu seçilidir |
| Hızlı | Kamera daha sık değişir, her sözün bir kelimesi renklenir |
| Komik | Kamera bazen birden yüze yaklaşır, dakikada en çok üç kısa ses çıkar |
| Sade, altyazısız | Kamera yerinde durur, altyazı çıkmaz |

- **Altyazı:** Kaydı metinden okuduysan altyazı kendiliğinden çıkar. Metin yazmadan konuştuysan video ekranında "Altyazı ekle"ye bas. "Program dinleyip yazsın" dersen yazıyı program çıkarır, "Ben yazayım" dersen sen yazarsın. İkisinde de cümleler sesindeki duraklara yerleşir.
- **Bir cümleyi değiştir:** "Cümle cümle düzenle"ye bas. Her cümlenin yanında küçük bir kare, "Resim koy", "Yakınlık" ve "Geçiş" düğmeleri vardır. Bir cümlede yaptığın değişiklik diğer cümlelerin ayarını bozmaz.
- **Resim:** Seçtiğin resim o cümle başlarken girer. Karakterin yanında durur veya ekranı kaplar.
- **Müzik:** Kendi dosyanı "Müzik koy" ile eklersin. Sen konuşurken müzik kısılır. Programın içinde müzik yoktur. Paylaşacağın videoda kullanma hakkın olan bir müzik seç.
- **Vazgeçmek:** "Geri al" son değişikliği geri alır.

Bu yolda hikâyene özel mekân ve eşya çizilmez. Karakterin senin sözlerine göre yürüsün, eşyasını çıkarsın, şaşırsın istersen "Sahneleri yapay zekâma çizdir"e bas.

Yakınlığı, geçişleri ve resimleri ChatGPT'ye de seçtirebilirsin. "Cümle cümle düzenle" içinde "Hepsini ChatGPT seçsin"e bas, metni kopyala, cevabı geri yapıştır. Program cevabı okuyamazsa videon aynen kalır.

## Kendi karakterin

```
Anlat → ChatGPT'ye çizdir → Resmi yükle → Ağzına tıkla
```

1. "Kim konuşsun?" ekranında "Kendi karakterim"e bas ve neye benzediğini bir iki cümleyle anlat.
2. "Metni kopyala"ya bas, ChatGPT'yi aç, metni yapıştır ve çizmesini bekle.
3. ChatGPT'de resme tıkla, sağ üstteki aşağı ok simgesine bas. Resim İndirilenler klasörüne iner.
4. Resmi sayfaya sürükle. Program resmin arkasını kendisi siler.
5. Büyük resimde ağzına bir kez tıkla. Yandaki ekranda konuştuğunu gör, sonra "Devam"a bas.

Resim önden ve baştan ayağa olsun, arkası tek renk olsun. Kopyaladığın metin bunları zaten ister.

Bu yolda tek resim vardır. Program yalnız ağzı oynatır, karakterin nefes alır ve başı hafifçe kıpırdar. Kolları oynamaz. Yürüyen, ellerini kullanan, yüzü değişen bir karakter için videoyu yapay zekâya yaptır.

Gemini'nin çizdiği bir resimle henüz denemedik.

## Ne anlatacağını bulamazsan

"Ne anlatsın?" ekranında "Önce ne diyeceğimi yazayım"a, sonra "Yapay zekâ yazsın"a bas.

- **Yapay zekân bu klasörde çalışıyorsa** program ona yazacağın mesajı verir. Mesajı kopyala, sohbete yapıştır. Metni önce sana gösterir, onaylayınca sayfana gelir.
- **ChatGPT'nin sitesini kullanıyorsan** açılan penceredeki metni kopyala, siteye yapıştır. Cevabın tamamını kopyalayıp pencereye yapıştır, "Devam"a bas. Bölümleri oku, yanlış varsa düzelt, sonra "Videoma ekle"ye bas.

ChatGPT'yi programa bağladıysan bunlara gerek yok, sohbette istemen yeter.

## Merak edilenler

**Yapay zekâ bağlayacak mıyım?**
Kendin yapıyorsan hayır. Hazır bir karakterle video yapmak için yapay zekâ, hesap veya anahtar gerekmez. Yapay zekân yapsın istersen ChatGPT hesabınla programın içinden girersin, başka uygulama kurmazsın. Ücretsiz ChatGPT hesabıyla henüz denemedik. Claude veya Gemini’yi, klasör açabilen kendi uygulamasıyla kullanabilirsin.

**Ekran kartım yeter mi?**
Yeter. Ayrı bir ekran kartı gerekmez. Aşağıdaki ölçümü de ekran kartını kullanmadan yaptık.

**RAM’im yeter mi?**
8 GB öneriyoruz. 60 saniyelik bir videoda tarayıcı ve yardımcı programlar birlikte yaklaşık 3,5 GB kullanıyor. İşlemcinin dört çekirdeğiyle video yaklaşık bir dakikada hazırlandı. Ölçtüğümüz bilgisayarda Intel i7-13620H işlemci ve 32 GB RAM vardı. Bilgisayar başka işlerle doluyken aynı video 2 dakika 42 saniye sürdü. Süreyi kısaltmak için video ekranında "Daha hızlı" seçeneğini kullan. Daha zayıf bir bilgisayarda denemedik, orada daha uzun sürer.

**Abonelik gerekir mi?**
Kendin yapıyorsan gerekmez. Sayfadaki Gemini anahtarı isteğe bağlıdır. O anahtarla resim çizdirmek ücretlidir ve sohbet aboneliğin bu ücreti karşılamaz.

**İnternet ve boş yer?**
İnternet ilk açılışta ve kaydını programa ilk kez yazdırırken gerekir. Yapay zekâ da internetle çalışır. Program diskte yaklaşık 0,5 GB yer tutar, 1 GB boş yer yeter.

## Gizlilik

- Program yalnız bu bilgisayardan açılır, ağdaki başka bir cihaz bağlanamaz.
- Programı kendin kullanırken sesin, resmin ve videon bilgisayarından çıkmaz. Sesin de bu bilgisayarda yazıya dökülür. Program parçaları bir kez indirilir. Sayfa açılınca program GitHub'a yeni sürüm var mı diye sorar. Bu soruda senin veya videonun bilgisi yoktur, GitHub yalnız internet adresini (IP) görür. Yeni sürüm ancak sen "güncelle"ye basınca iner. Bunun dışında internete yalnız onayladığın Gemini isteği gider.
- Videoyu ChatGPT'ye yaptırırsan ChatGPT ona yazdıklarını, sohbete eklediğin resimleri, sesinden çıkan yazıyı, çizimleri ve videodan alınan kareleri görür. Bu klasördeki öbür dosyaları da açabilir, o yüzden buraya videoyla ilgisi olmayan dosya koyma. Program ses dosyanı ChatGPT'ye göndermez. Claude ve Gemini için de aynısı geçerlidir.
- Bağladığın bir servise yardımcının ondan istediği işin bilgisi gider. Üretim ve değişiklikten önce onay kutusu çıkar, giden bilginin tamamı orada yazar. Şarkı listene bakmak gibi yalnız okuyan işler sorulmadan yapılır.
- Şifreni program görmez, hesabına ChatGPT'nin veya servisin kendi sayfasında girersin. Giriş izni ve sohbetin `%LOCALAPPDATA%\ArsevanStudio` klasöründe durur. Oradaki `baglantilar.json` dosyasını kimseye verme. "Bağlantıyı kes"e basınca izin silinir.
- Program tarayıcındaki çerezleri ve açık oturumları okumaz.

## Bir sorun çıkarsa

Microsoft Edge ilk açılışta kendi eşitleme kutusunu gösterirse o kutuyu kapat, program onun arkasında açıktır.

Ekrandaki mesajın altında "Ayrıntı" bölümü vardır, orada bir kod yazar. Kodu [hata listesinde](belgeler/HATALAR.md) ara.

Kolları ayrı çizilmiş resimler ve Gemini anahtarı [ileri ayarlar](belgeler/ILERI-AYARLAR.md) sayfasında, kodla ilgili bilgiler [geliştirici notlarında](belgeler/GELISTIRICI.md) anlatılır.

## Lisans

Arsevan Studio [MIT lisanslıdır](LICENSE): kullanabilir, değiştirebilir ve paylaşabilirsin. Kullanılan paketlerin lisansları [LISANSLAR.md](LISANSLAR.md) dosyasındadır.

Arsevan karakteri, adı ve logosu bu lisansa dahil değildir, izinsiz kullanılamaz. Programı değiştirip kendi adınla yayımlayacaksan `magaza/gorsel` klasöründeki resimleri ve `magaza/simge.ico` dosyasını kendi logonla değiştir.
