/** Açık taslağın durumu: verisi, çözülmüş sesleri ve resimleri, otomatik kaydı. */
import { api, SEKME } from './api.ts';
import { birlestir, yerlestir } from './birlestir.ts';
import { ArsHata } from './hatalar.ts';
import { pngAc, resimHazirla } from './ice-al/png.ts';
import type { TekSonuc } from './ice-al/tekResim.ts';
import { HZ, kahramanSec, type Proje, projeCoz, type Sahne, SINIR } from './ortak.ts';
import { mekanlariAc } from './cizim/index.ts';
import { eskiKahraman, hazirOyuncu, KAHRAMANLAR } from './kahramanlar.ts';
import type { Oyuncu } from './rig/index.ts';
import { type SahneSesi, sesHazirla } from './sahne/ciz.ts';
import type { FilmSahnesi } from './sahne/film.ts';
import { type OzelSahne, ozelAc } from './kurgu/ozel.ts';
import { muzikAc, sesAc } from './ses/kayit.ts';
import { benzerlik, metinYap, sahneKelimeleri } from './ses/kelime.ts';
import { yaziTipiAc } from './kurgu/altyazi.ts';
import { wavYaz } from './ses/wav.ts';
import { oyuncuAc } from './uretim/oyuncuAc.ts';

export type KayitHali = 'bos' | 'bekliyor' | 'kaydedildi' | 'hata';
/** Taslakta dosya adı taşıyan alanlar. "ad" alanı kullanıcının kendi dosyasının adıdır, diskte yoktur. */
const DOSYA_ALANI = new Set(['dosya', 'oteki', 'resim', 'arka', 'muzik']);
const adVer = (tur: string, uzanti: string) => `${tur}-${crypto.randomUUID().slice(0, 13)}.${uzanti}`;

/** Boş taslak: listedeki ilk kahraman seçili ve adı yazılıdır. */
export const bosProje = (): Proje => { const k = KAHRAMANLAR[0]!; return projeCoz({ karakter: { ad: k.ad }, cizim: { tur: 'hazir', kim: k.kim } }, ''); };

/** Taslağın içeriği; kayıt anı sayılmaz. */
export const KARAKTERIM = 'karakterim', VIDEOLARIM = 'videolarim', BAGLANTILAR = 'baglantilar';
/** Adres satırı açık videoyu gösterir. "Karakterim" sayfası açıkken onun adresi kalır; sayfa yenilenince yine o açılır. */
export const adresYaz = (id: string) => { if (![`#${KARAKTERIM}`, `#${VIDEOLARIM}`, `#${BAGLANTILAR}`].includes(location.hash)) history.replaceState(history.state, '', id ? `#${id}` : location.pathname); };
/** Diske yazılamayan taslak bu kadar sonra kendiliğinden yeniden yazılır, ms. */
const YENIDEN = 3000;
const icerik = (p: Proje) => JSON.stringify({ ...p, guncel: '' });

export class Durum extends EventTarget {
  /** Komutların sayfası: araya kişi yazdıysa komut durmaz, ikisi birleşir. */ birlesir = false;
  proje: Proje = bosProje(); hal: KayitHali = 'bos'; hata: ArsHata | null = null; oyuncu: Oyuncu | null = null; cizimHatasi: ArsHata | null = null; /** taslak açılırken değişen şey; ekranda bir kez söylenir */ not = ''; /** tek resimden kurulan karakterin ölçüsü ve kol sonucu */ tek: TekSonuc | null = null;
  /** sunucudaki hâl; kişinin henüz saklanmayan değişikliği bununla ayrılır */ private temel = icerik(this.proje);
  private ses = new Map<string, SahneSesi>(); private calan = new Map<string, Float32Array>(); private resim = new Map<string, ImageBitmap>(); /** açılan özel sahneler; açılamayanın nedeni ozelHata'da durur */ private ozel = new Map<string, OzelSahne>(); ozelHata = new Map<string, string>(); /** diske henüz yazılamayan kayıtlar ve resimler; yazılana kadar burada durur */ private bekleyen = new Map<string, Blob>();
  private kurulu = ''; private zaman: number | undefined; private acilis: Promise<void> | null = null; private suren: Promise<void> | null = null; private kirli = false; /** taslağa yazılmamış yeni bir kayıt veya resim var; dosyası diskte olsa da taslak onu henüz göstermez */ private emek = false; private nesil = 0; private yokla: number | undefined; /** sesin hazırlanması gibi, taslak değişmeden bitmesi gereken iş */ surec: Promise<unknown> = Promise.resolve();
  /** Aynı videonun açık olduğu öbür sekmeler: biri kaydedince diğerleri eskidiğini hemen öğrenir. */ private kanal = new BroadcastChannel('arsevan-studio');
  constructor() { super(); this.kanal.onmessage = ({ data }: MessageEvent<{ id: string; sekme: string }>) => { if (data.id === this.proje.id && data.sekme !== SEKME) this.dusur(new ArsHata('ARS-205')); }; }
  private dusur(h: ArsHata) { this.hal = 'hata'; this.hata = h; this.haber('kayit'); }
  private haber(tur: 'degisti' | 'kayit' | 'karakter') { this.dispatchEvent(new Event(tur)); }

  /** Başka bir taslağa geçer. Açık taslak diske yazılamadıysa geçmez; kayıt ekranda kalır. boya: karakter daha yüklenmedi, ekran beklemeden çizilebilir. sesli: ekran taslağın seslerini ve resimlerini de ister. */
  async yukle(p: Proje, boya?: () => void, sesli = false) { await this.surec.catch(() => undefined); do await this.hemenKaydet(); while (this.kirli && this.hal !== 'hata'); if (this.hal === 'hata' && (!this.eskidi || this.bekleyen.size || this.emek)) throw this.hata!; clearTimeout(this.yokla); this.nesil++; this.not = eskiKahraman(p); this.proje = p; this.temel = icerik(p); this.kirli = this.emek = false; this.acilis = null; this.hal = p.id ? 'kaydedildi' : 'bos'; this.hata = null; this.ses.clear(); this.resim.clear(); this.calan.clear(); this.ozel.clear(); this.ozelHata.clear(); this.kurulu = ''; if (boya) { const n = this.nesil; if (sesli) await this.kaynaklar(); if (n !== this.nesil) return; boya(); } await this.hazirla(!!boya); this.haber('kayit'); }
  private async oku(ad: string): Promise<Blob> { return this.bekleyen.get(ad) ?? api.dosya(this.proje.id, ad); }
  /** Taslağın seslerini ve resimlerini açar. Açılamayan dosya taslaktan silinmez; ekran bunu söyler. */
  async hazirla(boyansin = false) { const n = this.nesil; await Promise.all([this.oyuncuKur(boyansin), this.kaynaklar()]); if (n === this.nesil) this.haber('degisti'); }
  private async kaynaklar() {
    const { proje: p } = this, n = this.nesil, resimAc = async (ad: string) => { if (!ad || this.resim.has(ad)) return; try { const x = (await pngAc(await this.oku(ad))).resim; if (n === this.nesil) this.resim.set(ad, x); } catch (h) { console.error(h); } };
    const muzik = p.kurgu.muzik, ozelKur = async (ad: string) => { if (!ad || this.ozel.has(ad)) return; try { const x = await ozelAc(ad); if (n === this.nesil) { this.ozel.set(ad, x); this.ozelHata.delete(ad); } } catch (h) { console.error(h); this.ozelHata.set(ad, (h as Error).message); } }; await Promise.all([mekanlariAc(), yaziTipiAc(), resimAc(p.tarz.resim), (async () => { if (!muzik || this.calan.has(muzik)) return; try { const x = await muzikAc(await this.oku(muzik)); if (n === this.nesil) this.calan.set(muzik, x); } catch (h) { console.error(h); } })(), ...[...new Set(p.sahneler.flatMap((s) => s.duzen.map((x) => x.sahne)))].map(ozelKur), ...p.sahneler.flatMap((s) => [resimAc(s.resim), ...s.duzen.map((x) => resimAc(x.resim)), (async () => { const ad = s.ses?.dosya; if (!ad || this.ses.has(ad)) return; try { const x = sesHazirla(await sesAc(await this.oku(ad))); if (n === this.nesil) this.ses.set(ad, x); } catch (h) { console.error(h); } })()])]);
  }
  /** Özel sahneleri dosyadan yeniden okur; arada değiştirilmiş olabilirler. */
  async tazele() { this.ozel = new Map(); this.ozelHata.clear(); await this.hazirla(); }
  /** Çizim değiştiyse karakteri yeniden kurar; olmazsa hazır karaktere düşer ve nedenini söyler. */
  oyuncuKur(boyansin = false): Promise<void> { return (this.kurulus = this.kur(boyansin)); }
  /** Karakterin süren yüklemesi. Karakteri kullanan iş önce bunu bekler. */
  kurulus: Promise<void> = Promise.resolve(); hazirlaniyor = false;
  private async kur(boyansin: boolean) {
    const c = this.proje.cizim, iz = `${this.nesil}${JSON.stringify(c)}`; if (iz === this.kurulu) { if (this.hazirlaniyor) await this.kurulus; return; } this.kurulu = iz; this.hazirlaniyor = true; this.haber('karakter'); if (boyansin) await new Promise((r) => setTimeout(r)); /* tarayıcı önce ekranı boyasın */ let o: Oyuncu, tek: TekSonuc | null = null, hata: ArsHata | null = null;
    try { ({ oyuncu: o, tek } = await oyuncuAc(c, (ad) => this.oku(ad))); } catch (h) { console.error(h); hata = new ArsHata('ARS-406'); o = await hazirOyuncu(KAHRAMANLAR[0]!.kim); }
    if (this.kurulu !== iz) return; this.oyuncu = o; this.tek = tek; this.cizimHatasi = hata; this.hazirlaniyor = false; this.haber('karakter'); this.haber('degisti');
  }
  sahneSesi(i: number): SahneSesi | null { return this.ses.get(this.proje.sahneler[i]?.ses?.dosya ?? '') ?? null; }
  /** Sahnenin arkasındaki resim: önce sahnenin kendi resmi, sonra bütün videonun resmi. i eksi ise yalnız videonunki. */
  arkaResim(i: number): ImageBitmap | null { return this.resim.get(this.proje.sahneler[i]?.resim || this.proje.tarz.resim) ?? null; }
  /** Videoya girecek sahneler: yalnız sesi olanlar. */
  film(): FilmSahnesi[] { return this.proje.sahneler.flatMap((sahne, i) => { const ses = this.sahneSesi(i); return ses ? [{ sahne, ses: { ...ses, kelimeler: sahneKelimeleri(sahne).map((k) => ({ kelime: k.soz, basMs: k.bas, bitMs: k.son })) }, resim: this.arkaResim(i), gorseller: new Map(sahne.duzen.flatMap((x) => { const r = this.resim.get(x.resim); return r ? [[x.resim, r] as const] : []; })), ozeller: this.ozel }] : []; }); }
  /** Videoda çalacak müzik; seçilmediyse veya açılamadıysa yoktur. */
  get muzik(): Float32Array | null { return this.calan.get(this.proje.kurgu.muzik) ?? null; }

  /** Taslağı değiştirir ve kısa süre sonra kaydeder. */
  degistir(is: (p: Proje) => void) { is(this.proje); this.kirli = true; this.hal = this.eskidi ? 'hata' : 'bekliyor'; clearTimeout(this.zaman); this.zaman = window.setTimeout(() => void this.hemenKaydet(), this.proje.id ? 400 : 0); this.haber('degisti'); this.haber('kayit'); }
  /** İlk değişiklikte diskte taslak açar. */
  private ac(): Promise<void> { if (this.proje.id) return Promise.resolve(); const p = this.proje; return (this.acilis ??= api.yarat().then((y) => { p.id = y.id; p.guncel = y.guncel; adresYaz(y.id); }, (h: unknown) => { this.acilis = null; throw h; })); }
  /** Önce bekleyen dosyaları, sonra taslağı yazar. Yazılamayan hiçbir şey bellekten atılmaz. */
  async hemenKaydet(): Promise<void> {
    clearTimeout(this.zaman); while (this.suren) await this.suren; if (!this.kirli || this.eskidi) return; clearTimeout(this.yokla); const p = this.proje, once = this.hal === 'hata' ? this.hata : null;
    this.suren = (async () => { let emek = false; try { await this.ac(); for (const [ad, b] of this.bekleyen) { await api.dosyaYaz(p.id, ad, b); this.bekleyen.delete(ad); } this.kirli = false; emek = this.emek; this.emek = false; const { guncel } = await this.gonder(p); p.guncel = guncel; this.hal = this.kirli ? 'bekliyor' : 'kaydedildi'; this.hata = null; this.kanal.postMessage({ id: p.id, sekme: SEKME }); } catch (h) { this.kirli = true; this.emek ||= emek; this.hal = 'hata'; const x = h instanceof ArsHata ? h : new ArsHata('ARS-202'); this.hata = once?.kod === x.kod ? once : x; if (x.kod === 'ARS-105') this.bagla(); if (x.kod === 'ARS-202') this.yeniden(); } })();
    const is = this.suren; await is; if (this.suren === is) this.suren = null; /* aynı uyarı ekranda dururken yeniden çizilmez */ if (!once || this.hata !== once) this.haber('kayit');
  }
  private async gonder(p: Proje): Promise<{ guncel: string }> { let g = icerik(p); const y = await api.kaydet(p).catch(async (h: unknown) => { if (!this.birlesir || !(h instanceof ArsHata) || h.kod !== 'ARS-205') throw h; this.al(await api.ac(p.id)); g = icerik(p); return api.kaydet(p); }); this.temel = g; return y; }
  /** Sunucudaki yeni hâli açık taslağın içine alır; saklanmamış değişiklik üstünde kalır. */
  private al(y: Proje) { const p = this.proje, yeni = icerik(p) === this.temel ? y : (birlestir(JSON.parse(this.temel), p, y) as Proje); yerlestir(p as unknown as Record<string, unknown>, structuredClone({ ...yeni, guncel: y.guncel }) as unknown as Record<string, unknown>); this.temel = icerik(y); }
  /** Komutlar bu videoyu değiştirdi: yeni hâli alır. Kişinin yazdığı silinmez, birleşen hâl yeniden saklanır. */
  async birles(y: Proje): Promise<void> {
    while (this.suren) await this.suren; const p = this.proje; if (y.id !== p.id || y.guncel === p.guncel) return; clearTimeout(this.zaman); clearTimeout(this.yokla); this.al(y); this.kirli = icerik(p) !== this.temel || this.bekleyen.size > 0; this.hata = null; this.hal = this.kirli ? 'bekliyor' : 'kaydedildi';
    if (this.kirli) this.zaman = window.setTimeout(() => void this.hemenKaydet(), 400); await this.hazirla(); this.haber('degisti'); this.haber('kayit');
  }
  /** Program kapandıysa birkaç saniyede bir yoklar; açılınca bekleyen her şeyi kendiliğinden saklar. */
  private bagla() { clearTimeout(this.yokla); this.yokla = window.setTimeout(() => { api.durum().then(() => this.hemenKaydet(), () => this.bagla()); }, 2000); }
  /** Diske yazılamadı: kişi beklerken kendiliğinden yeniden dener. */
  private yeniden() { clearTimeout(this.yokla); this.yokla = window.setTimeout(() => void this.hemenKaydet(), YENIDEN); }
  /** Bu video başka sekmede değişti; buradan artık yazılmaz. */
  get eskidi() { return this.hata?.kod === 'ARS-205'; }
  /** Sayfa kapanırken bekleyen değişikliği yollar. */
  kapanirken() { if (this.kirli && this.proje.id && !this.bekleyen.size && !this.eskidi) void api.kaydet(this.proje, true).catch(() => undefined); }
  /** Sayfa şimdi kapanırsa kaybolacak bir kayıt var mı. */
  get riskli() { return this.bekleyen.size > 0 || (this.emek && this.eskidi) || (!this.eskidi && (this.hal === 'hata' || (this.kirli && !this.proje.id))); }
  /** Eskiyen sayfada diske yazılmamış bir şey var mı. */
  get saklanmadi() { return this.kirli || this.bekleyen.size > 0; }
  /** Eskiyen sayfadaki işi yeni bir video olarak saklar; öbür sekmenin kaydına dokunmaz. */
  async kopyaSakla(): Promise<void> {
    try {
      const p = this.proje, y = await api.yarat(), adlar = new Set<string>(), dosyalar = () => { const l = p.cekimler.flatMap((c) => Object.values(c.agizlar)); JSON.stringify(p, (alan, v: unknown) => { if (DOSYA_ALANI.has(alan) && typeof v === 'string' && v) l.push(v); return v; }); return l; };
      // Bellekteki dosya mutlaka yazılır; öbürleri eski videonun klasöründen kopyalanır. Kopyalarken temizlenen ses taslağa yeni dosya koyabilir, o yüzden eksik kalmayana kadar yeniden bakılır
      const tasi = async () => { for (let ad; (ad = dosyalar().find((x) => !adlar.has(x))) !== undefined; adlar.add(ad)) { const b = this.bekleyen.get(ad) ?? (await api.dosya(p.id, ad).catch((h: unknown) => { if (h instanceof ArsHata && h.kod === 'ARS-105') throw h; return null; })); if (b) await api.dosyaYaz(y.id, ad, b); } };
      await tasi(); this.kirli = this.emek = false; const { guncel } = await api.kaydet({ ...p, id: y.id, guncel: y.guncel }); await tasi(); p.id = y.id; p.guncel = guncel; this.temel = icerik(p); for (const ad of adlar) this.bekleyen.delete(ad); this.hata = null; this.hal = 'kaydedildi'; adresYaz(y.id); this.haber('kayit'); if (this.kirli) void this.hemenKaydet();
    } catch (h) { this.kirli = this.emek = true; this.dusur(h instanceof ArsHata ? h : new ArsHata('ARS-202')); if (this.hata?.kod === 'ARS-202') this.yeniden(); }
  }

  private sakla(tur: string, uzanti: string, b: Blob): string { const d = adVer(tur, uzanti); this.bekleyen.set(d, b); this.emek = true; return d; }
  async sesKoy(s: Sahne, pcm: Float32Array, dosyaAdi: string) { const d = this.sakla('ses', 'wav', new Blob([wavYaz(pcm, HZ)])); this.ses.set(d, sesHazirla(pcm)); this.degistir(() => { s.ses = { dosya: d, ad: dosyaAdi, sureMs: Math.round((pcm.length / HZ) * 1000), metin: s.anlati, temiz: false, oteki: null, harita: [], duyulan: [] }; }); await this.hemenKaydet(); }
  /** Diskteki ham kaydı temizler ve temizini seçer. Olmazsa veya kişi beklemezse (dur) ham kayıt olduğu gibi kalır. */
  async sesTemizle(s: Sahne, dur?: AbortSignal) {
    const { proje: p } = this, { id } = p, x = s.ses; if (!x || x.oteki) return; if (this.bekleyen.has(x.dosya)) throw new ArsHata('ARS-105'); const t = await api.sesTemizle(id, x.dosya, dur), ses = sesHazirla(await sesAc(await api.dosya(id, t.dosya))); dur?.throwIfAborted(); if (s.ses?.dosya !== x.dosya || this.proje !== p || p.id !== id) return;
    this.ses.set(t.dosya, ses); this.degistir(() => { s.ses = { ...s.ses!, dosya: t.dosya, sureMs: t.sureMs, temiz: true, oteki: { dosya: x.dosya, sureMs: x.sureMs }, harita: t.harita }; }); await this.hemenKaydet();
  }
  /** Temiz veya ham sesi seçer. Seçilmeyen de diskte durur. */
  async sesSec(s: Sahne, temiz: boolean) { const x = s.ses, o = x?.oteki; if (!x || !o || x.temiz === temiz) return; if (!this.ses.has(o.dosya)) this.ses.set(o.dosya, sesHazirla(await sesAc(await this.oku(o.dosya)))); if (s.ses === x) this.degistir(() => { s.ses = { ...x, dosya: o.dosya, sureMs: o.sureMs, temiz, oteki: { dosya: x.dosya, sureMs: x.sureMs } }; }); }
  /** Bölüme başka bir kayıt koyar. Yazı önceki kayıttan duyulduysa bu kaydınkiyle değişir. */
  sesDegis(s: Sahne, ses: NonNullable<Sahne['ses']>) { this.degistir(() => { s.ses = ses; this.yaziKoy(s); }); }
  /** Kişinin yazdığı yazıya dokunmaz; yazı boşsa veya eski bir kayıttan duyulduysa yerine duyulanı koyar. */
  private yaziKoy(s: Sahne) { const l = s.ses?.duyulan ?? []; if (l.length && (!s.anlati.trim() || (s.sesten && benzerlik(l, s.anlati) < 0.6))) { s.anlati = metinYap(l).slice(0, SINIR.anlati); s.sesten = true; } }
  /** Bölümde söylenenleri bu bilgisayarda yazıya döker. Hep ham kayıt dinlenir: gürültülü kayıtta sözler hamdan daha doğru çıkar. */
  async sesDok(s: Sahne, dur: AbortSignal) {
    const { proje: p } = this, ham = () => (s.ses?.temiz ? s.ses.oteki!.dosya : s.ses?.dosya), ad = ham(); if (!ad) return; await this.hemenKaydet(); if (this.hal === 'hata') throw this.hata!; const l = await api.sesDok(p.id, ad, dur); if (this.proje !== p || ham() !== ad) return;
    this.degistir(() => { s.ses = { ...s.ses!, duyulan: l }; this.yaziKoy(s); });
  }
  /** Arka plan resmi. i eksi ise bütün videonun resmi değişir. */
  resimKoy(i: number, b: Blob): Promise<void> { const is = this.resimYaz(this.proje, this.proje.sahneler[i], b); this.surec = is.catch(() => undefined); return is; }
  private async resimYaz(p: Proje, s: Sahne | undefined, b: Blob) { const { blob } = await resimHazirla(b, 1920), { resim } = await pngAc(blob), d = this.sakla('arka', 'png', blob); this.resim.set(d, resim); if (this.proje === p) this.degistir(() => { if (s) s.resim = d; else p.tarz.resim = p.arka = d; }); }
  /** Bir cümlede girecek görseli saklar, dosya adını verir. */
  async gorselSakla(b: Blob): Promise<string> { const { blob } = await resimHazirla(b, 1440), { resim } = await pngAc(blob), d = this.sakla('gorsel', 'png', blob); this.resim.set(d, resim); return d; }
  /** Müziği saklar, dosya adını verir. */
  async muzikAc(b: Blob): Promise<string> { const pcm = await muzikAc(b), d = this.sakla('muzik', 'wav', new Blob([wavYaz(pcm, HZ)])); this.calan.set(d, pcm); return d; }
  /** Resmi taslağın dosyalarına ekler, adını verir. */
  cizimDosyasi(b: Blob): string { return this.sakla('cizim', 'png', b); }
  /** ad verilmezse kahramanın adı değişmez. */
  async cizimKoy(c: Proje['cizim'], ad = this.proje.karakter.ad) { this.degistir((p) => kahramanSec(p, c, ad)); await this.oyuncuKur(); }
  /** Taslağın dosyasını verir; henüz diske yazılmamışsa bellekten. */
  dosyaOku(ad: string): Promise<Blob> { return this.oku(ad); }
}
