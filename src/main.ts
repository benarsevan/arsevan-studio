import '@fontsource-variable/shantell-sans/wght.css';
import './stil.css';
import { EKRANLAR } from './akis.ts';
import { api, type TaslakOzeti } from './api.ts';
import { canliKur } from './canli.ts';
import { odaCiz } from './cizim/index.ts';
import { dugme, h } from './dom.ts';
import { adresYaz, BAGLANTILAR, bosProje, Durum, KARAKTERIM, VIDEOLARIM } from './durum.ts';
import { anlatEkrani, kaydediliyor } from './ekranlar/anlat.ts';
import { kahramanEkrani, kahramanResmi, kisileriAl } from './ekranlar/kahraman.ts';
import { adimKutusuKur } from './ekranlar/adimKutusu.ts';
import { adimiBil, ikiYolMu, kendiYapiyor, yardimciActi, yardimciGeldi, yardimciKoydu, yardimciMi, yardimciylaMi, yoldanCik, yolSec } from './ekranlar/ikiYol.ts';
import { baglantilarKur } from './ekranlar/baglantilar.ts';
import { karakterimKur } from './ekranlar/karakterim.ts';
import { agizda, agizsiz, kendiAyarla, kendiKapat } from './ekranlar/kendi.ts';
import { kuklaMi } from './kahramanlar.ts';
import { type Baglam, geriSil, hataKutusu, type Panel } from './ekranlar/ortak.ts';
import { sohbetKur } from './ekranlar/sohbet.ts';
import { sonVideoAl, uretiliyor, videoGeldi, uretimiBirak, uretimSozu, videoEkrani } from './ekranlar/video.ts';
import { guncelleKur } from './ekranlar/guncelle.ts';
import { type Sayfa, type SekmeAdi, ustKur } from './ekranlar/ust.ts';
import { videolarimKur } from './ekranlar/videolarim.ts';
import { ajanGeldi } from './ekranlar/yaptir.ts';
import { yerEkrani } from './ekranlar/yer.ts';
import type { Proje } from './ortak.ts';
import { Oynatici } from './sahne/oynatici.ts';
import { yardimci } from './yardimci.ts';

const KUR: ((b: Baglam) => Panel)[] = [kahramanEkrani, yerEkrani, anlatEkrani, videoEkrani];
const d = new Durum(), o = new Oynatici(d), oda = h('canvas', { sinif: 'oda', 'aria-hidden': 'true' }), ustu = h('div', { sinif: 'ustu' }), dur = dugme('Durdur', () => o.dur(), 'orta dur', { hidden: true }), hazirlik = h('p', { sinif: 'hazirlik', role: 'status', hidden: true }, 'Karakter hazırlanıyor…'), telefon = h('div', { sinif: 'telefon' }, o.tuval, hazirlik, ustu, dur), kayit = h('div', { sinif: 'kayitHali', role: 'status' }), kagit = h('main', { sinif: 'kagit', 'aria-labelledby': 'baslik' }), devam = h('div', { sinif: 'devam' });
let cikislar: (() => void)[] = [], kayitta = 0, /** ekranın en son değiştiği an */ degisti = -1e9, geri: (() => void) | null = null, /** tarayıcı geçmişinde bu sayfanın üstünde bir basamak var mı */ basamak = false, /** kişinin daha hiç videosu yok */ ilk = false;
const b: Baglam = {
  d, o, sahne: 0, ekran: 0, devam, ilkGelis: () => ilk && !d.proje.id, karakterim: () => { location.hash = KARAKTERIM; }, sohbet: () => sohbet.ac(), cikista: (is) => cikislar.push(is), tazele: () => ciz(false), lamba: (acik) => { kayitta = acik ? 1 : 0; yerles(); }, telefon: (x) => ustu.replaceChildren(...(x ? [x] : [])), yeni: () => { ilk = false; yardimciActi(false); canli.ayrildi(d.proje.id); void ac(bosProje()).catch(goster); }, ayniKarakterle: () => void ayniKarakterle().catch(goster), ac: async (p, ekran) => { ilk = false; yardimciActi(false); canli.ayrildi(d.proje.id); await ac(p, ekran); }, kayit: (p) => bas(p, false),
  git: (n) => { if (n === b.ekran) { ciz(true); return; } o.dur(); kendiKapat(); geriSil(); d.not = ''; karakterHaberi(); b.ekran = n; if (d.proje.id || d.hal === 'bekliyor') d.degistir((p) => { p.adim = n; }); else d.proje.adim = n; ciz(true); },
};

/** Odayı çizer, büyük ekranın ve kâğıdın yerini odadan alır. */
function yerles() { const pay = ust.yer.offsetHeight, en = innerWidth, boy = innerHeight - pay, z = Math.min(2, devicePixelRatio || 1); oda.width = en * z; oda.height = boy * z; const c = oda.getContext('2d')!; c.scale(z, z); const y = odaCiz(c, en, boy, { kayit: kayitta, timeMs: 0 }); for (const [e, k] of [[telefon, y.ekran], [kagit, y.kagit], [sohbet.yer, y.kagit]] as const) Object.assign(e.style, { left: `${k.x}px`, top: `${k.y + pay}px`, width: `${k.en}px`, height: `${k.boy}px` }); golgele(); }
/** Altta görünmeyen içerik varsa alt kenar solar; kullanıcı devamı olduğunu görür. */
function golgele() { const i = kagit.querySelector('.icerik'); i?.classList.toggle('devami', i.scrollHeight - i.clientHeight - i.scrollTop > 6); }
/** Ekranı kâğıda yazar. yeni: ekran değişti, başlık okunur ve klavye oradan devam eder. */
function ciz(yeni: boolean) { if (b.ekran) yoldanCik(); for (const c of cikislar.splice(0)) c(); b.telefon(null); bas(KUR[b.ekran]!(b), yeni); }
function bas(p: Panel, yeni: boolean) {
  const n = b.ekran, etkin = document.activeElement as HTMLInputElement | null, odak = etkin?.closest('.kagit') ? { ad: etkin.textContent, deger: etkin.value, /** yazı imlecinin yeri */ imlec: etkin.matches('textarea, input') && etkin.selectionStart !== null ? ([etkin.selectionStart, etkin.selectionEnd] as const) : null } : null, eskiBaslik = kagit.querySelector('h1')?.textContent, baslikYazisi = p.baslik ?? EKRANLAR[n]!.baslik, baslik = h('h1', { id: 'baslik', tabindex: -1 }, baslikYazisi), kaydirma = kagit.querySelector('.icerik')?.scrollTop ?? 0, acik = [...kagit.querySelectorAll('details[open] > summary')].map((x) => x.textContent), farkli = yeni || eskiBaslik !== baslikYazisi;
  geri = p.geri === null ? null : p.geri ?? (n > 0 ? () => b.git(n - 1) : null); if (geri && !basamak && !sayfa()) { history.pushState({ basamak: true }, '', location.href); basamak = true; }
  kagit.replaceChildren(h('header', {}, baslik, p.sag ?? h('p', { sinif: 'adim sayac' }, h('strong', {}, `${n + 1}/${EKRANLAR.length}`), ` ${EKRANLAR[n]!.kisa}`)), haberYeri, isYeri, h('div', { sinif: `icerik${p.ikili ? ' ikili' : ''}`, onscroll: golgele }, ...([d.not && h('p', { sinif: 'uyari', role: 'status' }, d.not), ...p.govde].filter((x) => !!x) as Node[])), kayit, h('footer', {}, geri && dugme('Geri', geri, 'sade'), h('span', { sinif: 'bosluk' }), ...(p.yan ?? []).filter((x) => !!x), p.ana)); isiYaz(); golgele(); adim.tazele();
  if (farkli) { if (eskiBaslik) degisti = performance.now(); if (!sohbet.acik()) baslik.focus({ preventScroll: true }); return; }
  for (const s of kagit.querySelectorAll('details > summary')) if (acik.includes(s.textContent)) { const k = s.parentElement!; k.dataset.eski = '1'; k.setAttribute('open', ''); } kagit.querySelector('.icerik')!.scrollTop = kaydirma; golgele();
  if (odak) { const y = [...kagit.querySelectorAll<HTMLInputElement>('button,input,textarea,a,summary')].find((x) => x.textContent === odak.ad && (x.value ?? '') === (odak.deger ?? '')); (y ?? baslik).focus({ preventScroll: true }); if (y && odak.imlec) y.setSelectionRange(...odak.imlec); }
}
/** Video hazırlanırken başka ekranda da işin sürdüğü görünür. */
const isDugmesi = dugme('', () => b.git(3), 'sade'), isYeri = h('div', { sinif: 'isYeri' }), /** canlı sayfanın haberi */ haberYeri = h('div', { sinif: 'haberYeri', role: 'status' });
function isiYaz() { const y = b.ekran === 3 ? null : uretimSozu(); if (!y) { isYeri.replaceChildren(); return; } isDugmesi.textContent = y; if (!isYeri.firstChild) isYeri.append(isDugmesi); }

/** Kişi eski bir videosunu açar; yapay zekâ da o videoya geçer. */
async function kisiAcar(id: string, ekran?: number): Promise<void> { yardimciActi(false); canli.ayrildi(d.proje.id); const p = await api.ac(id); await api.gec(id); await ac(p, ekran); }
const oku = (t: TaslakOzeti) => (x: string) => api.dosya(t.id, x), tarih = (t: TaslakOzeti) => new Date(t.guncel).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const taslakDugmesi = (t: TaslakOzeti, ust: string) => h('button', { type: 'button', sinif: 'taslak', onclick: () => void kisiAcar(t.id).catch(goster) }, kahramanResmi(t.cizim, oku(t)), h('span', {}, h('strong', {}, ust), h('small', {}, `${t.bitti ? 'Video hazır' : 'Bitmedi'}, ${tarih(t)}`)));
/** Yeni açılan sayfada en son iş yarım kaldıysa ilk ekranda dönüş yolu çıkar. Bütün videolar "Videolarım"dadır. */
async function devamCiz() { const son = (await api.taslaklar()).find((t) => t.id !== d.proje.id && t.dolu); if (!devam.querySelector('.hata')) devam.replaceChildren(...(son && !son.bitti && !d.proje.id ? [taslakDugmesi(son, `Kaldığın yerden devam et: ${son.ad}`)] : [])); golgele(); }
const goster = (x: unknown) => { devam.replaceChildren(hataKutusu(x)); };
/** Kişinin karakteri "Karakterim"deki yoldan, hazır kahraman boş taslakla gelir. */
async function ayniKarakterle() {
  const p = d.proje, bos = bosProje(); await d.hemenKaydet(); if (p.cizim.tur === 'hazir') { await b.ac({ ...bos, karakter: structuredClone(p.karakter), cizim: p.cizim }, 1); return; }
  const k = (await api.karakterler()).find((x) => x.taslaklar.includes(p.id)); if (!k) { await b.ac(bos, 0); d.not = 'Önceki karakterin çizimi bulunamadı. Aşağıdan birini seç.'; ciz(false); return; } await b.ac(await api.karakterVideo(k.id), 1);
}
/** Karakter ilk kez hazır olunca kişi yerini öğrenir. İlk bakışta yalnız var olanlar tanınır. */
let tanidik: Set<string> | null = null, bakilanCizim = '';
async function yeniKarakter(): Promise<void> {
  const l = (await api.karakterler().catch(() => null))?.filter(({ cizim: c, kukla }) => c.tur !== 'hazir' && (kukla || c.tur !== 'tek' || !!c.agiz)); if (!l) return; const yeni = tanidik && l.find((k) => !tanidik!.has(k.id)); tanidik = new Set(l.map((k) => k.id)); karakterAdi = l.find((k) => k.ad)?.ad ?? '';
  /* yapay zekânın ekranı bunu kendisi söyler */ if (yeni && !karakterim.acik() && !(b.ekran === 0 && yardimciMi(b))) haberYeri.replaceChildren(h('span', { sinif: 'karakterHaberi' }, `${yeni.ad || 'Karakterin'} hazır, Karakterim’de duruyor. `, dugme('Göster', () => { haberYeri.replaceChildren(); b.karakterim(); }, 'sade')));
}
/** Haber bir sonraki ekranda da durur, onun ardından kalkar. */
function karakterHaberi(): void { const x = haberYeri.querySelector<HTMLElement>('.karakterHaberi'); if (x?.dataset.eski) x.remove(); else if (x) x.dataset.eski = '1'; }
let acilan = 0;
/** Başka taslağa geçer. Süren kayıt önce kendi taslağına yazılır. ekran: verilmezse kaldığı yer.
 * Hiçbir ekran karakterin yüklenmesini beklemez; ses ve video ekranı yalnız taslağın seslerini bekler. */
async function ac(p: Proje, ekran = p.adim) {
  const no = ++acilan, sesli = ekran >= 2, boya = () => { adresYaz(p.id); b.sahne = 0; b.ekran = ekran; kendiKapat(); ciz(true); void devamCiz().catch(() => undefined); void adimAl(); };
  o.dur(); for (const c of cikislar.splice(0)) c(); devam.replaceChildren(); if (sesli && !kagit.hasChildNodes()) kagit.replaceChildren(h('p', { sinif: 'aciliyor', role: 'status' }, 'Videon açılıyor…'));
  if (sesli) await sonVideoAl(p.id); await d.yukle(p, boya, sesli); await sonVideoAl(d.proje.id); if (no === acilan && (b.ekran < 2 || (b.ekran === 3 && d.cizimHatasi))) ciz(false);   // kayıt veya video ekranındaki iş bozulmaz
}
/** Sıradaki adımı sunucudan alır. Süren istek varken gelen haber bir istek daha açar; geç kalan cevap yenisini ezmez. */
let adimIstegi: Promise<void> | null = null, adimEski = false;
function adimAl(): Promise<void> { if (adimIstegi) { adimEski = true; return adimIstegi; } return (adimIstegi = (async () => { do { adimEski = false; const { id, cizim } = d.proje, a = await api.adim(id, kuklaMi(cizim)).catch(() => null); if (id === d.proje.id) { adim.yaz(a); if (adimiBil(b, a) && !sayfa()) ciz(false); } else adimEski = true; } while (adimEski); })().finally(() => { adimIstegi = null; })); }

/* Komutların yazdığı yeni hâl zaten alınacak; kişiye sekme hatası gösterilmez */
d.addEventListener('kayit', () => { if (d.hal === 'kaydedildi') { void adimAl(); const { cizim: c } = d.proje, iz = c.tur === 'hazir' ? '' : JSON.stringify(c); if (iz && iz !== bakilanCizim) { bakilanCizim = iz; void yeniKarakter(); } } if (d.eskidi && canli.bekliyor(d.proje.id)) return; /* uyarı kâğıttadır; açık pencere onu örtmesin */ if (d.eskidi) for (const x of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) x.close(); kayit.replaceChildren(...(d.hal === 'hata' ? [hataKutusu(d.hata), d.eskidi ? h('div', { sinif: 'sira' }, d.saklanmadi && dugme('Ayrı video olarak sakla', () => void d.kopyaSakla(), 'orta'), dugme('Sayfayı yenile', () => location.reload(), d.saklanmadi ? 'sade' : 'orta')) : dugme('Yaptıklarımı sakla', () => void d.hemenKaydet(), 'orta')] : [])); golgele(); });
/* yapay zekânın çizdiği gelirken altta hazır karakter görünmesin */
d.addEventListener('karakter', () => { hazirlik.hidden = !d.hazirlaniyor; hazirlik.classList.toggle('yerTutucu', yardimciMi(b)); });
d.addEventListener('degisti', () => { if (d.proje.id) devam.querySelector('.taslak')?.remove(); });
addEventListener('ajan', (e) => { if (yardimciGeldi(b) && b.ekran === 0) { haberYeri.replaceChildren(); ciz(false); } else if ((e as CustomEvent<boolean>).detail && !yardimci.calisiyor && !(b.ekran === 0 && yardimciMi(b))) haberYeri.replaceChildren(h('span', {}, 'Yapay zekân bağlandı. Oradan devam et, yaptıkları burada görünür.')); adim.tazele(); });
o.addEventListener('hal', () => { dur.hidden = !o.oynuyor; }); addEventListener('uretim', () => { isiYaz(); adim.tazele(); if (!uretiliyor()) { void adimAl(); videolarim.tazele(); } });
addEventListener('resize', yerles); addEventListener('pagehide', () => { uretimiBirak(); for (const c of cikislar.splice(0)) c(); d.kapanirken(); }); addEventListener('beforeunload', (e) => { if (uretiliyor() || kaydediliyor() || d.riskli) e.preventDefault(); });
// Çift tıklamanın ikinci tıkı yeni açılan ekrandaki düğmeye değmesin
addEventListener('click', (e) => { if (e.detail > 1 && performance.now() - degisti < 700) { e.preventDefault(); e.stopPropagation(); } }, true);
// Açılan katlı bölümün içi görünür alana gelsin. Ekran tazelenince açık kalan bölüm yeniden kaydırılmaz
addEventListener('toggle', (e) => { const k = e.target as HTMLElement; if (k.tagName !== 'DETAILS') return; golgele(); if (!(k as HTMLDetailsElement).open) return; if (k.dataset.eski) { delete k.dataset.eski; return; } const kap = k.closest('.icerik, dialog'); if (kap) k.scrollIntoView({ block: k.offsetHeight > kap.clientHeight ? 'start' : 'nearest' }); }, true);
// Tarayıcının geri düğmesi programdaki "Geri" ile aynı işi yapar
addEventListener('popstate', () => { if (!basamak || history.state?.basamak) return; if (!history.state?.taban) return; basamak = false; history.replaceState(history.state, '', d.proje.id ? `#${d.proje.id}` : location.pathname); if (geri) geri(); else ciz(false); });
addEventListener('hashchange', () => { const id = location.hash.slice(1), y = SAYFALAR[id]; if (y) { sayfaAc(y); return; } if (sayfa()) { sayfaKapat(); ciz(false); } if (id && id !== d.proje.id) { basamak = false; history.replaceState({ taban: true }, '', location.href); canli.ayrildi(d.proje.id); api.ac(id).then((p) => ac(p)).catch(goster); } });
addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => e.preventDefault());   // kutunun dışına bırakılan dosya sayfayı kapatmasın

/** Adres satırındaki "#karakterim" ve "#videolarim" o sekmeyi açar; tarayıcının geri düğmesi videoya döndürür. */
const sayfa = (): Sayfa | undefined => Object.values(SAYFALAR).find((x) => x.acik()), sayfaKapat = () => { sayfa()?.kapat(); ust.yaz('videom'); }, sayfaAc = (y: Sayfa) => { if (y.acik()) return; o.dur(); sayfa()?.kapat(); y.ac(); ust.yaz(Object.entries(SAYFALAR).find(([, x]) => x === y)![0] as SekmeAdi); adim.tazele(); };
const videoyaDon = () => { if (!sayfa()) return; if (location.hash.slice(1) in SAYFALAR) history.replaceState({ taban: true }, '', d.proje.id ? `#${d.proje.id}` : location.pathname); basamak = false; sayfaKapat(); ciz(true); };
const karakterim = karakterimKur({ proje: () => d.proje, videoda: (k) => d.degistir((p) => { p.karakter.ad = k.ad; p.karakter.ayar = k.ayar; }), ac: async (p) => { yardimciActi(false); canli.ayrildi(d.proje.id); await ac(p, 1); videoyaDon(); }, ekle: () => { yolSec(true); videoyaDon(); b.git(0); kendiAyarla(b); b.tazele(); } });
const videolarim = videolarimKur({ ac: async (id, ekran) => { await kisiAcar(id, ekran); videoyaDon(); }, yeni: () => { b.yeni(); videoyaDon(); } }), baglantilar = baglantilarKur({ sohbet: () => { videoyaDon(); sohbet.ac(); } }), SAYFALAR: Record<string, Sayfa> = { [KARAKTERIM]: karakterim, [VIDEOLARIM]: videolarim, [BAGLANTILAR]: baglantilar };
/** Sayfa şimdi yenilenirse kişinin işi bölünür. */
const mesgul = () => uretiliyor() || kaydediliyor() || o.oynuyor || !!document.querySelector('dialog[open]') || [...document.querySelectorAll('video')].some((v) => !v.paused && !v.ended);
/* Yazı kutusundaki söz henüz saklanmamış olabilir, yazarken de kurulmaz */
const surum = guncelleKur({ mesgul: () => mesgul() || yardimci.calisiyor || !!document.activeElement?.matches('textarea, input:not([type=radio],[type=checkbox],[type=range])'), sakla: async () => { await d.hemenKaydet(); return !d.riskli; }, hata: (x) => { if (x) haberYeri.replaceChildren(hataKutusu(x)); else haberYeri.querySelector('.hata')?.remove(); } });
let karakterAdi = ''; const sohbet = sohbetKur({ karakter: () => karakterAdi, degisti: () => { kagit.inert = sohbet.acik(); if (!sohbet.acik()) kagit.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); adim.tazele(); } }); yardimci.addEventListener('degisti', () => adim.tazele());
const adim = adimKutusuKur({ ekran: () => (sayfa() ? null : b.ekran), git: (n) => { videoyaDon(); b.git(n); if (n === 0 && agizsiz(d.proje.cizim)) { kendiAyarla(b); b.tazele(); } }, uretiliyor, agizda: () => !sayfa() && b.ekran === 0 && agizda(), secimde: () => ikiYolMu(b) || (!sayfa() && b.ekran === 0 && yardimciMi(b)), bagli: yardimciylaMi, kendi: () => kendiYapiyor() && !yardimci.chatgpt.bagli, iceride: () => yardimci.chatgpt.bagli, sohbette: () => !sayfa() && sohbet.acik(), sohbet: (soz) => { videoyaDon(); sohbet.ac(soz); }, kalan: () => { const l = d.proje.sahneler, n = l.filter((x) => !x.ses).length; return n < l.length ? n : 0; } }), ust = ustKur(adim.yer, surum.yer, (s) => { if (s === 'videom') videoyaDon(); else location.hash = s; }, () => yerles());
const canli = canliKur({
  d, ekran: () => b.ekran, mesgul, ac: (p, ekran) => { yardimciActi(true); return ac(p, ekran).catch(goster); }, video: async (id) => { await videoGeldi(id); videolarim.tazele(); }, one: videoyaDon, karakter: () => { karakterim.tazele(); if (b.ekran === 0) kisileriAl(b); void yeniKarakter(); }, ajan: ajanGeldi, sohbet: (v) => yardimci.geldi(v), baglanti: (v) => void yardimci.baglandi(v), /* kayıt ve video ekranında iş kişidedir; sohbet onun önünden çekilir */ cagirdi: (n) => { if (n >= 2) sohbet.kapat(); }, yardimci: yardimciKoydu, adim: () => void adimAl(), yaz: (...x) => haberYeri.replaceChildren(...x),
  ciz: (n) => { if (n === b.ekran) { ciz(false); return; } o.dur(); kendiKapat(); geriSil(); b.ekran = n; ciz(true); },
});

o.tuval.setAttribute('role', 'img'); o.tuval.setAttribute('aria-label', 'Karakterinin canlı sahnesi'); document.getElementById('kok')!.replaceChildren(ust.yer, oda, telefon, kagit, sohbet.yer, karakterim.yer, videolarim.yer, baglantilar.yer); ust.yaz('videom'); basamak = !!history.state?.basamak; if (!basamak) history.replaceState({ taban: true }, '', location.href); yerles(); void document.fonts.ready.then(yerles);
void (async () => { const hash = location.hash.slice(1), y = SAYFALAR[hash], id = y ? '' : hash; const l = await api.taslaklar().catch(() => null); ilk = !!l && !l.some((t) => t.dolu); const an = api.durum().then((x) => x.ajanAn, () => 0); void yeniKarakter(); yardimci.al().catch(() => undefined); void surum.bak().catch(() => undefined); if (y) sayfaAc(y); try { await ac(id ? await api.ac(id) : bosProje()); } catch (x) { await ac(bosProje()); goster(x); } ajanGeldi(await an); })();
