/** /api adresleri. İşin kendisi taslak, video ve Gemini modüllerindedir; burada yalnız istek okunur ve yanıt yazılır. */
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { basename, join } from 'node:path';
import { kimlik, veriYolu } from '../acilis/kapi.mjs';
import { dosyaGoster, edgeOnce } from '../acilis/tarayici.mjs';
import { ArsHata, hataKoduMu, HATALAR } from '../src/hatalar.ts';
import type { GeminiIsi } from '../src/gemini.ts';
import { HZ, nesne, SINIR } from '../src/ortak.ts';
import { wavYaz } from '../src/ses/wav.ts';
import { EN_COK_BAYT, PAKET } from '../src/uretim/kare.ts';
import type { Ajan } from './ajan.ts';
import { Chatgpt } from './baglanti/chatgpt.ts';
import { GirisBirakildi } from './baglanti/giris.ts';
import { KUTU_YOLU, kutuVer } from './cizimKutusu.ts';
import { Kasa } from './baglanti/kasa.ts';
import { Servisler } from './baglanti/servisler.ts';
import { Adimlar } from './adim.ts';
import { Canli } from './canli.ts';
import { diskDoldu, ffmpegKlasoru, sesCoz } from './ffmpeg.ts';
import { temizle } from './ses/temizle.ts';
import { Yazici } from './yazi.ts';
import { Gemini } from './gemini/istemci.ts';
import { Guncelleme } from './guncelle.ts';
import { govde, hostDenetle, istekDenetle } from './guvenlik.ts';
import { Karakterler } from './karakter.ts';
import { KLASOR, YERLER } from './klasor.ts';
import { sahneKodu } from './sahne.ts';
import { Taslaklar } from './taslak.ts';
import { VideoIsleri } from './video.ts';
import { EK_BOYU, Sohbet } from './yardimci/sohbet.ts';
import { gorulenResim } from './yardimci/yerel.ts';

export interface ApiAyari { port: number; veri: string; gemini?: Gemini; yazici?: Yazici; /** özel sahnelerin klasörü */ sahneler?: string; /** komut satırından gelen işler */ ajan?: Ajan; /** açık sekmeler */ canli?: Canli; /** içinde "dosyalar" bulunan klasör */ kok?: string; /** kişinin ChatGPT hesabı; testte sahtesi */ chatgpt?: Chatgpt; /** Suno gibi bağlı servisler */ servisler?: Servisler; sohbet?: Sohbet; /** yeni sürüm haberi ve kurulumu */ guncelleme?: Guncelleme; /** güncelleme dosyaları hazır: programı kapatır, yeni sürümü açar */ yenidenAc?: () => void; /** programın çalıştığı sistem; verilmezse process.platform */ sistem?: string }
/** Kutuda çizilen karakterin cevabı birkaç MB tutar; öteki isteklerin sınırı 1 MB. */
const CIZIM_BOYU = 128e6;
const BU_KLASOR = kimlik(join(import.meta.dirname, '..'));
export function apiKur(a: ApiAyari) {
  const taslaklar = new Taslaklar(a.veri), karakterler = new Karakterler(a.veri, taslaklar), video = new VideoIsleri(a.veri), gemini = a.gemini ?? new Gemini(), yazici = a.yazici ?? new Yazici(), guncelleme = a.guncelleme ?? new Guncelleme(), canli = a.canli ?? new Canli(join(a.veri, 'acik-sekme')), adimlar = new Adimlar({ taslaklar, video, haber: () => canli.yolla({ tur: 'adim' }), ...(a.kok ? { kok: a.kok } : {}), ...(a.ajan ? { hafiza: async () => (await a.ajan!.hafizaOku()).hafiza } : {}) }); void video.temizle();
  const kasa = new Kasa(join(a.veri, 'baglantilar.json')), chatgpt = a.chatgpt ?? new Chatgpt(kasa), servisler = a.servisler ?? new Servisler(kasa), sohbet = a.sohbet ?? new Sohbet(join(a.veri, 'sohbet.json'), chatgpt, servisler, (h) => canli.yolla({ tur: 'sohbet', ...h }), { port: a.port, ...(a.kok ? { kok: a.kok } : {}) });
  const json = (y: ServerResponse, v: unknown) => { y.setHeader('Content-Type', 'application/json; charset=utf-8'); y.setHeader('Cache-Control', 'no-store'); y.end(JSON.stringify(v)); };
  const oku = async (i: IncomingMessage, enCok = 1e6) => { try { return nesne(JSON.parse((await govde(i, enCok)).toString('utf8'))); } catch (h) { throw h instanceof ArsHata ? h : new ArsHata('ARS-104', 'İstek okunamadı.'); } };

  /** Sayfa isteği bırakırsa süren iş de durur. */
  const birakinca = (y: ServerResponse) => { const dur = new AbortController(); y.on('close', () => { if (!y.writableEnded) dur.abort(); }); return dur.signal; };

  async function yonlendir(i: IncomingMessage, y: ServerResponse, u: URL): Promise<void> {
    const m = i.method ?? 'GET', p = u.pathname.split('/').slice(2).map(decodeURIComponent), [bolum, id = '', alt = '', ad = ''] = p;
    if (bolum === KUTU_YOLU && m === 'GET') return kutuVer(y);
    if (bolum === 'durum' && m === 'GET') return json(y, { uygulama: 'arsevan-studio', klasor: BU_KLASOR, /** kişi ChatGPT'de bu yolu yapıştırır; başka site okuyamaz (istekDenetle), günlüğe yazılmaz */ yol: KLASOR, /** çalışan sürüm; klasördeki dosyalar yenilendiyse baslat.mjs eskisinin açık kaldığını anlar */ surum: canli.surum, kayit: kimlik(a.veri), pencere: process.env.ARSEVAN_AJAN !== '1', ffmpeg: !!ffmpegKlasoru(), gemini: gemini.hazir, /** sayfa sonradan açıldıysa yapay zekânın bağlandığını buradan öğrenir */ ajanAn: a.ajan?.komutAn ?? 0 });
    if (bolum === 'surum') {
      if (!id && m === 'GET') return json(y, await guncelleme.durum()); if (id === 'indir' && m === 'POST') return json(y, await guncelleme.indir());
      if (id === 'kur' && m === 'POST') { if (a.ajan?.mesgul || sohbet.mesgul || video.mesgul || yazici.calisiyor) throw new ArsHata('ARS-904'); guncelleme.kur(); y.on('finish', () => a.yenidenAc?.()); return json(y, {}); }
    }
    if (bolum === 'canli' && m === 'GET') {
      if (id === 'acik') { const acik = await canli.acikMi(true); if (acik) canli.yolla({ tur: 'goster' }); return json(y, { acik }); }   // çift tıklanan program sekme açmadan önce sorar
      const sekme = u.searchParams.get('sekme') ?? ''; if (id || !/^[\w-]{8,40}$/.test(sekme)) throw new ArsHata('ARS-104'); canli.baglan(sekme, y); return;
    }
    if (bolum === 'sahne' && m === 'GET') { y.setHeader('Content-Type', 'text/javascript; charset=utf-8'); y.setHeader('Cache-Control', 'no-store'); y.end(await sahneKodu(a.sahneler ?? YERLER.sahneler, id.replace(/\.js$/, ''))); return; }
    if (bolum === 'ajan' && a.ajan) return ajanIsi(a.ajan, id, i, y, u);
    if (bolum === 'hata' && m === 'POST') { const { kod } = await oku(i); if (!hataKoduMu(kod)) throw new ArsHata('ARS-104'); console.error(`HATA ${kod} sayfada`); return json(y, {}); }   // günlüğe ve sorun raporuna yalnız kod düşer
    if (bolum === 'taslak') {
      if (!id && m === 'GET') return json(y, await taslaklar.liste()); if (!id && m === 'POST') { const p = await taslaklar.yarat(); await a.ajan?.gec(p.id, true); return json(y, p); }
      if (id && !alt && m === 'GET') return json(y, await taslaklar.ac(id)); if (id && !alt && m === 'PUT') return json(y, { guncel: (await taslaklar.yaz(id, await oku(i), u.searchParams.get('sekme') ?? '')).guncel });
      if (alt === 'gec' && m === 'POST') { const p = await taslaklar.ac(id); await a.ajan?.gec(id, !p.cekimler.length && p.sahneler.every((x) => !x.ses && !x.anlati.trim())); return json(y, {}); }   // kişi ekranda bu videoyu açtı
      if (alt === 'video' && m === 'GET') return json(y, { video: await video.sonVideo(id) });
      if (alt === 'klasor' && m === 'POST') { const v = await video.sonVideo(id); if (!v) throw new ArsHata('ARS-201'); dosyaGoster(video.cikti(v.id)); return json(y, {}); }   // yol istekten değil, programın kaydından gelir
      if (alt === 'temizle' && m === 'POST') { const yol = taslaklar.dosyaYolu(id, ad), sinyal = birakinca(y); await stat(yol).catch(() => { throw new ArsHata('ARS-201'); }); let t; try { t = await temizle(await sesCoz(yol, sinyal), sinyal); } catch (h) { if (h instanceof ArsHata) throw h; if (!sinyal.aborted) console.error(`Ses temizlenemedi: ${(h as Error).message}`); throw new ArsHata('ARS-307'); } const dosya = `temiz-${randomUUID().slice(0, 13)}.wav`; await taslaklar.dosyaYaz(id, dosya, Buffer.from(wavYaz(t.ses, HZ))); return json(y, { dosya, sureMs: Math.round((t.ses.length / HZ) * 1000), harita: t.harita }); }
      if (alt === 'yazi' && m === 'POST') { const yol = taslaklar.dosyaYolu(id, ad), sinyal = birakinca(y); await stat(yol).catch(() => { throw new ArsHata('ARS-201'); }); return json(y, { kelimeler: await yazici.dok(await sesCoz(yol, sinyal), sinyal) }); }
      if (alt === 'dosya' && m === 'PUT') { await taslaklar.dosyaYaz(id, ad, await govde(i, SINIR.wav)); return json(y, {}); }
      if (alt === 'dosya' && m === 'GET') return dosyaVer(i, y, taslaklar.dosyaYolu(id, ad), dosyaTuru(ad));
    }
    if (bolum === 'adim' && id === 'secenek' && m === 'GET') { y.setHeader('Cache-Control', 'no-store'); return dosyaVer(i, y, adimlar.secenekYolu, 'image/png'); }   // taslakların yan yana resmi
    if (bolum === 'adim' && m === 'GET') return json(y, await adimlar.al(id, u.searchParams.get('kukla') === '1'));
    if (bolum === 'karakter') {
      if (!id && m === 'GET') return json(y, await karakterler.liste()); if (id && !alt && m === 'PUT') { await karakterler.degistir(id, await oku(i)); return json(y, {}); }
      if (alt === 'video' && m === 'POST') { const p = await karakterler.video(id); await a.ajan?.gec(p.id, true); return json(y, p); } if (alt === 'koy' && m === 'POST') return json(y, await karakterler.koy(id, ad)); if (alt === 'klasor' && m === 'POST') { await karakterler.klasorAc(id); return json(y, {}); }
      if (alt === 'dosya' && m === 'GET') return dosyaVer(i, y, await karakterler.dosya(id, ad), dosyaTuru(ad));
    }
    if (bolum === 'video') {
      if (!id && m === 'POST') { const g = await oku(i), t = await taslaklar.ac(String(g.taslak)); return json(y, { id: await video.baslat(t, g.fps, g.kareler, g.tur, g.olcek) }); }
      if (alt === 'ses' && m === 'PUT') { await video.ses(id, await govde(i, SINIR.wav)); return json(y, {}); } if (alt === 'kare' && m === 'POST') return json(y, { gelen: await video.kare(id, Number(u.searchParams.get('sira')), await govde(i, PAKET * EN_COK_BAYT)) });
      if (alt === 'bitir' && m === 'POST') return json(y, await video.bitir(id)); if (alt === 'iptal' && m === 'POST') { await video.iptal(id); return json(y, {}); }
      if (alt === 'dosya' && m === 'GET') { const yol = video.cikti(id); if (u.searchParams.has('indir')) y.setHeader('Content-Disposition', `attachment; filename="video.mp4"; filename*=UTF-8''${encodeURIComponent(basename(yol)).replace(/['()*]/g, (x) => `%${x.charCodeAt(0).toString(16)}`)}`); return dosyaVer(i, y, yol, 'video/mp4'); }
    }
    if (bolum === 'yazi') { if (!id && m === 'GET') return json(y, yazici.durum()); if (id === 'indir' && m === 'POST') return json(y, yazici.indir()); if (id === 'dur' && m === 'POST') { yazici.durdur(); return json(y, {}); } }
    if (bolum === 'baglanti') return baglantiIsi(m, id, alt, i, y); if (bolum === 'yardimci') return yardimciIsi(m, id, i, y, u);
    if (bolum === 'gemini' && m === 'POST') {
      if (id === 'anahtar') { const g = await oku(i); if (g.sil === true) gemini.anahtarSil(); else gemini.anahtarKoy(g.anahtar); return json(y, { gemini: gemini.hazir }); }
      if (id === 'iste') {
        const g = await oku(i), is = g.is as GeminiIsi; if (!['sahne', 'karakter', 'arkaPlan'].includes(is) || typeof g.istem !== 'string' || !g.istem.trim() || g.istem.length > 8000) throw new ArsHata('ARS-104'); const dur = new AbortController(); y.on('close', () => { if (!y.writableEnded) dur.abort(); });
        const s = await gemini.iste(is, g.istem, g.onay, dur.signal); if (s.png) { y.setHeader('Content-Type', 'image/png'); y.end(s.png); return; } return json(y, { metin: s.metin });
      }
    }
    y.statusCode = 404; y.end();
  }
  /** Giriş kişinin tarayıcısında sürer; bitince açık sayfaya haber gider. Adres günlüğe yazılmaz, içinde kişinin e-postası olabilir. */
  const girisiIzle = (id: string, g: { adres: string; bitti: Promise<void> }) => { void g.bitti.then(() => canli.yolla({ tur: 'baglanti', id }), (h: unknown) => { if (h instanceof GirisBirakildi) return; const e = h instanceof ArsHata ? h : new ArsHata('ARS-802'); if (!(h instanceof ArsHata)) console.error(`Giriş tamamlanamadı: ${(h as Error).message}`); canli.yolla({ tur: 'baglanti', id, hata: { kod: e.kod, ayrinti: e.ayrinti } }); }); return { adres: g.adres }; };
  async function baglantiIsi(m: string, id: string, alt: string, i: IncomingMessage, y: ServerResponse): Promise<void> {
    if (!id && m === 'GET') { const [c, l] = await Promise.all([chatgpt.durum(), servisler.liste()]); return json(y, { chatgpt: c, servisler: l, /** sayfa klasörü açma adımlarını buna göre yazar */ sistem: a.sistem ?? process.platform, /** görünmeyen sayfayı açacak tarayıcı kurulu mu; kişi program açıkken kurabilir, her istekte bakılır */ tarayici: edgeOnce().length > 0 }); } if (m !== 'POST') { y.statusCode = 404; y.end(); return; }
    if (id === 'ekle') { const g = await oku(i); return json(y, { id: await servisler.ekle(g.ad, g.adres) }); }
    if (id === 'chatgpt') { if (alt === 'bagla') return json(y, girisiIzle(id, await chatgpt.girisBaslat())); if (alt === 'kes') { await sohbet.dur(); return json(y, { kapandi: await chatgpt.cik() }); } if (alt === 'surum') { await chatgpt.surumSec((await oku(i)).surum); return json(y, {}); } if (alt === 'bilgi') { await chatgpt.bilgiGoruldu(); return json(y, {}); } }
    else if (alt === 'bagla') return json(y, girisiIzle(id, await servisler.bagla(id))); else if (alt === 'kes') { await servisler.kes(id); return json(y, {}); } y.statusCode = 404; y.end();
  }
  async function yardimciIsi(m: string, is: string, i: IncomingMessage, y: ServerResponse, u: URL): Promise<void> {
    if (m === 'GET') { if (!is) return json(y, await sohbet.durum()); if (is === 'resim') { let r; try { r = gorulenResim(u.searchParams.get('yol'), a.kok); } catch { throw new ArsHata('ARS-201'); } y.setHeader('Cache-Control', 'no-store'); return dosyaVer(i, y, r.tam, /\.png$/i.test(r.ad) ? 'image/png' : /\.webp$/i.test(r.ad) ? 'image/webp' : 'image/jpeg'); } }
    if (m === 'PUT' && is === 'dosya') return json(y, { yol: await sohbet.dosyaEkle(u.searchParams.get('ad') ?? '', await govde(i, EK_BOYU)) }); if (m !== 'POST') { y.statusCode = 404; y.end(); return; }
    if (is === 'yaz') { const g = await oku(i); await sohbet.yaz(g.metin, g.ekler); } else if (is === 'yeniden') await sohbet.yeniden(); else if (is === 'dur') await sohbet.dur(); else if (is === 'sifirla') await sohbet.sifirla(); else if (is === 'onay') { const g = await oku(i); sohbet.onayla(g.no, g.evet); } else { y.statusCode = 404; y.end(); return; } return json(y, {});
  }
  /** Görünmeyen sayfanın istekleri. */
  async function ajanIsi(ajan: Ajan, is: string, i: IncomingMessage, y: ServerResponse, u: URL): Promise<void> {
    if (is === 'dosya' && i.method === 'GET') return dosyaVer(i, y, ajan.dosya(u.searchParams.get('yol') ?? ''), 'application/octet-stream'); if (is === 'resim' && i.method === 'PUT') { await ajan.resimYaz(u.searchParams.get('ad') ?? '', await govde(i, 40e6)); return json(y, {}); } if (i.method !== 'POST') { y.statusCode = 404; y.end(); return; }
    if (is === 'is') { const dur = new AbortController(); y.on('close', () => { if (!y.writableEnded) dur.abort(); }); return json(y, { is: await ajan.iste(dur.signal) }); }
    const g = await oku(i, is === 'sonuc' ? CIZIM_BOYU : 1e6); if (is === 'ilerleme') await ajan.ilerle(g); else if (is === 'degisti') canli.yolla({ tur: 'degisti', taslak: String(g.taslak), guncel: String(g.guncel) }); else if (is === 'sonuc') { const v = nesne(nesne(g.s).video); if (typeof v.id === 'string') canli.yolla({ tur: 'video', taslak: String(nesne(g.s).taslak) }); const set = ajan.setKlasoru; if (set && nesne(g.s).tamam === true) await karakterler.setten(String(nesne(g.s).taslak), set).then(() => canli.yolla({ tur: 'karakter' }), (h: Error) => console.error(`Karakter listeye alınamadı: ${h.message}`)); await ajan.sonuc(typeof v.id === 'string' ? { ...g, s: { ...nesne(g.s), video: { yol: video.cikti(v.id), ad: String(v.ad) } } } : g); } return json(y, {});
  }
  /** Döner: istek /api altındaysa true. */
  return async (i: IncomingMessage, y: ServerResponse): Promise<boolean> => {
    let u: URL; try { hostDenetle(i, a.port); u = new URL(i.url ?? '/', 'http://yerel'); if (!u.pathname.startsWith('/api/')) return false; istekDenetle(i); await yonlendir(i, y, u); } catch (h) {
      if (y.headersSent || y.destroyed) { y.destroy(); return true; }   // destroyed: sayfa isteği bıraktı ("Durdur", kapanan sekme). Cevabı bekleyen yok; hata sayılırsa sorun raporu doğar
      const e = h instanceof ArsHata ? h : diskDoldu(h) ? new ArsHata('ARS-106') : null; if (!e) console.error('Beklenmeyen hata:', (h as Error).message);
      y.statusCode = !e ? 500 : e.kod === 'ARS-104' ? 403 : e.kod === 'ARS-203' ? 413 : e.kod === 'ARS-201' ? 404 : e.kod === 'ARS-106' ? 507 : 400; if (y.statusCode === 413) y.setHeader('Connection', 'close'); json(y, e ? { kod: e.kod, ayrinti: e.ayrinti } : { kod: 'ARS-104', ayrinti: HATALAR['ARS-104'][1] });
    } return true;
  };
}
const dosyaTuru = (ad: string) => (ad.endsWith('.png') ? 'image/png' : ad.endsWith('.json') ? 'application/json; charset=utf-8' : 'audio/wav');
/** Dosyayı akıtır; ses ve video için istenen aralığı verir. */
export async function dosyaVer(i: IncomingMessage, y: ServerResponse, yol: string, tur: string): Promise<void> {
  const s = await stat(yol).catch(() => null); if (!s?.isFile()) { y.statusCode = 404; y.end(); return; } y.setHeader('Content-Type', tur); y.setHeader('Accept-Ranges', 'bytes'); if (!y.hasHeader('Cache-Control')) y.setHeader('Cache-Control', 'no-cache');
  const r = /^bytes=(\d+)-(\d*)$/.exec(i.headers.range ?? ''); let bas = 0, son = s.size - 1; if (r) { bas = Number(r[1]); son = r[2] ? Math.min(son, Number(r[2])) : son; if (bas > son) { y.statusCode = 416; y.setHeader('Content-Range', `bytes */${s.size}`); y.end(); return; } y.statusCode = 206; y.setHeader('Content-Range', `bytes ${bas}-${son}/${s.size}`); }
  y.setHeader('Content-Length', Math.max(0, son - bas + 1)); if (i.method === 'HEAD' || !s.size) { y.end(); return; } const a = createReadStream(yol, { start: bas, end: son }); a.on('error', () => y.destroy()); y.on('close', () => a.destroy()); a.pipe(y);
}
export const ayarOku = () => ({ port: Number(process.env.ARSEVAN_PORT) || 5280, veri: veriYolu() });
