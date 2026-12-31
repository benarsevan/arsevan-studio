# Çizim: karakter, mekân, eşyalar ve öbür kişiler

Bütün çizimler kodla yapılır. `cizim` klasöründe hazır parçalar var. Sen küçük bir tarif dosyası yazarsın, program onu çizer, keser ve denetler. Dosyayı yalnız `studio.cmd` (macOS ve Linux'ta `studio.sh`) ile dene.

```
örneği kopyala → değiştir → komutu çalıştır → resme bak → beğenmediğin yeri düzelt
```

## 1. Karakter

Karakterin tamamı tek dosyadır. Ellerini, ağızlarını, yüz ifadelerini ve yürüyüşünü takım verir.

En yakın örneği `dosyalar/taslak-1/karakter.mjs` olarak kopyala ve değiştir:

- `cizim/ornek/sevket/karakter.mjs`: kısa burunlu kedi, gömlek ve kravat
- `cizim/ornek/at/karakter.mjs`: uzun burunlu, geniş gövdeli at, önlük ve bot
- `cizim/ornek/deve/karakter.mjs`: uzun boyunlu deve, yelek ve şalvar, saçı elle çizilmiş
- Keçi: aşağıdaki kısa karakterden başla, `sac` satırını sil, şunları yaz: `bas = { tip: 'kisa-burun', yanak: 'dar', sakal: 'uzun', killar: '#f4f0e6' }`, `boynuz = { tip: 'keci' }`

Yalnız adı, ten rengini ve baş tipini yazman şart, gerisinin varsayılanı var. Baştan yazılmış kısa bir karakter:

```js
/** Nermin: elli yaşında, kısa, tombul. Topuzlu gri saç, gözlük, hardal hırka, önlük, terlik. Her şeye gülen biri. */
export const ad = 'Nermin';
export const stil = 'keceli';
export const renk = { ten: '#e0a889', goz: '#3f6b57' };
export const oran = { bas: 1.12, bel: 1.35, etek: 1.35, bacak: 0.72, bacakEn: 1.2 };
export const bas = { tip: 'insan', yuz: 'yuvarlak', burun: 'yuvarlak', allik: '#d9736a' };
export const goz = { boy: 1.1, kirpik: true };
export const kas = { tip: 'ince', renk: '#6b6560', egim: 0.3 };
export const agiz = { durus: 0.5, dudak: '#b5483f' };
export const sac = { tip: 'topuz', renk: '#8f8a86' };
export const govde = { tip: 'hirka', renk: '#d09a35', ic: '#f1e6d2' };
export const bacak = { tip: 'esofman', renk: '#5b4a6b' };
export const ayak = { tip: 'terlik' };
export const aksesuar = [{ tip: 'onluk', renk: '#7a9a6a' }, { tip: 'gozluk', renk: '#4a2f2a' }];
```

Bütün alanlar ve seçenekleri `cizim/ALANLAR.md` dosyasındadır, yazmadan önce oku. Yanlış yazdığın alanı komut söyler.

**Üç taslak birbirine benzemesin:**

- Üçü de kişinin anlattığı karakter olsun, ama her biri başka biri gibi dursun. Yalnız rengi değiştirmek yetmez.
- Çizim tarzı (`stil`), saç ve kıyafet üçünde de farklı olsun. Kişi tür söylemediyse baş tipi de farklı olsun.
- Boyu ve eni `oran` ile değiştir: biri uzun ve ince, biri kısa ve tombul.
- Dosyanın başına bir cümleyle kim olduğunu yaz: kaç yaşında, ne iş yapıyor, nasıl biri. Göz kapağını, kaşın eğimini ve ağzın duruşunu ona göre seç.

**Kendine özgü bir ayrıntı ekle.** Yama, çil, dövme, cebinde kalem gibi bir şey `ek` ile çizilir. Yeri bulmak için deve örneğine bak, küçük başla, çiz ve bak.

**Tutması için:** boyun açıkta kalsın. Karakterde parlak yeşil kullanma, zemin sanılır ve silinir. Şapka, saç ve kulak başa bitişik olsun.

Çizdir: `karakter-ciz taslak-1 taslak-2 taslak-3`. Resmi aç ve sor: Üçü yan yana duran üç ayrı kişi mi? Yüzü anlaşılıyor mu? Ayaklarına kadar görünüyor mu?

## 2. Mekân

**Hikâyeye en yakın hazır mekânı kopyala, rengini ve üç dört eşyasını değiştir.** Beş örnek var, `cizim/ornek` klasöründe: `col.mjs`, `sokak.mjs`, `dukkan.mjs`, `salon.mjs`, `ofis.mjs`. Seçtiğini `dosyalar/mekan.mjs` olarak kopyala. O ad önceki videodan kaldıysa üzerine yazma, `sirada` ne diyorsa o adı ver: `mekan-2.mjs`, `esya-2.mjs`, `yan-2.mjs`. Hiçbiri uymuyorsa baştan yaz:

```js
import { duvar, kalem, koy, masa, mekanKagidi, pencere, tahtaZemin } from '../cizim/sahne.mjs';
kalem('mekan', { hava: '#f1e2c4', renk: '#5d4234' });   // ortamın ışığı ve çizginin rengi
export default mekanKagidi([
  duvar('#e8d3a8'), tahtaZemin(1180, '#c79a6c'),
  koy(pencere({ en: 300, boy: 470 }), 904, 836),        // parça, ortası, tabanı
  koy(masa(), 928, 1262, 206),                          // sondaki sayı yüksekliği
]);
```

- Resim 1080 en, 1920 boydur. Listeyi arkadan öne doğru yaz: gök veya duvar, zemin, uzaktaki, kenardaki, öndeki.
- Karakter ortada durur, ayağı 1344 satırına basar. Duvar dibi veya ufuk 1180 yakınında olsun.
- Ortayı, 300 ile 780 arasını boş bırak. Eşyaları iki kenara ve ön köşelere koy. Karakterin başı 460 ile 760 satırları arasına gelir, arkası sade olsun.
- Kişi, yazı, marka ve hikâyede kullanılacak eşya çizme.
- İkinci mekân gerekirse adını değiştir: `dosyalar/ofis.mjs`.

## 3. Eşyalar

Karakterin tuttuğu, koyduğu veya gösterdiği şeylerdir. Bir kağıtta dört yer var: sol üst 1, sağ üst 2, sol alt 3, sağ alt 4. `dosyalar/esya.mjs`:

```js
import { canta, cizgi, dolgu, kagit2x2, kalem, koyu, sekil, termos } from '../cizim/sahne.mjs';
kalem('esya');
const zarf = { boy: 300, ciz: () => sekil([[-200, -300, 1], [200, -300, 1], [200, 0, 1], [-200, 0, 1]], '#e9d9b0', { ic: dolgu([[-220, -320], [-120, -320], [-130, 20], [-220, 20]], koyu('#e9d9b0', 0.2)) }) + cizgi([[-196, -296], [0, -130, 1], [196, -296]]) };
export default kagit2x2([
  { parca: termos(), ekran: 22 },
  { parca: termos({ acik: true }), ekran: 22 },
  { parca: zarf, boy: 300, ekran: 22 },
  { parca: canta(), ekran: 50 },
]);
```

- Açılan eşyayı iki kez koy: kapalı ve açık hâli yan yana, ikisi aynı boyda.
- `ekran` kurgudaki boydur, çizgi kalınlığı ona göre ayarlanır: küçük 10, orta 22, büyük 50, dev 100.
- Eşya kendi yerine sığsın: eni en çok 480, boyu en çok 690. Sığmazsa `boy` değerini küçült, komut da söyler.
- Boş kalacak yere `null` yaz. Yeşil renk kullanma, program siler.
- Hazır parça yoksa kendin çiz. Tabanının ortası sıfır noktasıdır, yukarısı eksidir. Yerler `[x, y]`, köşeler `[x, y, 1]` yazılır. Bütün şekilleri `ciz` içinde kur, solda koyu bir gölge bırak.

## 4. Öbür kişiler

Hikâyede konuşandan başka biri görünecekse `cizim/ornek/yan.mjs` dosyasını `dosyalar/yan.mjs` olarak kopyala, içindeki kişileri değiştir. Bir kağıtta en çok iki kişi olur:

```js
import { kisi, kisiKagidi } from '../cizim/sahne.mjs';

export default kisiKagidi([kisi({
  renk: { ten: '#e0a889' }, bas: { tip: 'insan', yuz: 'yuvarlak' }, sac: { tip: 'topuz', renk: '#8f8a86' },
  govde: { tip: 'hirka', renk: '#3f7a8a' }, bacak: { tip: 'esofman', renk: '#6b4a68' }, ayak: { tip: 'terlik' },
})]);
```

- `kisi` içine `karakter.mjs` dosyasındaki alanlar yazılır, hepsi `cizim/ALANLAR.md` içindedir. Yaşını, işini ve huyunu yüzünden ve kıyafetinden belli et.
- Başı ve kıyafeti ana karakterinkinden farklı olsun, küçük ekranda ikisi karışmasın.
- Sakin ve şaşkın hâlini takım çizer. Kurguda `soyleyen` alanına bu kişiyi yazarsan ağzı sesle oynar.
- Kağıdın üstündeki küçük yüzleri ve siyah beyaz kareleri program okur. Onlara dokunma, videoda görünmezler.

Kişiyi `kisi` ile çiz. Elle çizilmiş kağıt da açılır ama o kişinin ağzı oynamaz.

## Hazır parçalar

Hepsi `cizim/sahne.mjs` içindedir, renk ve boy seçenekleri orada yazar. `koy(parça, x, y, boy, { ayna, don, uzak })` ile konur. `uzak` 0 ile 1 arasındadır, parçayı uzaktaymış gibi soldurur.

- **Açık hava:** `bulut`, `kayaMasa`, `tas`, `cali`, `palmiye`, `agac`, `teker`, `bina`, `sokakLambasi`, `copKutusu`
- **İç mekân:** `pencere`, `kapi`, `tezgah`, `masa`, `tabure`, `saat`, `koltuk`, `abajur`, `televizyon`, `cerceve`, `calismaMasasi`, `bilgisayar`, `ofisKoltugu`, `dosyaDolabi`, `sebil`, `yaziTahtasi`, `ofisPenceresi`
- **Eşya:** `termos`, `kapakBardak`, `canta`, `demlik`, `cayBardagi`, `bardak`, `sise`, `kavanoz`, `kutu`, `kasa`, `cuval`, `saksi`, `kagitlar`
- **Kendi yerini bilenler**, `koy` ile konmaz: `gok`, `tepe`, `kumDalgasi`, `ayakIzi`, `tasZemin`, `duvar`, `duvarKagidi`, `lambri`, `karo`, `supurgelik`, `tahtaZemin`, `hali`, `halifleks`, `ofisTavani`, `raf`, `lamba`. Nasıl yazıldıklarını örneklerde gör.

Çizmek için: `sekil`, `dolgu`, `cizgi`, `firca`, `uzuv` (kol, dal, sap), `tara` (tüy, ot, kumaş dokusu), `kutuYolu`, `elips`, `koyu`, `acik`.

Çizdir: `ciz dosyalar/mekan.mjs dosyalar/esya.mjs`. Resimleri aç ve bak: eşya kapalı ve açık hâlde aynı boyda mı, bir yeri kesilmiş mi, mekânda karakterin duracağı yer boş mu, havada duran bir şey var mı?
