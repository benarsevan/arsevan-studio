import { afterAll, expect, it, vi } from 'vitest';
import { projeCoz } from '../src/ortak.ts';

// Görünmeyen sayfa burada tarayıcısız açılır: sunucu ve çizim hazırlığı taklit edilir
vi.mock('../src/uretim/oyuncuAc.ts', () => ({ oyuncuAc: async () => ({ oyuncu: {}, tek: null }) }));
vi.mock('../src/cizim/index.ts', async (asil) => ({ ...(await asil<object>()), mekanlariAc: async () => undefined }));
vi.mock('../src/kurgu/altyazi.ts', async (asil) => ({ ...(await asil<object>()), yaziTipiAc: async () => undefined }));
const ID = '0123456789abcdef', OTEKI = 'fedcba9876543210', SESSIZ = 'abcdef0123456789', METINSIZ = '89abcdef01234567', yazilan: { konu: string; sahneler: { anlati: string }[] }[] = [];
type Cevap = { tamam: boolean; metin: string; taslak?: string }; const isler: { komut: string; s?: object; ek?: string[]; taslak?: string; sistem?: string }[] = [{ komut: 'senaryo', ek: ['Kapıyı çaldım. Kimse açmadı.'] }, { komut: 'kurgu', s: { stil: 'sakin', zemin: 'uzay' } }, { komut: 'kurgu', s: { stil: 'sakin' } }, { komut: 'yeni', s: { karakter: 'YokBoyle' }, taslak: OTEKI }, { komut: 'yeni', s: { eski: true }, taslak: OTEKI }, { komut: 'yeni', s: { eski: true }, taslak: OTEKI, sistem: 'darwin' }, { komut: 'sirada', taslak: SESSIZ }, { komut: 'sirada', taslak: SESSIZ, sistem: 'darwin' }, { komut: 'sirada', taslak: SESSIZ, sistem: 'linux' }, { komut: 'sirada', taslak: METINSIZ }, { komut: 'sirada', taslak: METINSIZ, sistem: 'darwin' }, { komut: 'sirada', taslak: METINSIZ, sistem: 'linux' }], yenilendi = vi.fn(), cevaplar = isler.map(() => { let ver: (v: Cevap) => void = () => undefined; const soz = new Promise<Cevap>((r) => { ver = r; }); return { soz, ver }; }); let no = 0;
vi.stubGlobal('document', { querySelector: () => null, createElement: () => ({ getContext: () => null }) }); vi.stubGlobal('location', { pathname: '/', reload: yenilendi }); vi.stubGlobal('history', { state: null, replaceState: () => undefined }); vi.stubGlobal('window', globalThis);
const taslak = (konu: string, guncel: string) => Response.json({ ...projeCoz({ konu }, ID), guncel });
vi.stubGlobal('fetch', (yol: string, i: RequestInit = {}) => {
  if (yol === '/api/ajan/is') { const x = isler[no]; if (!x) return new Promise(() => undefined); return Promise.resolve(Response.json({ is: { id: 'is', s: {}, ek: [], taslak: ID, ...x, hafiza: {}, sahneler: [], dosyalar: [] } })); }
  if (yol === '/api/ajan/sonuc') cevaplar[no++]!.ver(JSON.parse(String(i.body)).s);
  if (yol === '/api/taslak') return Promise.resolve(Response.json([ID, OTEKI].map((id, i) => ({ id, ad: `Video ${i + 1}`, guncel: '2026-12-29T09:00:00Z', dolu: true, bitti: false })))); if (yol === '/api/karakter') return Promise.resolve(Response.json([{ ad: 'Cem', cizim: { tur: 'tek' } }]));
  if (yol === `/api/taslak/${OTEKI}`) return Promise.resolve(Response.json({ ...projeCoz({ konu: 'Yeni video' }, OTEKI), guncel: '1' }));
  if (yol === `/api/taslak/${METINSIZ}`) return Promise.resolve(Response.json({ ...projeCoz({ konu: 'Metni bekleyen video', adim: 1 }, METINSIZ), guncel: '1' }));
  if (yol === `/api/taslak/${SESSIZ}`) return Promise.resolve(Response.json({ ...projeCoz({ konu: 'Metni yazılmış video', sahneler: [{ anlati: 'Kapıyı çaldım. Kimse açmadı.' }] }, SESSIZ), guncel: '1' })); if (yol === '/api/yazi') return Promise.resolve(Response.json({ hazir: false, iniyor: false, inen: 0, toplam: 199e6, hata: null }));
  if (!yol.startsWith(`/api/taslak/${ID}`)) return Promise.resolve(Response.json({}));
  if (i.method !== 'PUT') return Promise.resolve(yazilan.length ? taslak('Kişinin yazdığı konu', '2') : taslak('', '1'));
  yazilan.push(JSON.parse(String(i.body))); return Promise.resolve(yazilan.length === 1 ? Response.json({ kod: 'ARS-205' }, { status: 400 }) : Response.json({ guncel: '3' }));
});
afterAll(() => { vi.unstubAllGlobals(); });
// Sayfanın bütün kodu burada yüklenir: yükleme süresi makinenin yüküne bağlıdır, testin süresine sayılmaz
await import('../src/ajan/isci.ts');

it('komut sürerken kişi aynı videoya yazdıysa komut durmaz, ikisinin yazdığı da kalır', async () => {
  const s = await cevaplar[0]!.soz; expect(s.metin).toContain('Senaryo yazıldı: 2 cümle'); expect(s.tamam).toBe(true);
  expect(yazilan.length).toBeGreaterThanOrEqual(2); expect(yazilan[1]!.konu).toBe('Kişinin yazdığı konu'); expect(yazilan[1]!.sahneler[0]!.anlati).toBe('Kapıyı çaldım. Kimse açmadı.');
});
it('yarıda kalan komut "olmadı" der ve değişikliğini atar; kaydedilen kurgu gösterilemese de "kaydedildi" der', async () => {
  const kotu = await cevaplar[1]!.soz; expect(kotu.tamam).toBe(false); expect(kotu.metin).toContain('"zemin" için "uzay" olmaz'); expect(kotu.metin).not.toContain('kaydedildi');
  const iyi = await cevaplar[2]!.soz; expect(iyi.tamam).toBe(true); expect(iyi.metin).toContain('Kurgu kaydedildi. Çekimler daha gösterilemiyor: Bu videoda ses yok.'); expect(yenilendi).toHaveBeenCalledTimes(1);
});
// Sayfada önceki işin videosu (ID) duruyor, kişi ekranda OTEKI videoya geçti
it('açılamayan yeni video, komutların çalıştığı videoyu değiştirmez', async () => { const s = await cevaplar[3]!.soz; expect(s.tamam).toBe(false); expect(s.metin).toContain('"YokBoyle" adlı karakter yok'); expect(s.taslak).toBeUndefined(); });
it('eski videoların listesi videoyu değiştirmez; açık olan, kişinin ekrandaki videosudur', async () => { const s = await cevaplar[4]!.soz; expect(s.tamam).toBe(true); expect(s.taslak).toBeUndefined(); expect(s.metin).toMatch(/2\. Video 2, .*\(açık olan\)/); expect(s.metin).not.toMatch(/1\. Video 1, .*\(açık olan\)/); expect(s.metin).toContain('SIRADAKİ İŞ'); });
it("iş sistemini taşıyorsa sayfa komutları ona göre yazar: macOS'ta ./studio.sh, sistem verilmeyen işte Windows'taki gibi", async () => { const win = await cevaplar[4]!.soz, mac = await cevaplar[5]!.soz; expect(win.metin).toContain('.\\studio.cmd '); expect(win.metin).not.toContain('studio.sh'); expect(mac.tamam).toBe(true); expect(mac.metin).toContain('./studio.sh '); expect(mac.metin).not.toContain('studio.cmd'); });
// Sesi yazıya döken parça inmemiş; metni yazılmış, sesi bekleyen video (SESSIZ) açık
it("inecek dosya yalnız Windows'ta sorulur: soru aynen kalır, macOS ve Linux'ta çıkmaz", async () => {
  const win = await cevaplar[6]!.soz; expect(win.metin).toContain('SIRADAKİ İŞ: kişinin ses kaydı.\nÖnce kişiye sor: "Sesini yazıya dökmek için 199 MB\'lık bir dosya inecek, bir kez iner. İndireyim mi?" Cevabını bekle. Daha önce evet dediyse sorma. Evet deyince başka soru sormadan şunları yap:\nKayıt ekranını aç: .\\studio.cmd ac ses');
  for (const no of [7, 8]) { const s = await cevaplar[no]!.soz; expect(s.tamam).toBe(true); expect(s.metin).toContain('SIRADAKİ İŞ: kişinin ses kaydı.\nKayıt ekranını aç: ./studio.sh ac ses'); expect(s.metin).not.toMatch(/İndireyim|MB/); }
});
// Metni daha yazılmamış video (METINSIZ) açık; kişi kayıtlı sesini koyarsa parça Windows'ta iner
it("kayıtlı ses konmadan önce de inecek dosya yalnız Windows'ta sorulur", async () => {
  const win = await cevaplar[9]!.soz; expect(win.metin).toContain('SIRADAKİ İŞ: senaryo.'); expect(win.metin).toContain('Kişi sesini zaten kaydettiyse senaryo yazma: .\\studio.cmd ses dosyalar/<ses dosyası>\nSes dosyasını koymadan önce kişiye sor: "Sesini yazıya dökmek için 199 MB\'lık bir dosya inecek, bir kez iner. İndireyim mi?" Cevabını bekle. Daha önce evet dediyse sorma.');
  for (const no of [10, 11]) { const s = await cevaplar[no]!.soz; expect(s.tamam).toBe(true); expect(s.metin).toContain('SIRADAKİ İŞ: senaryo.'); expect(s.metin).toContain('Kişi sesini zaten kaydettiyse senaryo yazma: ./studio.sh ses dosyalar/<ses dosyası>'); expect(s.metin).not.toMatch(/İndireyim|MB/); }
});
