# Geliştirici notları

Program iki parçadır: tarayıcıda çalışan sayfa ve yalnız `127.0.0.1` adresini dinleyen yerel sunucu.

```
Sayfa ── ses, resim, taslak ──→ Sunucu ──→ %LOCALAPPDATA%\ArsevanStudio
Sayfa ── kareler (JPEG) ─────→ Sunucu ──→ FFmpeg ──→ MP4
```

Kayıt klasörünün Windows'taki yeri budur. macOS ve Linux'taki yeri aşağıda "macOS ve Linux" bölümünde yazar.

Kaydın temizi ayrı dosyadır, ham kayıt hiç değişmez. Durak kısalınca `ses.harita` ham anı temiz ana çevirir. Yazıya dökme hep ham kaydı okur ve `ses.duyulan` alanına yazar. Sözlerin zamanı saklanmaz, `sahneKelimeleri(sahne)` her seferinde yazıdan, duyulandan ve haritadan kurar.

```
Ham kayıt ─→ sunucu/ses/temizle.ts ─→ temiz kayıt + harita ─┐
    └─────→ sunucu/yazi.ts ─→ duyulan sözler ───────────────┴→ sahneKelimeleri(sahne)
```

Kareleri sayfa çizer. Önizleme ve MP4 aynı işlevi kullanır, bu yüzden ekranda gördüğün videoda da aynıdır.

## Kurgu nasıl çalışır?

```
metin + ses → cumle.ts (cümle zamanları) → plan.ts (çekimler, yazılar, efektler) → film.ts (kare)
```

- `zamanla` cümleleri sesteki duraklara yerleştirir. Kelime zamanı varsa `SahneSesi.kelimeler` alanına `{ kelime, basMs, bitMs }[]` ver, yerleştirme onu kullanır. Kayıt yazıya döküldüyse `Durum.film()` bu alanı `sahneKelimeleri` ile doldurur, dökülmediyse boş bırakır.
- `kurguKur` aynı girdiden hep aynı planı üretir. Kullanıcının değiştirdiği cümle `Sahne.duzen` içinde durur, metin değişince cümlenin sözüyle yeniden eşlenir.
- Parçalara ayrılmış çizimde el hareketleri de plandaki cümle zamanlarını kullanır. Bu yüzden kamera, el hareketinin ortasında değişmez.
- Efekt sesleri `src/kurgu/ses.ts` içinde kodla üretilir. Depoda efekt veya müzik dosyası yoktur.

## Çizilmiş sahneler videoya nasıl girer?

```
çekim listesi + sözlerin zamanı → cekim/plan.ts (hangi resim, ne zaman) ─┐
karakter seti (ağızlar, pozlar) → cekim/set.ts (yüze oturan yamalar) ────┴→ cekim/ciz.ts (kare)
```

- Karakter seti bir klasör dolusu resimdir. `kapali` şarttır. `a`, `e`, `o`, `f`, `az` ağızdır, `goz` gözleri kapalı çizimdir, başka her ad pozdur. `goz` yoksa karakter göz kırpmaz. Program hiçbir resmi bükmez, yalnız ağzın yerine çizilmiş ağzı koyar.
- Bir çekim sesteki sözle başlar. Söz kayıtta bulunamazsa plan onu ve en yakın sözü döndürür, `video` komutu durur.
- Bir sahnenin ikinci çizimi olabilir (`ikinci`). Program iki çizimi hizalar ve yalnız değişen yeri oynatır: `vur`, `gitgel` veya `degis`.
- Listede olmayan sözde program karakteri kendisi gösterir. Pozu soru sözüne ve poz adlarına bakarak seçer.
- Karaktere uymayan çizim `film.sorunlar` listesine adıyla girer, kalanı kullanılır. Ajan bu listeyi kişiye değil, kendine iş olarak okur.
- Tek resimli karakterin kolları sabit durur. Parçalara ayrılmış çizimde kol ayrı parçaysa oynar. Önce tek resimde kodla kol büküyorduk, görüntü bozulduğu için 29.12.2026'da kaldırdık.

## Ajan nasıl çalışır?

Bir komut hangi yoldan videoya dönüşür?

```
studio.cmd → studio.mjs ── istek dosyası ──→ sunucu/ajan.ts ──→ görünmeyen sayfa (src/ajan/isci.ts) ──→ taslak, kare, MP4
                parcalar/isler  ←── sonuç dosyası ──┘
```

- Komut işi dosyayla bırakır, ağ kullanmaz. Bu yüzden ağı kapalı ve yalnız bu klasöre yazabilen bir ajan da çalışır. Açık program yoksa komut kendisi açar. Açamazsa kişiden `Arsevan-Studio` dosyasına çift tıklamasını ister. macOS ve Linux'ta komut `studio.sh` ile çalışır, program açılamazsa kişiden `npm start` yazması istenir.
- Görünmeyen sayfa Windows'un Edge'ini konuk kipinde açar, Edge yoksa Chrome'u kullanır. macOS ve Linux'ta sırayla Chrome, Edge ve Chromium denenir, hiçbiri yoksa Firefox veya (Linux'ta) Zen kullanılır. Çizim, kurgu ve video ekrandakiyle aynı koddan geçer.
- Komutlar programın taslaklarını kullanır. Kişinin tarayıcısındaki açık sekme, komutun yaptığı değişikliği hemen gösterir.
- Sunucu, komutta verilen dosyayı yalnız bu klasörün içinden okur. Kontrol resmini `calisma`, videoyu `videolar` klasörüne yazar.
- Özel sahneler `sahneler` klasöründedir, biçimi `sahneler/OKU.md` dosyasında yazar. `sunucu/sahne.ts` saat, rastgele sayı ve sayfa nesnelerini kullanan dosyayı nedenini söyleyerek geri çevirir. Bu denetim hatayı önler, kötü niyetli kodu durdurmaz.

## Yardımcı ve bağlantılar nasıl çalışır?

Sohbete yazılan söz nasıl işe dönüşür?

```
src/ekranlar/sohbet.ts → sunucu/yardimci/sohbet.ts ──→ ChatGPT (sunucu/baglanti/chatgpt.ts)
                              ↑                          │ araç çağrısı
                              └── sonuç ←── yerel.ts: studio.mjs komutları, bu klasördeki dosyalar
                                       ←── uzak.ts: bağlı servisler (MCP), önce kişinin onayı
```

- Yardımcı, `AGENTS.md` ve `CIZIM.md` dosyalarını dışarıdaki ajan gibi okur ve aynı komutları kullanır. Yeni bir komut iki yolda da çalışır.
- Giriş kişinin tarayıcısında olur (OAuth, PKCE). Dönüş `127.0.0.1` üstünde 5291-5294 kapılarından birine gelir. Giriş izinleri `baglantilar.json`, sohbet `sohbet.json` dosyasındadır, ikisi de kayıt klasöründe durur. İzinler tarayıcı sayfasına ve günlüğe gitmez.
- Kayıt kabul etmeyen servis programı `belgeler/arsevan-studio.json` dosyasından tanır. Dosya `https://arsevan.studio/baglanti/arsevan-studio.json` adresinde yayımlanır. Kapıları veya adresi değiştirirsen ikisini birlikte güncelle.
- Servis adresi yalnız `https` olur ve ev ağına bakamaz (`ag.ts`).
- Servisin "yalnız okur" dediği araç, listemizdeki servislerde sorulmadan çalışır. Kişinin kendi eklediği serviste ilk kullanımda sorulur. Öbür her araç her seferinde kişinin onayını bekler.
- Yapay zekânın yazdığı `.mjs` çizimi Node'da hiç çalışmaz. `acilis/kutu.mjs` dosyayı ve istediği dosyaları okur, görünmeyen sayfa onları kapalı bir kutuda çalıştırır (`sunucu/cizimKutusu.ts`). Sınırı tarayıcı koyar: ayrı köken (`sandbox`), her isteği kapatan CSP ve ayrı bir Worker. Node'un `--permission` seçeneği ve `node:vm` denendi, ikisinden de internete çıkan yol bulundu, onlara dönme.
- Yeni bir hazır servis `servisler.ts` içindeki `BILINEN` listesine, simgesi `src/ekranlar/simge.ts` dosyasına eklenir.

## Komutlar

| Komut | İş |
|---|---|
| `npm ci` | Kilit dosyasındaki paketleri kurar |
| `npm run gelistir` | Geliştirme sunucusunu açar |
| `npm run derle` | Tipleri denetler ve sayfayı derler |
| `npm run paketle` | Dağıtılacak `cikti/Arsevan-Studio.zip` dosyasını üretir |
| `npm run paket-dene` | Üretilen ZIP'i yeni bir klasörde açar, sahte mikrofonla video yapar ve GEÇTİ veya KALDI yazar. `-- --tam` eklenirse FFmpeg gerçekten iner. `-- --guncelle` eklenirse program önce kendini sahte bir yeni sürüme günceller, videoyu o sürüm yapar |
| `npm run magaza` | Microsoft Store'a yüklenecek `cikti/Arsevan-Studio.msix` dosyasını üretir. Windows SDK ister |
| `npm start` | Programı bilgisayardaki Node.js ile açar |
| `npm test` | Birim testlerini koşar |
| `npm run test:ekran` | Derlenmiş programı Chrome veya Edge'de baştan sona dener ve MP4 üretir. `ARSEVAN_EKRAN=firefox` verilirse Firefox'ta dener, önce bir kez `npx playwright-core install firefox` gerekir |

| Değişken | İş |
|---|---|
| `ARSEVAN_PORT` | Bağlantı noktasını değiştirir, varsayılan 5280 |
| `ARSEVAN_VERI` | Veri klasörünü değiştirir |
| `ARSEVAN_TARAYICI=0` | Sayfanın kendiliğinden açılmasını durdurur |
| `ARSEVAN_GUNCELLEME=0` | GitHub'da yeni sürüm aranmasını durdurur |
| `ARSEVAN_SISTEM=1` | Paketteki Node.js ve inen FFmpeg yerine bilgisayarda kurulu olanları kullanır. macOS ve Linux'ta hep kurulu olanlar kullanılır |

Windows'ta kaynak kodu indirdiysen de `Arsevan-Studio.cmd` dosyasına çift tıkla, macOS ve Linux'ta `npm start` yaz. İkisi de bilgisayarda kurulu Node.js 22.18 veya yenisini ister. Program ilk açılışta paketleri kurar ve sayfayı derler. Ayrıntılar `parcalar/gunluk.log` dosyasına yazılır. Örnek sesler `node araclar/ornek-ses.mjs` ile yeniden üretilir.

| Klasör | İçinde ne var |
|---|---|
| `acilis` | Bağlantı noktasını bulan, eksik parçaları indiren ve sayfayı derleyen dosyalar |
| `src/ekranlar` | Dört ekran, "Kendi karakterim" ve üç sekme |
| `src/sahne` | Karenin çizimi ve kahramanın hareketi |
| `src/kurgu` | Kurgu: cümle zamanları, kamera planı, altyazı, geçiş, görsel, efekt sesi ve müzik |
| `src/cekim` | Karakter seti, çekim listesi ve çizilmiş sahnelerin karesi |
| `src/ajan` | Komutların yaptığı iş. Komutlara yazılan sözler `cekim.ts` dosyasındadır |
| `src/kukla` | Parça kağıtlarından kurulan karakter: kesme, yürüyüş, eller, yüz |
| `cizim` | Çizim takımı ve örnekleri. Yapay zekâ karakteri, mekânı ve eşyayı bununla çizer. `karakter-ciz` ve `ciz` komutları kullanır |
| `src/ice-al` | Resmin arkasını silme, ağzı bulma |
| `src/rig/paket` | Karakter motoru 1.0.0. Bağlandığı tek dosya `src/rig/index.ts` |
| `src/cizim/paket` | Programın odası ve fırça. Kodla çizilir |
| `src/cizim/mekan` | Kahramanın arkasındaki dört hazır mekân. Yerleri ve ışığı `src/cizim/mekan.ts` dosyasındadır |
| `sunucu` | Taslaklar, FFmpeg, yazıya dökme, ajan komutları ve isteğe bağlı Gemini bağlantısı |
| `sunucu/ses` | Kaydın temizlenmesi: ölçüm, süzgeçler, duraklar, S sesleri |
| `src/ses` | Kayıt, ağız, zaman haritası ve sözlerin zamanı |
| `kahramanlar` | Hazır kahramanlar, her biri kendi klasöründe. Yenisini eklemenin biçimini kaynak koddaki `kahramanlar/README.md` anlatır |

Sunucu yabancı adresten gelen isteği ve sayfanın belirtecini taşımayan yazmayı reddeder. Gemini adresi `generativelanguage.googleapis.com` olarak sabittir. Anahtar yalnız sunucunun belleğinde durur.

## Microsoft Store paketi

`Store paketi → ArsevanStudio.exe → kişinin ArsevanStudio klasörü → Arsevan-Studio.cmd`

Windows, Store paketinin içine dosya yazdırmaz. Bu yüzden `magaza/Ac.cs` programı `%USERPROFILE%\ArsevanStudio` klasörüne kurar ve oradan açar. Klasörün içi ZIP'tekiyle aynıdır, yapay zekâ `studio.cmd` dosyasını orada çalıştırır. Yeni sürüm gelince program dosyaları yenilenir. `dosyalar`, `karakterler`, `videolar` ve kişinin sahneleri değişmez.

`magaza/kimlik.json` paketin adını ve yayıncısını tutar. Store'a yüklerken oraya Partner Center'ın verdiği değerler yazılır. Paket imzasız üretilir, Store imzalar. Ekranda ZIP veya çift tıklama geçen yeni bir cümle yazarsan karşılığını `araclar/magazaIci.mjs` dosyasına ekle, yoksa paket üretilmez.

## macOS ve Linux

Program macOS ve Linux'ta yalnız kaynak koddan açılır. Önce şunlar kurulu olmalı:

- Node.js 22.18 veya yenisi
- FFmpeg 5.1 veya yenisi. `ffmpeg` ve `ffprobe` ikisi de `PATH` içindeki aynı klasörde olmalı, yoksa program `ARS-102` hatasını verir
- Chrome, Edge veya Chromium. Hiçbiri yoksa sayfa varsayılan tarayıcıda açılır

Kaynak kodun klasöründe `npm start` yaz. İlk açılış paketleri kurar ve sayfayı derler, bu yüzden bir kez internet gerekir.

| Sistem | Kayıtların durduğu klasör |
|---|---|
| macOS | `~/Library/Application Support/ArsevanStudio` |
| Linux | `$XDG_DATA_HOME/ArsevanStudio`. Bu değişken yoksa veya tam yol değilse `~/.local/share/ArsevanStudio` |

`ARSEVAN_VERI` verilirse her sistemde o klasör kullanılır.

Programı daha önce macOS veya Linux'ta kaynak koddan açtıysan eski kayıtların program klasöründeki `ArsevanStudio` klasöründe durur ve kendiliğinden taşınmaz, onları kullanmak için o klasörün içindekileri yeni yere kopyala.

Tarayıcı sırayla Chrome, Edge ve Chromium olarak aranır. Windows'taki gibi varsayılan tarayıcıya öncelik verilmez.

Yapay zekâya yaptırma yolu, programın içindeki ChatGPT sohbetiyle veya klasörü kendi yapay zekâ uygulamasında açarak kullanılır. Klasörde komutlar `./studio.sh sirada` diye yazılır; dosya çalıştırılamıyorsa `sh studio.sh sirada` da olur. Görünmeyen sayfa için Chrome, Edge, Chromium veya Firefox kurulu olmalı.

Windows dışında henüz çalışmayanlar:

- Sesi yazıya dökme. Program `ARS-703` hatasını verir, ne dediğini kutuya kendin yazarsın.
- Çift tıklanan ZIP paketi. `Arsevan-Studio.cmd` ve indirdiği parçalar Windows içindir.
