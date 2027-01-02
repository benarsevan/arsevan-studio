/** "Kamera ve altyazı" seçimi ve "Cümle cümle düzenle" penceresi. Kurguyu program yapar; kullanıcı yalnız beğenmediği cümleye dokunur. Çekimli videoda satırlar çekimdir, kişi yalnız kamerayı ve vurgulu sözü değiştirir. */
import { ikinciAni, ikinciMi } from '../cekim/plan.ts';
import { bosCekim, type CekimAyari, type Kamera, type PlanliCekim } from '../cekim/tur.ts';
import { alan, dosyaSec, dugme, h, katli, kimlik, RESIM, secim, SES } from '../dom.ts';
import type { Durum } from '../durum.ts';
import { kurguKoy, kurguOku } from '../ice-al/kurguJson.ts';
import { gorselIstemi, kurguIstemi } from '../ice-al/sohbet.ts';
import { duzenAl, type FilmCumlesi } from '../kurgu/plan.ts';
import { BOY, type Duzen, EN, GECISLER, KADRAJLAR, type Kurgu, type Proje, type Sahne, SINIR, STILLER, YERLESIMLER } from '../ortak.ts';
import { Cizer } from '../sahne/ciz.ts';
import { type Film, filmCiz, filmHazirla, filmKur } from '../sahne/film.ts';
import { kendiYapiyor } from './ikiYol.ts';
import { type Baglam, cekimliVideo, duyuru } from './ortak.ts';
import { pencere } from './pencere.ts';
import { sohbetKutusu } from './yapayZeka.ts';
import { yaptirPenceresi } from './yaptir.ts';

/** Geri alınabilen kurgu değişiklikleri. Başka videoya geçince düşer. */
interface Eski { kurgu: Kurgu; cekimler: CekimAyari[]; sahneler: { s: Sahne; duzen: Duzen[]; anlati: string; ses: Sahne['ses'] }[] }
let yigin: Eski[] = [], sahibi: Proje | null = null, /** art arda yazılan harfler tek değişikliktir */ sonAlan = '';
function degis(d: Durum, is: (p: Proje) => void, alanAdi = '') { const p = d.proje; if (sahibi !== p) { sahibi = p; yigin = []; sonAlan = ''; } if (!alanAdi || alanAdi !== sonAlan) { yigin.push({ kurgu: { ...p.kurgu }, cekimler: structuredClone(p.cekimler), sahneler: p.sahneler.map((s) => ({ s, duzen: structuredClone(s.duzen), anlati: s.anlati, ses: s.ses })) }); if (yigin.length > 50) yigin.shift(); } sonAlan = alanAdi; d.degistir(is); }
const geriVar = (d: Durum) => sahibi === d.proje && yigin.length > 0;
function geriAl(d: Durum) { const e = yigin.pop(); if (!e || sahibi !== d.proje) return; sonAlan = ''; d.degistir((p) => { p.kurgu = e.kurgu; p.cekimler = e.cekimler; for (const { s, duzen, anlati, ses } of e.sahneler) if (p.sahneler.includes(s)) { s.duzen = duzen; if (s.anlati !== anlati) { s.anlati = anlati; if (s.ses && ses?.dosya === s.ses.dosya) s.ses = ses; } } }); }
/** Söylediği yazılmamış, sesi olan bölümler. */
export const yazisiz = (d: Durum) => d.proje.sahneler.filter((s, i) => d.sahneSesi(i) && !s.anlati.trim());
/** Yazı kaydın söylediğidir; kayıttan sonra yazıldığı için "yazını değiştirdin" uyarısı çıkmaz. */
export const yaziAlani = (d: Durum, s: Sahne, ad: string, oldu: () => void) => { const a = alan(ad, { deger: s.anlati, satir: 3, enCok: SINIR.anlati, ornek: 'Selam! Bugün ne oldu biliyor musun?', degisti: (v) => degis(d, () => { s.anlati = v; if (s.ses) s.ses = { ...s.ses, metin: v }; }, `yazi-${d.proje.sahneler.indexOf(s)}`) }); a.addEventListener('change', oldu); return a; };

/** Videonun biçimi: kamera, geçiş ve altyazının birlikte aldığı biçim. */
const HAVA = 'Kamera ve altyazı', HAVALAR = { ...STILLER, yok: 'Sade, altyazısız' };
/** 4. ekrandaki bölüm. Hava seçilince video baştan oynar; fark hemen görülür. */
export function kurguBolumu(b: Baglam, izle: () => void): HTMLElement[] {
  const { d } = b, { stil } = d.proje.kurgu, cekimli = cekimliVideo(d.proje), tazele = () => b.tazele();
  const hava = secim(HAVA, cekimli ? STILLER : HAVALAR, stil as keyof typeof STILLER, (v) => { degis(d, (p) => { p.kurgu.stil = v; }); tazele(); izle(); }); hava.classList.add('satir');
  return [hava, h('div', { sinif: 'sira kurguSira' }, (stil !== 'yok' || cekimli) && dugme(DUZENLE, () => kurguPenceresi(b), 'orta'), geriVar(d) && dugme('Geri al', () => { geriAl(d); void d.hazirla(); b.o.dur(); tazele(); }, 'sade'), !kendiYapiyor() && sahneCizdir(d.proje))];
}
export const DUZENLE = 'Cümle cümle düzenle';
/** Sahneleri çizdirmenin yolu: bu video yapay zekâda sürer. */
/** Videosunu burada yapan kişide bu düğme pencerenin altındadır; ekranda yalnız kendi yapacağı işler durur. */
const sahneCizdir = (p: Proje) => !p.cekimler.some((x) => x.resim) && dugme('Sahneleri yapay zekâma çizdir', () => sahnePenceresi(p.karakter.ad.trim()), 'sade ozelNot');
const sahnePenceresi = (ad: string) => yaptirPenceresi({ baslik: 'Sahneleri yapay zekâma çizdir', mesaj: () => `Bu klasördeki AGENTS.md dosyasını oku. ${ad ? `"${ad}" adlı son` : 'Son'} videoma dön, hikâyeme özel sahneler çiz ve videoyu yeniden yap.` });
const KARE_EN = 144, KARE_BOY = 256;
/** Büyük kareyi küçük kareye çizer. Yarı yarıya küçültülür: Firefox tek adımda çok küçültünce pikselleri atlar, çizgiler kırık görünür. */
const ARALAR = [2, 4].map((n) => { const t = document.createElement('canvas'); t.width = EN / n; t.height = BOY / n; return t; });
function kucult(c: CanvasRenderingContext2D, buyuk: HTMLCanvasElement): void { let r = buyuk; for (const t of ARALAR) { const a = t.getContext('2d')!; a.imageSmoothingQuality = 'high'; a.drawImage(r, 0, 0, t.width, t.height); r = t; } c.imageSmoothingQuality = 'high'; c.drawImage(r, 0, 0, KARE_EN, KARE_BOY); }
const KAMERA_ADI: Record<Kamera, string> = { yaklas: 'Yaklaşır', uzaklas: 'Uzaklaşır', yukari: 'Yukarı kayar', asagi: 'Aşağı kayar', sabit: 'Durur', atla: 'Birden yaklaşır' };
const soyun = (x: string) => x.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), ayniSoz = (a: string, b: string) => soyun(a).toLocaleLowerCase('tr') === soyun(b).toLocaleLowerCase('tr');
/** Penceredeki çekim satırları. Program uzun bir çekimi iki kadraja bölebilir; ayarı aynı olduğu için tek satırdır. Sözü olmayan çekimin satırı yoktur. */
export function cekimSatirlari(plan: readonly PlanliCekim[]): PlanliCekim[] {
  const l: PlanliCekim[] = []; for (const x of plan) { const o = l.at(-1); if (o && o.ayar === x.ayar) { o.son = x.son; o.sozler = [...o.sozler, ...x.sozler]; o.sozBit = x.sozBit; } else if (x.sozler.length) l.push({ ...x }); } return l;
}
/** İki çizimli çekimde satırın karesi birinci çizimi gösterir; ikincisi yanında ayrı durur. */
const YARIM_KARE = 21, ilkCizim = (x: PlanliCekim, ms: number): number => { let t = ms; while (t > x.bas && (ikinciMi(x, t - YARIM_KARE) || ikinciMi(x, t + YARIM_KARE))) t -= YARIM_KARE; return t > x.bas ? t : ms; };
/** Satırın ayarı. Çekimi program açtıysa listede yoktur; aynı söz ve aynı pozla sırasına eklenir, öbür çekimler yerinde kalır. */
export function cekimAyariAl(l: CekimAyari[], plan: readonly PlanliCekim[], i: number): CekimAyari {
  const x = plan[i]!; if (l.includes(x.ayar)) return x.ayar; let soz = ''; for (const k of x.sozler) { if (soz.length + k.soz.length > 190) break; soz += `${soz && ' '}${k.soz}`; }
  const y = { ...bosCekim(soz), poz: x.poz || 'kapali' }, sonraki = plan.slice(i + 1).map((s) => l.indexOf(s.ayar)).find((n) => n >= 0) ?? l.length; l.splice(sonraki, 0, y); return y;
}
export async function kurguPenceresi(b: Baglam): Promise<void> {
  await b.d.kurulus.catch(() => undefined);
  const { d } = b, bilgi = duyuru(), cizer = new Cizer(), buyuk = document.createElement('canvas'), ust = h('div', { sinif: 'sira' }), yazilar = h('div', { sinif: 'kat' }), liste = h('ol', { sinif: 'cumleler' }), alt = h('div', { sinif: 'sira' }), durgun = matchMedia('(prefers-reduced-motion: reduce)').matches; buyuk.width = EN; buyuk.height = BOY; const bc = buyuk.getContext('2d')!;
  /** Yazı kutusundan çıkaran basış bir düğmeye gidiyorsa düğme basış bitmeden yenilenmez, yoksa tık boşa gider. */
  let basili = false; const basisBitince = (is: () => void) => { if (basili) addEventListener('pointerup', () => setTimeout(is), { once: true }); else is(); };
  let film: Film | null = null, /** çizimleri açılmış film; kareler bundan çizilir */ cizilen: Film | null = null, acik = '', oynayan = 0, kareler: HTMLCanvasElement[] = [], /** iki çizimli çekimlerin ikinci karesi */ ikinciler: HTMLCanvasElement[] = [], sira = 0, kapandi = false; b.o.dur(); const birakildi = () => { basili = false; }; addEventListener('pointerup', birakildi); addEventListener('pointercancel', birakildi);
  const sahneler = () => d.film().map((x) => x.sahne), cumleler = (): FilmCumlesi[] => film?.kurgu?.cumleler ?? [], cekimler = (): PlanliCekim[] => cekimSatirlari(film?.cekim?.cekimler ?? []), cekimli = cekimliVideo(d.proje);
  /** Penceredeki satırlar. kes: görüntünün değiştiği an, goster: karede görünen an (geçiş bitmiş, altyazı ve poz gelmiştir). */
  const birimler = (): { kes: number; sonMs: number; goster: number }[] => { const an = (bas: number, son: number) => bas + Math.min(900, (son - bas) * 0.6); return cekimli ? cekimler().map((x) => ({ kes: x.bas, sonMs: x.sozBit, goster: ilkCizim(x, Math.min(x.son - 60, Math.max(an(x.sozler[0]?.bas ?? x.bas, x.sozBit), x.pozAni + 300))) })) : cumleler().map((c) => ({ kes: c.kes, sonMs: c.sonMs, goster: an(c.basMs, c.sonMs) })); };
  const cek = (i: number, ms: number, k = kareler[i]) => { const f = cizilen; if (!f || !d.oyuncu || !k) return; filmCiz(bc, cizer, f, Math.min(f.kareler - 1, Math.max(0, Math.round((ms * f.fps) / 1000))), d.proje, d.oyuncu); k.dataset.ms = String(Math.round(ms)); kucult(k.getContext('2d')!, buyuk); };
  const sonu = (i: number) => { const l = birimler(); return l[i + 1]?.kes ?? l[i]!.sonMs + 200; };
  /** Bütün kareler sırayla çizilir; pencere bu sırada donmaz. */
  const cizdir = () => { const no = ++sira; let i = 0; const adim = () => { if (kapandi || no !== sira) return; const c = birimler()[i]; if (!c) return; const x = cekimli && ikinciler[i]?.isConnected && cekimler()[i]; if (x) cek(i, ikinciAni(x) + 50, ikinciler[i]); cek(i++, c.goster); requestAnimationFrame(adim); }; requestAnimationFrame(adim); };
  /** Cümleyi kendi karesinde sessiz oynatır: geçiş ve kamera hareketi duran karede görünmez. */
  const oynat = (i: number, enCok = Infinity) => { cancelAnimationFrame(oynayan); const c = birimler()[i]; if (!c || durgun) return; const bas = Math.max(0, c.kes - 350), son = Math.min(sonu(i), bas + enCok), t0 = performance.now(); const adim = (t: number) => { const ms = bas + t - t0; if (kapandi) return; if (ms >= son) { cek(i, c.goster); return; } cek(i, Math.max(bas, ms)); oynayan = requestAnimationFrame(adim); }; oynayan = requestAnimationFrame(adim); };
  /** Kurguyu yeniden kurar. degisen: hemen oynatılacak satır. Çekimli videoda satırlar hemen gelir, kareler çizimler açılınca dolar. */
  let kurulan = 0; const kur = (degisen = -1) => {
    const no = ++kurulan, goster = (f: Film | null) => { cizilen = f; if (f?.sorunlar.length) yaz(); cizdir(); if (degisen >= 0) requestAnimationFrame(() => oynat(degisen, 1900)); }; film = d.oyuncu && d.film().length ? filmKur(d.film(), d.proje.fps, d.proje.kurgu, null, d.proje) : null; yaz(); if (!film?.cekim) { goster(film); return; }
    const yok = film.cekim.bulunamayan[0]; bilgi.yaz(yok ? `Kaydında "${yok.soz}" sözünü bulamadım. O sözün sahnesi videoda görünmez.` : cizilen ? null : 'Sahneler hazırlanıyor.'); filmHazirla(film, d.proje, (ad) => d.dosyaOku(ad)).then((f) => { if (kapandi || no !== kurulan) return; if (!yok) bilgi.yaz(null); goster(f); }, bilgi.hata);
  };
  const koy = (i: number, is: (x: Duzen) => void) => { const c = cumleler()[i]!, s = sahneler()[c.sahne]!; degis(d, () => is(duzenAl(s, c))); kur(i); };
  const gorselSec = (i: number, yazi: string, sinif: string, oldu?: () => void) => dosyaSec(yazi, RESIM, (f) => { const c = cumleler()[i]!, s = sahneler()[c.sahne]!, p = d.proje, is = d.gorselSakla(f[0]!); d.surec = is.catch(() => undefined); bilgi.yaz('Resim hazırlanıyor.'); is.then((ad) => { if (d.proje !== p) return; degis(d, () => { const x = duzenAl(s, c); x.resim = ad; x.tarif = x.sahne = x.ayar = ''; }); bilgi.yaz(null); oldu?.(); if (!kapandi) { acik = `${i}-gorsel`; kur(i); gorun(); } }, bilgi.hata); }, sinif);
  const cizdirPenceresi = (i: number, x: Duzen) => pencere('Resmi çizdir', (kapat) => { const yer = h('div', {}, sohbetKutusu(gorselIstemi(x.tarif, x.yer))); return [alan('Resimde ne olsun?', { deger: x.tarif, enCok: SINIR.metin, ornek: 'Masanın üstünde devrilmiş bir kahve', degisti: (v) => { d.degistir(() => { x.tarif = v; }); yer.querySelector('textarea')!.value = gorselIstemi(v, x.yer); } }), yer, h('div', { sinif: 'sira' }, gorselSec(i, 'Çıkan resmi seç', 'orta', kapat))]; });
  /** Açılan seçim pencerenin altında kalmasın. */
  const gorun = () => liste.querySelector('.cumle .secim')?.closest('li')?.querySelector('.cumle')?.scrollIntoView({ block: 'nearest' });
  const satir = (c: FilmCumlesi, i: number, k: HTMLCanvasElement) => {
    const x = c.duzen, ac = (ne: string) => { acik = acik === `${i}-${ne}` ? '' : `${i}-${ne}`; yaz(); gorun(); }, ekli = !!x?.resim || !!x?.sahne, bolum = (ne: string, yazi: string) => dugme(yazi, () => ac(ne), 'sade', { 'aria-expanded': acik === `${i}-${ne}` ? 'true' : 'false', 'aria-label': `${yazi}, ${i + 1}. cümle` }), acilan = acik.startsWith(`${i}-`) ? acik.slice(`${i}-`.length) : '';
    return h('li', {}, h('button', { type: 'button', sinif: 'kare', 'aria-label': `${i + 1}. cümleyi oynat`, onclick: () => oynat(i) }, k), h('div', { sinif: 'cumle' }, h('p', {}, c.metin || `${i + 1}. söz`), h('div', { sinif: 'sira' }, ekli ? bolum('gorsel', 'Resmi') : gorselSec(i, 'Resim koy', 'sade'), bolum('kamera', 'Yakınlık'), i > 0 && bolum('gecis', 'Geçiş')),
      x?.tarif && !ekli && h('div', { sinif: 'uyari bilgi' }, h('span', {}, `Önerilen resim: ${x.tarif}`), dugme('Bunu çizdir', () => cizdirPenceresi(i, x), 'sade')),
      acilan === 'gorsel' && ekli && h('div', { sinif: 'kat' }, x.sahne && h('p', { sinif: 'not' }, `Bu cümlenin çizilmiş sahnesi: ${x.sahne}`), secim('Resim nerede dursun?', YERLESIMLER, x.yer, (v) => koy(i, (y) => { y.yer = v; })), h('div', { sinif: 'sira' }, gorselSec(i, 'Başka resim seç', 'sade'), dugme('Resmi kaldır', () => { acik = ''; koy(i, (y) => { y.resim = y.sahne = y.ayar = ''; }); }, 'sade'))),
      acilan === 'kamera' && (ekli ? h('p', { sinif: 'not' }, 'Bu cümlede resim var. Yakınlığı seçmek için önce resmi kaldır.') : secim('Karakter ne kadar yakından görünsün?', { oto: 'Program seçsin', ...KADRAJLAR }, x?.kadraj || 'oto', (v) => koy(i, (y) => { y.kadraj = v === 'oto' ? '' : v; }))),
      acilan === 'gecis' && secim('Bu cümleye nasıl geçilsin?', { oto: 'Program seçsin', ...GECISLER }, x?.gecis || 'oto', (v) => koy(i, (y) => { y.gecis = v === 'oto' ? '' : v; }))));
  };
  /** Çekimin açılmayan veya uymayan resmi var mı? */
  const sorunlu = (...l: (string | undefined)[]) => !!cizilen?.sorunlar.some((y) => l.includes(y.ad));
  const cekimSatiri = (x: PlanliCekim, i: number, k: HTMLCanvasElement) => {
    const ac = (ne: string) => { acik = acik === `${i}-${ne}` ? '' : `${i}-${ne}`; yaz(); gorun(); }, bolum = (ne: string, yazi: string) => dugme(yazi, () => ac(ne), 'sade', { 'aria-expanded': acik === `${i}-${ne}` ? 'true' : 'false', 'aria-label': `${yazi}, ${i + 1}. sahne` }), koy = (is: (a: CekimAyari) => void) => { const plan = cekimler(); degis(d, (p) => is(cekimAyariAl(p.cekimler, plan, i))); kur(i); };
    const { kamera, vurgu, resim, arka, agizlar, ikinci } = x.ayar, iki = ikinci && ikinciAni(x) >= 0 && !sorunlu(resim, ikinci.resim) && (ikinciler[i] ??= h('canvas', { width: KARE_EN, height: KARE_BOY })), sozler = [...new Map(x.sozler.map((s) => [soyun(s.soz).toLocaleLowerCase('tr'), soyun(s.soz)] as const)).values()].filter(Boolean), secili = !vurgu ? 'oto' : sozler.findIndex((s) => ayniSoz(s, vurgu)) >= 0 ? `s${sozler.findIndex((s) => ayniSoz(s, vurgu))}` : 'yazilan', tablo: Record<string, string> = { oto: 'Program seçsin', ...(secili === 'yazilan' && { yazilan: vurgu }), ...Object.fromEntries(sozler.map((s, n) => [`s${n}`, s])) };
    return h('li', {}, h('button', { type: 'button', sinif: 'kare', 'aria-label': `${i + 1}. sahneyi oynat`, onclick: () => oynat(i) }, k), h('div', { sinif: 'cumle' }, h('p', {}, x.sozler.map((s) => s.soz).join(' ') || `${i + 1}. sahne`), h('div', { sinif: 'sira' }, bolum('kamera', 'Kamera hareketi'), sozler.length > 0 && bolum('vurgu', 'Renkli söz')),
      acik === `${i}-kamera` && secim('Kamera ne yapsın?', { oto: 'Program seçsin', ...KAMERA_ADI }, kamera || 'oto', (v) => koy((a) => { a.kamera = v === 'oto' ? '' : v; })), acik === `${i}-vurgu` && secim('Altyazıda hangi söz renkli olsun?', tablo, secili, (v) => koy((a) => { a.vurgu = v === 'oto' ? '' : tablo[v]!; })), iki && h('div', { sinif: 'ikinci' }, iki, h('p', { sinif: 'not' }, 'İkinci resmi')), sorunlu(resim || undefined, arka || undefined, ikinci?.resim, ...Object.values(agizlar)) && h('p', { sinif: 'not' }, 'Bu sahnenin bir resmi kullanılamadı.')));
  };
  function yaz() {
    const odak = document.activeElement, ad = odak?.getAttribute('aria-label') ?? odak?.textContent, deger = (odak as HTMLInputElement | null)?.value ?? '', icinde = !!odak && (liste.contains(odak) || ust.contains(odak) || alt.contains(odak)), l = birimler(), { stil, muzikAdi } = d.proje.kurgu; kareler = l.map((_, i) => kareler[i] ?? h('canvas', { width: KARE_EN, height: KARE_BOY }));
    ust.replaceChildren(secim(HAVA, STILLER, stil as keyof typeof STILLER, (v) => { degis(d, (p) => { p.kurgu.stil = v; }); kur(); }), ...(geriVar(d) ? [dugme('Geri al', () => { const once = JSON.stringify(d.proje.sahneler.map((s) => s.anlati)); geriAl(d); void d.hazirla().then(() => { if (!kapandi) { if (once !== JSON.stringify(d.proje.sahneler.map((s) => s.anlati))) yaziYaz(); kur(); } }); }, 'orta')] : []));
    liste.replaceChildren(...(cekimli ? cekimler().map((x, i) => cekimSatiri(x, i, kareler[i]!)) : cumleler().map((c, i) => satir(c, i, kareler[i]!)))); const cizdir = kendiYapiyor() && sahneCizdir(d.proje); alt.replaceChildren(...(cekimli || yazisiz(d).length ? [] : [dugme('Hepsini ChatGPT seçsin', soru, 'sade')]), ...(cizdir ? [cizdir] : []), muzikAdi ? dugme('Müziği kaldır', () => { degis(d, (p) => { p.kurgu.muzik = p.kurgu.muzikAdi = ''; }); yaz(); }, 'sade') : dosyaSec('Müzik koy', SES, (f) => { bilgi.yaz('Müzik hazırlanıyor.'); const p = d.proje, ad = f[0]!.name; const is = d.muzikAc(f[0]!); d.surec = is.catch(() => undefined); is.then((dosya) => { if (d.proje !== p) return; degis(d, () => { p.kurgu.muzik = dosya; p.kurgu.muzikAdi = ad; }); bilgi.yaz(`"${ad}" konuşurken kısık çalacak.`); if (!kapandi) yaz(); }, bilgi.hata); }, 'sade'));
    if (icinde && ad) [...ust.querySelectorAll<HTMLElement>('button,input'), ...liste.querySelectorAll<HTMLElement>('button,input'), ...alt.querySelectorAll<HTMLElement>('button,input')].find((x) => (x.getAttribute('aria-label') ?? x.textContent) === ad && ((x as HTMLInputElement).value ?? '') === deger)?.focus({ preventScroll: true });
  }
  const yazildi = () => basisBitince(() => { if (kapandi) return; kur(); if (yazilar.querySelector(':scope > .alan') && !yazisiz(d).length) yaziYaz(); });
  /** Yazısı olmayan bölüm açıkta sorulur, olanlar katlı durur. */
  const yaziYaz = () => { const l = d.proje.sahneler.map((s, i) => ({ s, i })).filter(({ i }) => d.sahneSesi(i)), ad = (i: number, soru: boolean) => { const no = l.length > 1 ? `${i + 1}. bölüm: ` : ''; return soru ? `${no}Ne dediğini yaz, altyazısı çıksın` : `${no}Altyazısı`; }, bos = l.filter(({ s }) => !s.anlati.trim()), dolu = l.filter(({ s }) => s.anlati.trim()); yazilar.replaceChildren(...bos.map(({ s, i }) => yaziAlani(d, s, ad(i, true), yazildi)), ...(dolu.length ? [katli('Altyazıyı düzelt', ...dolu.map(({ s, i }) => yaziAlani(d, s, ad(i, false), yazildi)))] : [])); };
  function soru() {
    const id = kimlik('cevap'), g = h('textarea', { id, rows: 5, spellcheck: 'false' }), b2 = duyuru(); pencere('Hepsini ChatGPT seçsin', (kapat) => [sohbetKutusu(kurguIstemi(cumleler())), h('div', { sinif: 'alan' }, h('label', { for: id }, 'Cevabı buraya yapıştır'), g), h('div', { sinif: 'sira' }, dugme('Videoma uygula', () => { try { const l = kurguOku(g.value, cumleler().length), sl = sahneler(), cl = cumleler(); degis(d, () => kurguKoy(sl, cl, l)); const n = l.filter((x) => x.duzen.tarif).length; kapat(); kur(); bilgi.yaz(n ? `Videona uyguladım. ${n} cümleye resim öneriyor. Birini istersen yanındaki "Bunu çizdir"e bas.` : 'Videona uyguladım.'); } catch (x) { b2.hata(x); } }, 'orta')), b2.yer]);
  }
  pencere(DUZENLE, () => { yaziYaz(); kur(); const govde = h('div', { sinif: 'kurguGovde', onpointerdown: () => { basili = true; } }, ust, bilgi.yer, yazilar, liste, d.proje.cekimler.some((x) => x.resim) && h('p', { sinif: 'not' }, 'Resimleri veya sahnelerin sırasını değiştirmek için yapay zekâna yaz.'), alt); return [govde]; }, () => { kapandi = true; cancelAnimationFrame(oynayan); removeEventListener('pointerup', birakildi); removeEventListener('pointercancel', birakildi); b.tazele(); });
}
