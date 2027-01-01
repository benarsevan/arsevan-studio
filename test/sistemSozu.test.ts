/** Çift tıklanan dosya ve siyah pencere yalnız Windows'ta vardır; macOS ve Linux'ta kişi npm start yazar. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { acilisSozleri } from '../acilis/sozler.mjs';
import { HATALAR, type HataKodu, hataSozu, kapaliSozu, WINDOWS_DISI } from '../src/hatalar.ts';

const KODLAR = Object.keys(HATALAR) as HataKodu[], YALNIZ_WINDOWS = /Arsevan-Studio dosya|çift tıkla|siyah pencere/i;
const hepsi = (sistem: string): string[] => [...Object.values(acilisSozleri(sistem)).flat(), ...KODLAR.flatMap((k) => hataSozu(k, sistem)), kapaliSozu(sistem)];

it("Windows'taki sözler değişmez", () => {
  expect(acilisSozleri('win32')).toEqual({
    yenidenAc: 'Yeniden açmak için Arsevan-Studio dosyasına çift tıkla.',
    baskaKopya: 'Onun siyah penceresini kapat, sonra buradaki Arsevan-Studio dosyasına yeniden çift tıkla.',
    baskaKopyaBekle: '10 dakika sonra buradaki Arsevan-Studio dosyasına yeniden çift tıkla.',
    eskiBekle: '10 dakika sonra Arsevan-Studio dosyasına yeniden çift tıkla.',
    eskiyiKapat: ['Önce eski siyah pencereyi ve tarayıcıdaki sayfasını kapat.', 'Sonra Arsevan-Studio dosyasına yeniden çift tıkla.'],
    kapatabilirsin: 'Bu siyah pencereyi kapatabilirsin, program açık kalır.',
    hazirlaniyor: "Arsevan Studio'yu zaten açtın, öbür siyah pencerede hazırlanıyor.",
    acikBirak: 'Bu siyah pencereyi kapatırsan program da kapanır. İstersen küçült.',
    internetYok: 'Bağlantını kontrol et, sonra Arsevan-Studio dosyasını yeniden aç.',
    sayfaYok: 'Arsevan-Studio dosyasını yeniden aç.',
    yerAc: 'En az 1 GB yer aç, sonra Arsevan-Studio dosyasına yeniden çift tıkla.',
  });
  for (const k of KODLAR) expect(hataSozu(k, 'win32')).toEqual(HATALAR[k]);
  expect(kapaliSozu('win32')).toBe('Program kapalı. Arsevan-Studio dosyasına çift tıkla, bu sayfa kendiliğinden devam eder. Yeni bir sekme açılırsa bunu kapat.');
});
it.each(['darwin', 'linux'])('%s: çift tıklama ve siyah pencere sözü çıkmaz', (sistem) => {
  for (const x of hepsi(sistem)) expect(x).not.toMatch(YALNIZ_WINDOWS);
  for (const k of ['ARS-102', 'ARS-103', 'ARS-105'] as const) expect(hataSozu(k, sistem)[1]).toContain('npm start');
  expect(kapaliSozu(sistem)).toContain('npm start');
});
it('baslat.mjs, derle.mjs ve canli.ts içinde yalnız Windows için olan söz kalmaz', async () => { for (const ad of ['baslat.mjs', 'acilis/derle.mjs', 'src/canli.ts']) expect((await readFile(ad, 'utf8')).replace(/^\s*(\/\/|\/?\*).*$/gm, ''), ad).not.toMatch(YALNIZ_WINDOWS); });
it('hata listesindeki macOS ve Linux sözleri ekrandakiyle aynıdır', async () => { const m = await readFile('belgeler/HATALAR.md', 'utf8'); for (const [kod, cozum] of Object.entries(WINDOWS_DISI)) expect(m).toContain(`- **${kod}:** ${cozum}`); });
