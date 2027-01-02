/** "Karakterim": kişinin karakterleri, adları, oyunculukları. Karakter düğmelerle ve klavyeyle oynar. */
import { api, type KarakterOzeti } from '../api.ts';
import { sade } from '../adim.ts';
import { alan, dugme, h } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { pngAc, resimHazirla } from '../ice-al/png.ts';
import { hazirKukla } from '../kahramanlar.ts';
import { kuklaKur } from '../kukla/isciyle.ts';
import { golgeCiz, kuklaCiz } from '../kukla/ciz.ts';
import { DOGAL, type Duygu, type Kukla, type KuklaAyari } from '../kukla/tur.ts';
import { type Cizim, type Proje, SINIR } from '../ortak.ts';
import { kahramanResmi, parcaliResim } from './kahraman.ts';
import { KarakterOyunu, type OyunEylemi } from './karakterOyunu.ts';
import { duyuru } from './ortak.ts';
import type { Sayfa } from './ust.ts';
import { type TekEylemi, type TekKarakter, tekKarakter } from './tekOyunu.ts';
import { yaptirPenceresi } from './yaptir.ts';

const DUYGULAR = [['gulumse', 'Gülümse'], ['kahkaha', 'Kahkaha'], ['saskin', 'Şaşır'], ['kizgin', 'Sinirlen'], ['uzgun', 'Üzül']] as const satisfies [Duygu, string][];
const EYLEMLER = [['elSalla', 'El salla'], ['anlat', 'Konuş'], ['goster', 'Göster'], ['omuzSilk', 'Omuz silk'], ['dusun', 'Düşün'], ['zipla', 'Zıpla'], ['kolBagla', 'Kollarını bağla']] as const satisfies [OyunEylemi, string][];
/** Tek resimde çalışan hareketler. Ağzı gösterilmemiş resimde ağız isteyenler hiç görünmez. */
const TEK_EYLEMLERI = [['gulumse', 'Gülümse', true], ['anlat', 'Konuş', true], ['saskin', 'Şaşır', false], ['zipla', 'Zıpla', false]] as const satisfies [TekEylemi, string, boolean][];
const AYARLAR = [['hiz', 'Yürüme hızı'], ['canlilik', 'Canlılık'], ['elHareketi', 'El hareketi'], ['basHareketi', 'Baş hareketi']] as const satisfies [keyof KuklaAyari, string][];

/** Sahnede oynayan karakter: parçalı kukla veya tek resim. */
interface Canli { boy: number; en: number; yuru: (yon: 1 | -1, ms: number) => void; birak: (ms: number) => void; ayarla?: (a: KuklaAyari, ms: number) => void; /** o anki hâli: yürüdüğü yer ve çizimi */ kare: (ms: number) => { x: number; ciz: (c: CanvasRenderingContext2D, yer: { x: number; y: number; olcek: number }) => void } }
const kuklaCanli = (k: Kukla, o: KarakterOyunu): Canli => ({ boy: k.boy, en: k.boy, yuru: (y, ms) => o.yuru(y, ms), birak: (ms) => void o.birak(ms), ayarla: (a, ms) => o.ayarla(a, ms), kare: (ms) => { const p = o.poz(ms); return { x: p.x, ciz: (c, yer) => { golgeCiz(c, k, p, yer); kuklaCiz(c, k, p, yer); } }; } });
const tekCanli = (t: TekKarakter): Canli => ({ boy: t.boy, en: t.en, yuru: (y, ms) => t.oyun.yuru(y, ms), birak: (ms) => void t.oyun.birak(ms), kare: (ms) => { const p = t.oyun.poz(ms); return { x: p.x, ciz: (c, yer) => t.ciz(c, p, yer) }; } });
/** Kolları ayrı çizilmemiş karakterin tek resmi. Setin kapalı ağızlı pozu, parçalı çizimin üst üste konmuş hâli de tek resimdir. */
async function tekResmi(c: Exclude<Cizim, { tur: 'hazir' | 'kukla' }>, oku: (ad: string) => Promise<Blob>): Promise<TekKarakter> {
  if (c.tur === 'tek') return tekKarakter((await pngAc(await oku(c.dosya))).resim, c); const duz = (resim: CanvasImageSource, en: number, boy: number) => tekKarakter(resim, { tur: 'tek', dosya: '', ad: '', en, boy, agiz: null, oteki: '', silik: true });
  if (c.tur === 'katman') { const t = await parcaliResim(c, oku); return duz(t, t.width, t.height); } const r = await resimHazirla(await oku((c.resimler.find((x) => x.tur === 'kapali') ?? c.resimler[0]!).dosya), 1600, true); return duz(await createImageBitmap(r.blob), r.en, r.boy);
}

export interface KarakterimBaglami { proje: () => Proje; /** açık videoda bu karakter oynuyorsa adı ve kaydırıcıları orada da değişir */ videoda: (k: KarakterOzeti) => void; /** açılan videoya geçer */ ac: (p: Proje) => Promise<void>; /** kişi kendi resmini ekleyecek */ ekle: () => void }

export function karakterimKur(b: KarakterimBaglami): Sayfa {
  const liste = h('ul', { sinif: 'kListe', 'aria-label': 'Karakterlerin' }), sahne = h('div', { sinif: 'kSahne' }), oyun = h('div', { sinif: 'kOyun' }), yan = h('div', { sinif: 'kYan' }), bilgi = duyuru(), yer = h('main', { sinif: 'sayfa karakterim', 'aria-labelledby': 'kBaslik', hidden: true }, h('header', {}, h('h1', { id: 'kBaslik', tabindex: -1 }, 'Karakterim')), liste, sahne, oyun, yan);
  let l: KarakterOzeti[] = [], secili = '', canli: Canli | null = null, oyunlar: (readonly [string, () => void])[] = [], nesil = 0, kare = 0, yazilacak: number | undefined, kirli: KarakterOzeti | null = null; const tuval = h('canvas', { role: 'img' }), basili = new Set<1 | -1>(), kuklalar = new Map<string, Promise<Kukla | null>>(), tekler = new Map<string, Promise<TekKarakter>>();
  const simdi = () => performance.now(), oku = (id: string) => (ad: string) => api.karakterDosya(id, ad), bul = () => l.find((k) => k.id === secili) ?? null;

  /** Ad ve kaydırıcılar kısa süre sonra kendiliğinden saklanır. */
  const sakla = async () => { clearTimeout(yazilacak); const k = kirli; kirli = null; if (k) await api.karakterYaz(k.id, { ad: k.ad, ayar: k.ayar }).catch((x: unknown) => { kirli ??= k; bilgi.hata(x); }); };
  const degisti = (k: KarakterOzeti) => { if (kirli && kirli !== k) void sakla(); kirli = k; clearTimeout(yazilacak); yazilacak = window.setTimeout(() => void sakla(), 400); if (k.taslaklar.includes(b.proje().id)) b.videoda(k); };

  // Kamera karakteri izler; yürüdüğü yerdeki çizgilerden belli olur
  function ciz() {
    kare = requestAnimationFrame(ciz); if (!canli || !tuval.isConnected) return; const z = Math.min(2, devicePixelRatio || 1), en = tuval.clientWidth, boy = tuval.clientHeight; if (!en) return; if (tuval.width !== Math.round(en * z) || tuval.height !== Math.round(boy * z)) { tuval.width = Math.round(en * z); tuval.height = Math.round(boy * z); }
    const c = tuval.getContext('2d')!, p = canli.kare(simdi()), olcek = Math.min((boy * 0.8) / canli.boy, (en * 0.9) / canli.en), yerY = boy * 0.92, x = en / 2 - p.x * olcek; c.setTransform(z, 0, 0, z, 0, 0); c.clearRect(0, 0, en, boy);
    c.strokeStyle = '#1e1f26'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, yerY); c.lineTo(en, yerY); c.stroke(); c.strokeStyle = 'rgba(30,31,38,.45)'; c.lineWidth = 2; const ara = 130, kay = (((x % ara) + ara) % ara) - ara; c.beginPath(); for (let i = kay; i < en; i += ara) { c.moveTo(i, yerY + 9); c.lineTo(i + 26, yerY + 9); c.moveTo(i + 70, yerY + 16); c.lineTo(i + 84, yerY + 16); } c.stroke();
    p.ciz(c, { x, y: yerY, olcek });
  }
  const yuru = (yon: 1 | -1) => { basili.add(yon); canli?.yuru(yon, simdi()); }, birak = (yon: 1 | -1) => { if (!basili.delete(yon) || !canli) return; const kalan = [...basili][0]; if (kalan) canli.yuru(kalan, simdi()); else canli.birak(simdi()); }, hepsiniBirak = () => { for (const y of [...basili]) birak(y); };
  const yuruDugmesi = (yon: 1 | -1, ok: string, ad: string) => { const d = dugme(ok, (e) => { if (e.detail === 0) { yuru(yon); birak(yon); } }, 'orta ok', { 'aria-label': ad, title: ad }); d.addEventListener('pointerdown', (e) => { if (e.button === 0) { d.setPointerCapture(e.pointerId); yuru(yon); } }); for (const o of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) d.addEventListener(o, () => birak(yon)); return d; };
  const TUSLAR = [...'1234567890', 'ArrowUp', 'ArrowDown'], tusu = (i: number) => ({ ArrowUp: '↑', ArrowDown: '↓' })[TUSLAR[i]!] ?? TUSLAR[i]!;

  const kaydirici = (k: KarakterOzeti, ad: keyof KuklaAyari, yazi: string) => h('label', { sinif: 'kKaydir' }, h('span', {}, yazi), h('input', { type: 'range', min: 0, max: 100, step: 5, deger: k.ayar[ad], oninput: (e: Event) => { k.ayar = { ...k.ayar, [ad]: Number((e.target as HTMLInputElement).value) }; canli?.ayarla?.(k.ayar, simdi()); degisti(k); } }));
  /** Yapay zekâya yazılacak cümle. neden: bozuk çizimin sorunu. */
  const cizdir = (k: KarakterOzeti, neden = '') => { const nerede = k.klasor ? `${k.klasor} içindeki karakterimin` : `${k.ad} karakterimin`, soz = `AGENTS.md dosyasını oku. ${nerede} ${neden ? `bozuk çizimlerini yenile, yeniden koy. Sorun: ${neden}` : 'kollarını ve bacaklarını ayrı çiz, yeniden koy.'}`; return dugme('Yapay zekâma çizdir', () => yaptirPenceresi({ baslik: 'Yapay zekâma çizdir', mesaj: () => soz }), 'orta'); };
  /** Çizimi bozuk karakter oynamaz: resmi durur, ne olduğu ve ne yapılacağı yazar. */
  function bozuk(k: KarakterOzeti, neden: string) {
    canli = null; oyun.replaceChildren(h('h2', {}, neden ? 'Çizimlerinden biri bozuk' : 'Bu karakter açılamadı'), h('p', {}, `${neden} Yapay zekâna yeniden çizdir.`.trim()), cizdir(k, neden || 'çizim açılmıyor'));
    const resim = h('div', { sinif: 'kResim' }, kahramanResmi(k.cizim, oku(k.id))), n = nesil, c = k.cizim, dosya = c.tur === 'kukla' ? c.dosyalar['boy-yan.png'] : ''; sahne.replaceChildren(resim); if (dosya) void oku(k.id)(dosya).then((x) => resimHazirla(x, 1024, true)).then(({ blob }) => { if (n !== nesil) return; const adres = URL.createObjectURL(blob); resim.replaceChildren(h('img', { src: adres, alt: k.ad, onload: () => URL.revokeObjectURL(adres) })); }, () => undefined);
  }
  /** Hazırlanan karakter saklanır; listede gidip gelince yeniden kurulmaz. */
  function sakliAl<T>(yer: Map<string, Promise<T>>, iz: string, kur: () => Promise<T>): Promise<T> { let is = yer.get(iz); if (!is) { is = kur(); yer.set(iz, is); is.catch(() => yer.delete(iz)); for (const x of yer.keys()) if (yer.size > 3) yer.delete(x); } return is; }
  const kuklasi = (k: KarakterOzeti): Promise<Kukla | null> => { const { cizim: c } = k; return sakliAl(kuklalar, `${k.id}/${k.guncel}`, () => (c.tur === 'hazir' ? hazirKukla(c.kim) : kuklaKur((ad) => api.karakterDosya(k.id, ad).catch((x: unknown) => { if (x instanceof ArsHata && x.kod === 'ARS-201') return null; throw x; })))); };
  /** Sahneyi ve düğmeleri açar. alt: düğmelerin altındaki satır. */
  function oynat(k: KarakterOzeti, y: Canli, l: typeof oyunlar, ...alt: HTMLElement[]) {
    canli = y; oyunlar = l; tuval.setAttribute('aria-label', `${k.ad} canlı`); sahne.replaceChildren(tuval);
    oyun.replaceChildren(h('div', { sinif: 'kYuru' }, yuruDugmesi(-1, '←', 'Sola yürüt'), h('span', {}, 'Yürüt'), yuruDugmesi(1, '→', 'Sağa yürüt')), h('div', { sinif: 'kHareket' }, ...l.map(([ad, is], i) => { const d = dugme(ad, is, 'orta'); d.append(h('kbd', { 'aria-hidden': 'true', 'data-tus': tusu(i) })); return d; })), ...alt);
  }
  async function goster(k: KarakterOzeti) {
    const n = ++nesil; if (secili !== k.id) { hepsiniBirak(); void sakla(); } secili = k.id; canli = null; oyunlar = []; listele(); oyun.replaceChildren(); sahne.replaceChildren(h('p', { role: 'status' }, 'Hazırlanıyor.'));
    yan.replaceChildren(alan('Adı', { deger: k.ad, enCok: SINIR.ad, degisti: (v) => { k.ad = v; degisti(k); listele(); } }), ...(k.kukla ? [...AYARLAR.map(([ad, yazi]) => kaydirici(k, ad, yazi)), dugme('Baştaki ayarlara dön', () => { k.ayar = { ...DOGAL }; canli?.ayarla?.(k.ayar, simdi()); degisti(k); for (const [i, g] of [...yan.querySelectorAll<HTMLInputElement>('input[type=range]')].entries()) g.value = String(k.ayar[AYARLAR[i]![0]]); }, 'sade')] : []), bilgi.yer, h('div', { sinif: 'kSon' }, k.cizim.tur !== 'hazir' && dugme('Karakter klasörünü aç', () => { api.karakterKlasoru(k.id).catch(bilgi.hata); }, 'sade'), dugme('Bu karakterle yeni video', () => { void sakla().then(() => api.karakterVideo(k.id)).then((p) => b.ac(p)).catch(bilgi.hata); }, 'ana'))); bilgi.yaz(null);
    try {
      const { cizim: c } = k; if (!k.kukla && c.tur !== 'hazir' && c.tur !== 'kukla') {
        const t = await sakliAl(tekler, `${k.id}/${JSON.stringify(c)}`, () => tekResmi(c, oku(k.id))); if (n !== nesil) return;
        oynat(k, tekCanli(t), TEK_EYLEMLERI.filter(([, , agiz]) => t.agizli || !agiz).map(([e, ad]) => [ad, () => t.oyun.yap(e, simdi())] as const), h('div', { sinif: 'kParca' }, h('p', {}, 'Kolları ve bacakları da oynasın istersen yapay zekâna parça parça çizdir.'), cizdir(k))); return;
      }
      const y = await kuklasi(k); if (n !== nesil) return; if (!y) { bozuk(k, ''); return; }
      const o = new KarakterOyunu(y, k.ayar); oynat(k, kuklaCanli(y, o), [...DUYGULAR.map(([d, ad]) => [ad, () => o.hisset(d, simdi())] as const), ...EYLEMLER.map(([e, ad]) => [ad, () => o.yap(e, simdi())] as const)]);
    } catch (x) { if (n !== nesil) return; if (x instanceof ArsHata) { sahne.replaceChildren(kahramanResmi(k.cizim, oku(k.id))); bilgi.hata(x); } else bozuk(k, k.kukla ? sade((x as Error).message) : ''); }
  }
  function listele() { liste.replaceChildren(...l.map((k) => h('li', {}, h('button', { type: 'button', sinif: 'kKart', 'aria-pressed': k.id === secili ? 'true' : undefined, onclick: () => { if (k.id !== secili) void goster(k); } }, kahramanResmi(k.cizim, oku(k.id)), h('span', {}, k.ad || 'Adsız'))))); }
  /** Liste gelince açık videodaki karakter seçilir. Liste beklenirken kişi bir karaktere bastıysa o açık kalır. Açık olan karakter değişmediyse ekranı bozulmaz; kişinin yazdığı kalır. */
  async function getir() {
    const once = secili, acik = !yer.hidden, y = await api.karakterler().catch((x: unknown) => { bilgi.hata(x); return null; }); if (!y || !acik) return; const eski = bul(), enYeni = l[0]?.guncel ?? ''; l = kirli ? y.map((k) => (k.id === kirli!.id ? { ...k, ad: kirli!.ad, ayar: kirli!.ayar } : k)) : y; yer.classList.toggle('bos', !l.length);
    if (!l.length) { nesil++; canli = null; liste.replaceChildren(); yan.replaceChildren(bilgi.yer); sahne.replaceChildren(); oyun.replaceChildren(h('h2', {}, 'Henüz karakterin yok'), h('p', {}, 'Çizdirdiğin karakterler burada durur. Anlat, yapay zekân sana çizsin.'), h('div', { sinif: 'sira' }, dugme('Yapay zekâma çizdir', () => yaptirPenceresi({ baslik: 'Yapay zekâma çizdir', mesaj: () => 'Bu klasördeki AGENTS.md dosyasını oku. Bana üç karakter öner, seçtiğimi çizip programa koy.' }), 'ana'), dugme('Elimde resim var', () => b.ekle(), 'sade'))); return; }
    const yeni = l[0]!, k = eski ? l.find((x) => x.id === eski.id) : l.find((x) => x.taslaklar.includes(b.proje().id)), geldi = eski && secili === once && yeni.guncel > enYeni; if (eski && k && !geldi && k.guncel === eski.guncel && k.kukla === eski.kukla) { l = l.map((x) => (x.id === eski.id ? Object.assign(eski, { taslaklar: x.taslaklar }) : x)); listele(); return; }
    await goster(geldi ? yeni : k ?? yeni);   // yardımcının az önce koyduğu karakter öne gelir
  }
  addEventListener('keydown', (e) => {
    if (yer.hidden || !canli || e.ctrlKey || e.altKey || e.metaKey || e.repeat || (e.target as HTMLElement).closest('input, textarea, dialog')) return; const yon = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (yon) { e.preventDefault(); yuru(yon); return; }
    const i = TUSLAR.indexOf(e.key); if (i < 0 || !oyunlar[i]) return; e.preventDefault(); oyunlar[i]![1]();
  });
  addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft') birak(-1); if (e.key === 'ArrowRight') birak(1); }); addEventListener('blur', hepsiniBirak); addEventListener('pagehide', () => void sakla());
  return {
    yer, acik: () => !yer.hidden, tazele: () => { if (!yer.hidden) void getir(); },
    ac: () => { if (!yer.hidden) return; yer.hidden = false; secili = ''; sahne.replaceChildren(h('p', { role: 'status' }, 'Hazırlanıyor.')); oyun.replaceChildren(); yan.replaceChildren(); cancelAnimationFrame(kare); ciz(); yer.querySelector('h1')!.focus({ preventScroll: true }); void getir(); },
    kapat: () => { if (yer.hidden) return; hepsiniBirak(); void sakla(); yer.hidden = true; nesil++; canli = null; cancelAnimationFrame(kare); },
  };
}
