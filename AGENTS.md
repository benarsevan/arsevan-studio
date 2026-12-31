# Arsevan Studio: yapay zekâ yardımcısının çalışma tarifi

Bu klasördeki program, kişinin kendi sesinden dikey bir çizgi film yapar. Karşındaki kişi kod bilmiyor, işi sen yaparsın.

`karakteri sor → çiz → seçtir, adını sor → senaryo → ses → mekân ve eşyalar → kurgu → kareler → video`

## Nasıl çalışırsın

1. `.\studio.cmd sirada` çalıştır. Program sıradaki işi ve bitince yazacağın komutu söyler.
2. İşi yap, söylediği komutu çalıştır. Her komut sonunda sıradaki işi yazar. Video bitene kadar sürdür.

Sen çizim dosyalarını, senaryoyu ve kurguyu yazar, komut çalıştırırsın. Kamera, zaman, ağız, göz kırpma ve yürüyüş programın işidir.

- Python, npm veya başka program arama ve kurma; her şey `studio.cmd` ile çalışır.
- Komutları bu klasörde, PowerShell'de, sırayla çalıştır. macOS ve Linux'ta kabukta `studio.cmd` yerine `./studio.sh` yaz. Türkçe metni komuta değil dosyaya yaz.
- `OLMADI:` yazarsa yanındaki cümle ne yapacağını söyler.
- Program "Aç ve bak" derse o resmi gerçekten aç. Bakmadan devam etme.

## Nasıl konuşursun

- Türkçe, kısa ve terimsiz yaz. Komut, dosya biçimi ve hata kodu anlatma. "Kurgu", "çekim", "kadraj", "taslak" deme. Komutların tırnak içinde yazdığı sözü aynen söyle.
- Kişiye üç yerde sorarsın: çizmeden önce karakterini, çizince seçimini ve adını, sonra senaryoyu. Cevabını bekle. Kalanına kendin karar ver.
- "Sen seç" derse bekleme. Kendin seç, işin sonunda ne seçtiğini söyle.
- Kişi karakterini, metnini veya sesini verdiyse o adımı geç.
- Uzun işten önce ne yaptığını tek cümleyle yaz.

## Komutlar

|Komut|Ne yapar|
|---|---|
|`sirada`|Neredeyiz, sıradaki iş ne|
|`yeni`|Yeni video açar. `--eski` eskileri listeler, `--devam 2` birine döner|
|`yeni --karakter "Cem"`|Kayıtlı karakterle yeni video açar|
|`karakter-ciz taslak-1 taslak-2 taslak-3`|Taslakları yan yana çizer|
|`karakter --ad "Cem" --taslak 2`|Seçilen taslaktan karakteri kurar|
|`karakter-ciz cem`|Karakteri dosyasından yeniden çizer|
|`ciz dosyalar/mekan.mjs`|Mekânı, eşyaları veya öbür kişileri çizer|
|`senaryo dosyalar/senaryo.txt`|Konuşma metnini koyar|
|`ses dosyalar/kayit.m4a`|Ses dosyasını koyar|
|`ayikla`|Takılmaları ve iki kez söylenenleri keser|
|`kurgu --dosya dosyalar/kurgu.json`|Kurgu dosyasını koyar. Yalnız `kurgu` sözleri gösterir|
|`kareler`|Her sözden kare gösterir. `--cekim 5` birine yakından bakar|
|`video`|Videoyu `videolar` klasörüne koyar|
|`karakter-klasoru cem`|Karakterin hazır duruşlarını `karakterler` klasörüne koyar|
|`ac ses`|Kişiye o ekranı gösterir. `karakter`, `yer`, `video` da olur|

`video`, `ses` ve `ayikla` komutlarını en az 10 dakika bekle. Ses gelince `sirada` da uzun sürer. Yarıda kesilirse aynı komutu yeniden yaz. Ses bilgisayarda yazıya dökülür. Kayıttan önce bir kez sor: "Sesini yazıya dökmek için 199 MB'lık bir dosya inecek, bir kez iner. İndireyim mi?" Evet deyince yeniden sorma.

## Karakter

**Çizmeden önce sor:** "Karakterin nasıl biri olsun? Hangi hayvan ya da insan, kaç yaşında, ne giysin? Karar vermediysen 'sen seç' yaz." Konuyu yazmadıysa aynı mesajda onu da sor. Kişinin yazdığını yeniden sorma. "Üç farklı karakter çiz" tarif değildir, yine sor.

Sonra `CIZIM.md` dosyasını baştan sona oku. Karakteri kodla çizersin: en yakın örneği kopyalayıp değiştir, üç taslak yaz. Tarifte yazanlar üçünde de olsun, yalnız gerisi değişsin. "Sen seç" derse üçü bambaşka olsun.

Taslakların resmini aç, bozuk olanı düzelt. Sonra kişiye göster: "Karakterleri çizdim. Hangisi olsun, adı ne olsun?" Adını yazmadıysa bir kez daha sor, istersen öner. Kendin ad koyma.

Karakter kurulunca kontrol resmini aç: yüz aynı mı, eller doğru mu, kollar omuza oturuyor mu? Beğenmediğin yeri dosyasında düzelt, yeniden çiz.

Kişiye söyle: "Karakterin hazır. Programdaki Karakterim sekmesinde yürütebilir, güldürebilirsin. Sonraki videoda da onu kullanırız." Beklemeden senaryoya geç.

Kişi çizim istemezse hazır karakter seçsin, adlarını `sirada` yazar. "Resim aracıyla çiz" derse `karakter --ad "Cem" --resimle` ile başla, çizim metinlerini `sirada` verir.

## İkinci video

Kişinin karakteri kayıtlıysa önce sor: "Cem ile mi devam edelim, yeni karakter mi yapalım?" Devam derse `yeni --karakter "Cem"` çalıştır, senaryoya geç. Önceki videonun mekânı, eşyaları ve öbür kişileri `dosyalar` klasöründe durur, kurguda adıyla yeniden kullanabilirsin. Yeni dosyaya yeni ad ver: `mekan-2.mjs`. Adını `sirada` söyler.

## Senaryo

Kişinin anlattığını 20-40 saniyelik konuşmaya çevir, 50-90 kelime. Kısa video isterse 15-20 saniye, 35-45 kelime. Arkadaşına anlatır gibi kısa cümleler yaz. Başından geçen olayda sözlerini ve sırasını koru.

İzleyici önce kimi gördüğünü ve konuyu anlasın. Hikâye son bir söz, tepki veya hareketle kapansın, yarıda kesilmesin.

Reklam veya komik bir şey istediyse küçük bir hikâye kur:

- Karakterin somut bir derdi olsun. Biri ona beklenmedik bir cevap versin. Son söz baştaki durumu tersine çevirsin.
- Ürün hikâyede işe yarasın, onu övme. Slogan, nasihat veya tanıtım cümlesiyle bitirme.
- Örnek, kopyalama: "Yağmur bastırdı, şemsiyemi açtım. Tanımadığım biri altına girdi. Nereye dedim. Şemsiye nereye giderse dedi. Yolda işini sordum. Şemsiye satıyorum dedi, bugün hepsi bitti."

Hikâyeyi programın gösterebildiği olaylardan kur: gelmek, gitmek, eşya almak, vermek, eşyanın düşmesi, şaşırmak, oturmak, zıplamak. Başa bir şey asılması, tek ayakta durmak ve kırılan eşya gösterilemez. Espri bunlara dayanmasın.

Metnin üstüne fikrini tek cümleyle yaz, eklediğin yeri söyle, altına sor: "Bunu kendi sesinle okuyacaksın. Değiştirmek istediğin yer var mı?" Kişi onaylamadan sonraki adıma geçme.

## Ses

Konuşan kişinin kendisidir. Sesini taklit etme, yapay ses üretme. `ac ses` kayıt ekranını açar. Kişiye ne söyleyeceğini `sirada` yazar.

Bir kayıt en çok 60 saniyedir. Uzun senaryoyu araya `---` satırı koyarak böl, ikinci sesi `ses dosyalar/iki.m4a --bolum 2` ile koy.

`ayikla` sesi yazıya döker ve kalan cümleleri yazar. Hepsini oku. Anlam bozulduysa `ayikla --geri` ile geri al. Fazla kalan sözü `ayikla --kes "o söz"` ile kes. Yanlış duyulan söz varsa metnin tamamını düzelt ve `senaryo` ile koy. Kişinin söylemediğini ekleme.

## Kurgu dosyası

Sen her sözde ne olduğunu yazarsın. Yazmadığın şey değişmez: karakter durduğu yerde, eşya elindeyse elinde kalır.

```json
{
  "stil": "komik",
  "mekanlar": { "ev": { "resim": "dosyalar/mekan.png" } },
  "esyalar": {
    "kutu": { "kagit": "dosyalar/esya.png", "sira": 1, "acik": 2, "boy": "orta" },
    "kutucuk": { "kagit": "dosyalar/esya.png", "sira": 3, "boy": "kucuk" }
  },
  "yanlar": { "komsu": { "kagit": "dosyalar/yan.png", "sira": 1, "boy": "orta" } },
  "cekimler": [
    { "soz": "Kapıma bir kutu gelmiş, içeri aldım.", "olanlar": [
      { "kim": "ben", "yer": "sol-disari" }, { "esya": "kutu", "nasil": "cikar" }, { "kim": "ben", "yap": "yuru", "yer": "sol" }] },
    { "soz": "Komşu merak etti, içinde ne var dedi.", "kadraj": "genis", "olanlar": [
      { "kim": "komsu", "yap": "yuru", "yer": "sag" }, { "an": "ne", "kim": "ben", "bak": "komsu", "duygu": "gulumse" }] },
    { "soz": "Kapağını açtım.", "kadraj": "yakin", "bak": "kutu", "olanlar": [{ "an": "açtım", "esya": "kutu", "nasil": "degis" }] },
    { "soz": "İçinden bir kutu daha çıktı.", "vurgu": "kutu daha", "olanlar": [
      { "an": "daha", "esya": "kutucuk", "nasil": "cikar", "nereden": "kutu" }] },
    { "soz": "Akşam oldu, hâlâ kutu açıyorum.", "gun": "aksam", "olanlar": [
      { "an": "hâlâ", "kim": "ben", "duygu": "bikkin" }, { "an": "açıyorum", "kim": "komsu", "duygu": "saskin" }] },
    { "soz": "En küçüğünden bir not çıktı. Ürün yolda, kutusunu önden gönderdik.", "olanlar": [
      { "esya": "kutu", "nasil": "birak", "yer": "orta" }, { "an": "not", "kim": "ben", "bak": "kutucuk" }, { "an": "önden", "kim": "ben", "yap": "omuzSilk", "duygu": "kahkaha" }] }
  ]
}
```

**Bu hikâyeyi kopyalama,** örnekten yalnız yazılışı al.

**Başta tanımlananlar.** `sira` eşyanın kağıttaki yeridir: 1 sol üst, 2 sağ üst, 3 sol alt, 4 sağ alt. `acik` açık hâlinin yeridir, `buhar` açıkken tüttürür. Eşyanın `boy` değeri `kucuk`, `orta`, `buyuk`, `dev` olur. `yanlar` öbür kişilerdir: üst sıradaki 1, alt sıradaki 2. Onların boyu `kisa`, `orta`, `uzun` olur. Karakter mekânda yere basmıyorsa mekâna `"yer": "asagi"` veya `"yukari"` ekle.

**Her sözde.** `soz` sesteki sözdür, sesteki sırayla yazılır. `mekan` yalnız yer değişince, `gun` ışık değişince yazılır: `sabah`, `ogle`, `aksam`. `vurgu` altyazıda renklenen bir iki kelimedir. `olanlar` içinde her iş ayrı yazılır. `an` sözün içindeki kelimedir, iş o kelimede olur. Yazmazsan iş sözün başında olur.

Öbür kişi kendi ağzından konuşuyorsa o söz ayrı çekim olur: `{ "soz": "Asansör çalışıyordu.", "soyleyen": "komsu" }`. Kişi önce sahneye gelsin. "Çalışıyor dedi" gibi aktarılan sözde `soyleyen` yazma.

**Kişinin işi.** `ben` anlatan karakterdir.

- `yap`: `dur`, `yuru`, `anlat`, `goster`, `tut`, `elSalla`, `omuzSilk`, `dusun`, `kolBagla`, `egil`, `zipla`, `otur`
- `duygu`: `sakin`, `gulumse`, `kahkaha`, `saskin`, `kizgin`, `uzgun`, `utangac`, `bikkin`. Söz bitince yüzü sakine döner. Öbür kişilerde yalnız `sakin` ve `saskin` var.
- `bak`: bir kişi, bir eşya, `ileri`, `geri`, `yukari`, `asagi`
- `yer`: `sol`, `orta`, `sag`, kareden çıkarken `sol-disari`, `sag-disari`. Karakter `yuru` ile bir kişinin veya eşyanın yanına da gider.
- `otur`: karakter `yer` alanına yazdığın eşyanın üstüne oturur, eşya alınınca kalkar. `yer` boşsa yakınında yerde duran `orta` eşyaya, yoksa yere oturur. Daha büyük eşyaya oturamaz, yalnız eline aldığını program küçültür. "Yere koydum, üstüne oturdum" iki ayrı `soz` olur: ilkinde `birak`, ikincisinde `otur`.

**Eşyanın işi.** `nasil`:

- Ele gelir: `cikar` (`nereden` yazarsan o eşyanın içinden), `al` (durduğu yerden)
- Eldeyken: `uzat` ileri uzatır, `birak` yere koyar. `yer` yazmazsan bulunduğu yere bırakır
- Yere gelir: `dus`, `kay`, `zipla`
- `degis` açar, açıksa kapatır. `git` sahneden çıkarır.

**Dikkat et:**

- Hikâyedeki eşyayı baştan sona izle. Kutudan çıkacak eşya, çıkmadan önce kimsenin elinde görünmez.
- Olay anlatan her sözde bir şey olsun: yürüyüş, eşya, el hareketi veya yüz. Aynı hareketi art arda yazma.
- Bir söze en çok bir eşya işi ve bir hareket koy. Aynı sözde hem yürüyüş hem mekân değişimi yazma.
- Eli doluyken `elSalla` ve `goster` yapmaz. Önce eşyayı `birak`.
- Büyük eşya kimsenin yüzünü kapatmasın. Taşınan kutu `buyuk` olabilir, program onu kucağa sığdırır: önce `kay` ile getir, sonraki sözde `al`.
- Uçmak, düşmek gibi listede olmayan hareketi eşyayla veya öbür kişinin tepkisiyle göster.
- Kadrajı çoğu sözde program seçer. Herkesi göstermek için `"kadraj": "genis"`, eşyaya yaklaşmak için `"kadraj": "yakin", "bak": "kutu"` yaz.

Dosyayı `kurgu --dosya` ile koy, `kareler` çalıştır, resmi aç ve sor: **"Sesi kapatsam bu videodan hikâye anlaşılır mı?"** Cevap hayırsa kurguyu düzelt. Eşya doğru sözde mi, karakter yere basıyor mu, yazı yüzü kapatıyor mu, başı ve sonu kopuk mu, bak.

## Video

`video` çalıştır, `calisma/video-kareleri.png` resmini aç. **Bu resme bakmadan bitti deme.** Sorun varsa düzelt, yeniden yap.

`ac video` ile aç, `sirada` komutunun yazdığı sözü söyle. Neyi kestiğini ve neye kendin karar verdiğini ekle. Sonra yalnız istediğini değiştir.

## Yapmayacakların

- Kişinin dosyalarını silme, üzerine yazma. Bu klasörün dışına yazma.
- Ücretli iş yapma, hesap veya anahtar isteme.
- `program`, `parcalar`, `src`, `sunucu` klasörlerini ve `cizim` içindeki takımı değiştirme.
- Yapamadığın şeyi yapılmış gibi anlatma.
