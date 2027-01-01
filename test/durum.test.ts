import { expect, test, vi } from 'vitest';
import { bosCekim } from '../src/cekim/tur.ts';

// Sayfa yoktur: belirteç, adres satırı ve sunucu burada taklit edilir
const yazilan: string[] = [], taslaklar: string[] = []; /** taslak yazmalarının kaçı diske yazılamadı der */ let kalanHata = 0;
vi.stubGlobal('document', { querySelector: () => null }); vi.stubGlobal('location', { pathname: '/' }); vi.stubGlobal('history', { state: null, replaceState: () => undefined });
vi.stubGlobal('fetch', async (yol: string, i: RequestInit) => { const ad = /^\/api\/taslak\/yeni\/dosya\/(.+)$/.exec(yol)?.[1]; if (ad && i.method === 'PUT') yazilan.push(ad); if (i.method === 'PUT' && !ad && kalanHata > 0) { kalanHata--; return Response.json({ kod: 'ARS-202' }, { status: 500 }); } if (i.method === 'PUT' && !ad) taslaklar.push(JSON.parse(String(i.body)).konu); return yol.includes('/dosya/') ? new Response(new Blob(['x'])) : Response.json({ id: 'yeni', guncel: '2026-12-29T00:00:00.000Z' }); });
vi.stubGlobal('window', { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms) });
const { Durum } = await import('../src/durum.ts');

test('Ayrı video olarak saklanan taslak çekimlerin bütün resimlerini, ikinci çizimi ve göz çizimini yanına alır', async () => {
  const d = new Durum(), p = d.proje; p.id = 'eski'; p.cizim = { tur: 'set', resimler: [{ ad: 'kapali', tur: 'kapali', dosya: 'set-kapali.png' }, { ad: 'goz', tur: 'goz', dosya: 'set-goz.png' }], en: 1024, boy: 1536 };
  p.cekimler = [{ ...bosCekim('Kapıyı çaldım'), resim: 'kapi.png', agizlar: { a: 'kapi-a.png' }, ikinci: { resim: 'kapi-2.png', nasil: 'vur' } }, { ...bosCekim('Kimse yok'), poz: 'saskin', arka: 'dukkan.png' }];
  await d.kopyaSakla(); expect(d.hal).toBe('kaydedildi'); expect(d.proje.id).toBe('yeni');
  expect(yazilan.sort()).toEqual(['dukkan.png', 'kapi-2.png', 'kapi-a.png', 'kapi.png', 'set-goz.png', 'set-kapali.png']);
});
test('diske yazılamayan taslak kişi bir şey yapmadan yeniden yazılır; uyarı bir kez çizilir, yazılınca kalkar', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); try {
    const d = new Durum(), haller: string[] = []; d.proje.id = 'eski'; d.addEventListener('kayit', () => haller.push(d.hata?.kod ?? d.hal)); taslaklar.length = 0; kalanHata = 3;
    d.degistir((p) => { p.konu = 'yazdığım'; }); await vi.advanceTimersByTimeAsync(400); await vi.waitFor(() => expect(d.hata?.kod).toBe('ARS-202'), { interval: 1 }); expect(d.riskli).toBe(true); expect(taslaklar).toEqual([]);
    for (let i = 0; i < 3; i++) await vi.advanceTimersByTimeAsync(3000); expect(taslaklar).toEqual(['yazdığım']); expect(d.hal).toBe('kaydedildi'); expect(d.riskli).toBe(false); expect(haller).toEqual(['bekliyor', 'ARS-202', 'kaydedildi']);
  } finally { vi.useRealTimers(); }
});
test('Ses temizlenirken ayrı video olarak saklanan taslak temiz sesi de yanına alır', async () => {
  const d = new Durum(), p = d.proje; p.id = 'eski'; const s = p.sahneler[0]!, ses = (dosya: string) => ({ dosya, ad: 'kayit.wav', sureMs: 1000, metin: '', temiz: false, oteki: null, harita: [], duyulan: [] }); s.ses = ses('ses-1.wav'); yazilan.length = 0;
  // Ham ses kopyalanırken temizleme biter, sonra taslak yazılırken bir ses daha değişir
  const asil = fetch, araya = (dosya: string) => d.degistir(() => { s.ses = { ...ses(dosya), temiz: true, oteki: { dosya: 'ses-1.wav', sureMs: 1000 } }; }); let kayitli = ''; vi.stubGlobal('fetch', async (yol: string, i: RequestInit) => { if (i.method === 'PUT' && yol.endsWith('/ses-1.wav')) araya('temiz-1.wav'); if (i.method === 'PUT' && !yol.includes('/dosya/')) { kayitli = JSON.parse(String(i.body)).sahneler[0].ses.dosya; if (kayitli === 'temiz-1.wav') araya('temiz-2.wav'); } return asil(yol, i); });
  try { await d.kopyaSakla(); await vi.waitFor(() => expect(kayitli).toBe('temiz-2.wav')); expect(yazilan.sort()).toEqual(['ses-1.wav', 'temiz-1.wav', 'temiz-2.wav']); } finally { vi.stubGlobal('fetch', asil); }
});
