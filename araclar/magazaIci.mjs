/** Microsoft Store paketinin içi: Windows'un istediği tanıtım dosyası ve Store'dan kuran kişinin gördüğü sözler. */
import { join } from 'node:path';

const kacir = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
/** kimlik: Partner Center'ın verdiği ad ve yayıncı (magaza/kimlik.json). Sürümün dördüncü sayısı Store'a ayrılmıştır, 0 olur. */
export function tanitim({ ad, yayinci, yayinciAdi }, surum) {
  if (!/^\d+\.\d+\.\d+$/.test(surum)) throw new Error(`Sürüm üç sayı olmalı: ${surum}`);
  return `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10" xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10" xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10" xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities" IgnorableNamespaces="uap desktop rescap">
  <Identity Name="${kacir(ad)}" Publisher="${kacir(yayinci)}" Version="${surum}.0" ProcessorArchitecture="x64" />
  <Properties><DisplayName>Arsevan Studio</DisplayName><PublisherDisplayName>${kacir(yayinciAdi)}</PublisherDisplayName><Logo>gorsel\\StoreLogo.png</Logo></Properties>
  <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" /></Dependencies>
  <Resources><Resource Language="tr-TR" /></Resources>
  <Applications>
    <Application Id="ArsevanStudio" Executable="ArsevanStudio.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="Arsevan Studio" Description="Kendi sesinle çizgi film karakteri konuştur" BackgroundColor="transparent" Square150x150Logo="gorsel\\Square150x150Logo.png" Square44x44Logo="gorsel\\Square44x44Logo.png" />
    </Application>
  </Applications>
  <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
`;
}

/** Store'dan kuran kişi dosyaya çift tıklamaz ve ZIP indirmez; program Başlat menüsünden açılır. Kesme işareti kıvrıktır, düz olsa koddaki tek tırnaklı sözü bitirirdi. */
const AC = 'Başlat menüsünden Arsevan Studio’yu', SOZLER = [
  // Store kopyası hep aynı yere kurulur; kişi klasörü taşırsa program onu orada bulamaz
  [/Klasörün içindekileri C:\\ArsevanStudio klasörüne taşı, sonra oradaki Arsevan-Studio dosyasına çift tıkla\./g, () => `Virüs programın engelliyorsa izin ver, sonra ${AC} yeniden aç.`],
  [/Kişiden klasörün içindekileri C:\\\\ArsevanStudio klasörüne taşımasını iste\./g, () => `Kişiden, virüs programı engelliyorsa izin vermesini ve ${AC} yeniden açmasını iste.`],
  [/Program ZIP'in içinden açılmaz\./g, () => 'Programın bazı dosyaları eksik.'],
  [/İndirdiğin ZIP dosyasına sağ tıkla, sonra "Tümünü ayıkla"yı seç\./g, () => 'Bu pencereyi kapat.'],
  [/açılan klasördeki Arsevan-Studio dosyasına çift tıkla\./g, () => `${AC} aç, eksikler kendiliğinden tamamlanır.`],
  [/(?:(?:bu klasördeki|buradaki) )?Arsevan-Studio dosyasına (yeniden |bir kez )?çift tıklamasını/gi, (_, x) => `${AC} ${x ?? ''}açmasını`],
  [/(?:(?:bu klasördeki|buradaki) )?Arsevan-Studio dosyasına (yeniden |bir kez )?çift tıklasın/gi, (_, x) => `${AC} ${x ?? ''}açsın`],
  [/(?:(?:bu klasördeki|buradaki) )?Arsevan-Studio dosyasına (yeniden |bir kez )?çift tıkla(?![a-zçğıöşü])/gi, (_, x) => `${AC} ${x ?? ''}aç`],
  [/Arsevan-Studio dosyasını yeniden aç/g, () => `${AC} yeniden aç`],
  [/ZIP dosyasını yeniden indir, sağ tıkla ve "?Tümünü ayıkla"? de\.(?: Sonra yeni klasörü burada aç\.)?/g, () => `${AC} yeniden aç, eksikler kendiliğinden tamamlanır.`],
  [/Yeni sürüm çıkınca programın üstünde "Yeni sürüm çıktı, güncelle" yazar\. Ona bas, program kendini yeniler\./g, () => "Yeni sürüm Microsoft Store'dan kendiliğinden gelir."],
  [/Yeni sürüme geçerken yeni ZIP'i ayrı bir klasöre ayıkla, bu üç klasörü oraya kopyala\. Kayıtların kendiliğinden gelir\./g, () => "Yeni sürüm Microsoft Store'dan kendiliğinden gelir, bu klasörlere dokunmaz."],
];
export const magazaSozu = (yazi) => SOZLER.reduce((s, [a, b]) => s.replace(a, b), yazi);
/** Çevrilmeden kalan söz: yeni bir cümle eklenmiş ama buraya yazılmamıştır. Açıklama satırlarına bakılmaz. */
export const eskiSoz = (yazi) => yazi.split('\n').filter((s) => !/^\s*(rem |\/\*|\*|\/\/)/.test(s)).map((s) => /.{0,30}(?:Arsevan-Studio dosya(?!sının)|Tümünü ayıkla|C:\\+ArsevanStudio).{0,30}/.exec(s.replace(/\/\*.*?\*\//g, ''))?.[0]).find(Boolean) ?? '';
/** Windows SDK'nın en yeni makeappx ve makepri araçları. */
export function sdkBul(klasorler, kok) { const s = klasorler.filter((x) => /^10\.0\.\d+\.\d+$/.test(x)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1); return s ? join(kok, s, 'x64') : ''; }
