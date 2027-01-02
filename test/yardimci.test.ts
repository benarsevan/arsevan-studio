/** Görünmeyen sayfayı açacak tarayıcı yoksa kişi bunu ChatGPT'ye girmeden önce, giriş düğmesinin üstünde okur. */
import { readFileSync } from 'node:fs';
import { afterAll, expect, it, vi } from 'vitest';

// Sayfanın kodu burada tarayıcısız yüklenir: sunucunun /api/baglanti cevabı taklit edilir
let ek: Record<string, unknown> = {};
vi.stubGlobal('document', { querySelector: () => null });
vi.stubGlobal('fetch', (yol: string) => Promise.resolve(Response.json(yol === '/api/baglanti' ? { chatgpt: { bagli: false, izinsiz: false, eposta: '', surumler: [], surum: '', bilgi: false }, servisler: [], sistem: 'darwin', ...ek } : { mesajlar: [], calisiyor: false, is: '' })));
afterAll(() => { vi.unstubAllGlobals(); });
const { tarayiciYokSozu, yardimci } = await import('../src/yardimci.ts');

it("tarayıcı yokken çıkan söz sisteme göredir; Windows'ta Edge, macOS ve Linux'ta Chrome kurdurur", () => {
  expect(tarayiciYokSozu('win32')).toBe('Bilgisayarda Edge veya Chrome bulunamadı. Çizim için Microsoft Edge kur.');
  for (const sistem of ['darwin', 'linux']) expect(tarayiciYokSozu(sistem)).toBe('Bilgisayarda Chrome, Edge, Chromium veya Firefox bulunamadı. Çizim için Google Chrome kur.');
});
it('sunucu tarayıcı yok demedikçe sayfa tarayıcıyı var sayar', async () => {
  expect(yardimci.tarayici).toBe(true); await yardimci.al(); expect(yardimci.tarayici).toBe(true); expect(yardimci.sistem).toBe('darwin');
  ek = { tarayici: false }; await yardimci.al(); expect(yardimci.tarayici).toBe(false); ek = { tarayici: true }; await yardimci.al(); expect(yardimci.tarayici).toBe(true);
});
it('uyarı iki yerde de giriş düğmesinin hemen üstünde durur, düğme kalır', () => {
  const oku = (y: string): string => readFileSync(y, 'utf8');
  expect(oku('src/ekranlar/ikiYol.ts')).toContain("'Karakterini ve sahnelerini yardımcın çizer, metnini yazar. Sesini sen kaydedersin. Kendi ChatGPT planın kullanılır.'), uyari, chatgptDugmesi(bilgi), bilgi.yer,");
  expect(oku('src/ekranlar/baglantilar.ts').match(/tarayiciUyarisi\(\), (?:h\('div', \{ sinif: 'sira' \}, )?chatgptDugmesi\(bilgi\)/g)).toHaveLength(2);
});
