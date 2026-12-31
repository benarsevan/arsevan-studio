# Özel sahne yazmak

Buradaki her `.js` dosyası bir sahnedir ve bir cümle boyunca ekranda oynar. Dosyanın adı sahnenin adıdır: `cay-bardagi.js` → `"sahne": "cay-bardagi"`. Adda yalnız küçük harf, rakam ve tire olur.

En kısa sahne:

```js
export const ayarlar = { yazi: 'Üçüncü çay' };

export function ciz(c, { t, sure, en, boy, serbest, ayar, kalem: K, renk: R, yazi, yumusak }) {
  c.fillStyle = R.duvar; c.fillRect(0, 0, en, boy);
  const x = serbest.x + serbest.en / 2, y = serbest.y + serbest.boy / 2, dolu = yumusak(0, sure * 0.8, t);
  K.kutu(c, x - 90, y - 60, 180, 240, '#FFF6E6');
  K.kutu(c, x - 78, y + 168 - 210 * dolu, 156, 210 * dolu, R.kiremit, { k: 0 });
  yazi(ayar.yazi, x, y - 130, 64, { en: serbest.en });
}
```

`ciz` her karede baştan çağrılır. `c` tuvalin 2D çizim nesnesidir. İkinci değerin içindekiler:

| Ad | Ne |
|---|---|
| `t`, `sure` | Sahne başlayalı geçen süre ve sahnenin süresi, saniye |
| `en`, `boy` | Tuvalin ölçüsü: `tam` yerleşimde 720x1280, `yan` yerleşimde 860x780 |
| `serbest` | `{ x, y, en, boy }`. Altyazının ve karakterin girmediği alan. Okunacak yazı burada dursun |
| `karakter` | `tam` yerleşimde karakterin durduğu alt köşe: `'sol'` veya `'sag'` |
| `altyazi` | `tam` yerleşimde altyazının durduğu şerit: `{ ust, alt }`. Altyazı yoksa `null`. Buraya yazı koyma |
| `kelimeler` | Söylenen sözler: `{ kelime, bas, son }`, saniye. Bir şeyi söze denk getirmek için |
| `ayar` | `ayarlar` ile kurgudaki `ayar` birleşir |
| `renk` | Programın renkleri: `murekkep`, `kagit`, `krem`, `hardal`, `duvar`, `kiremit`, `yesil`, `mavi`, `gri`, `kayit`, `ahsap`, `metal` |
| `kalem` | Mürekkep çizgisiyle çizer: `kutu(c, x, y, en, boy, renk, { k })`, `daire(c, x, y, r, renk, { k })`, `hat(c, [[x, y], ...], kalinlik, renk)`, `sekil(c, noktalar, renk, { k, egri })`, `tarama(c, a, b, adet, uzunluk, aci)`. `k` kontur kalınlığıdır |
| `yazi` | `yazi(metin, x, y, boy, { renk, en, hiza, kontur })`. Uzun yazı `en` içine sığacak kadar küçülür |
| `yumusak(a, b, x)` | x, a ile b arasında ilerlerken 0'dan 1'e yumuşak geçiş |
| `ara(a, b, u)`, `kis(x, a, b)` | İki sayının arası, sınırlama |
| `rasgele(n)` | 0-1 arası sayı. Aynı `n` hep aynı sayıyı verir |

Kurallar:

- Aynı `t` hep aynı resmi vermeli. Saat, `Math.random`, `import` ve sayfa nesneleri kapalıdır.
- Hareket sahnenin ilk beşte dördünde bitsin, son hâl okunacak kadar dursun.
- Yazıları `ayarlar` içine koy, dosyayı değiştirmeden kurgudan değişsin.
- `fis.js` ve `bildirim.js` çalışan iki örnektir. Onları değiştirme, yeni dosya aç.
- Tanımadığın birinin sahne dosyasını bu klasöre koyma. Sahne, program içinde çalışan koddur.

Bu sahneler yalnız cümle cümle kurulan videoda çalışır. Çekim listesi olan videoda onların yerine çizilmiş resim kullanılır.

Bakmak için: `.\studio.cmd kurgu --cumle 3 --sahne cay-bardagi`, sonra `.\studio.cmd kareler --cumle 3`. macOS ve Linux'ta `.\studio.cmd` yerine `./studio.sh` yaz. Hata varsa komut dosyanın adını ve nedenini yazar.
