/** "Bağlantılar" sayfasındaki servisler: bağlanma, giriş yenileme, araçları alma. Bilinen servislerin adresi burada sabittir, kişi başkasını da ekleyebilir. */
import { randomBytes } from 'node:crypto';
import { ArsHata } from '../../src/hatalar.ts';
import { type Ag, adresDenetle } from './ag.ts';
import { type Arac, AracIstemcisi, GirisGerek } from './arac.ts';
import { bittiMi, type Donus, donusBekle, DONUS_KAPILARI, formGonder, GirisBirakildi, GirisHatasi, girisIster, girisYeriBul, istemciAl, jetonOku, ozet, rastgele } from './giris.ts';
import type { Jeton, Kasa, ServisKaydi } from './kasa.ts';

/** Resmî bağlantı adresleri, 30.12.2026'da servislerin kendi sayfalarından alındı. */
export const BILINEN: Record<string, { ad: string; adres: string; /** yalnız bu izinler istenir; ElevenLabs yoksa çalışma alanını yönetme iznini de ister */ kapsam?: string[] }> = {
  suno: { ad: 'Suno', adres: 'https://api.suno.com/mcp' }, elevenlabs: { ad: 'ElevenLabs', adres: 'https://api.elevenlabs.io/v1/mcp-creative', kapsam: ['text_to_speech', 'voice_generation', 'image_video_generation', 'flows', 'user_read'] }, higgsfield: { ad: 'Higgsfield', adres: 'https://mcp.higgsfield.ai/mcp' },
};
export interface ServisDurumu { id: string; ad: string; adres: string; ozel: boolean; bagli: boolean }
const EN_COK_SERVIS = 12;

export class Servisler {
  private kasa: Kasa; private saat: () => number; private ag: Ag; private kapilar: readonly number[]; private bilinen: typeof BILINEN; private girisler = new Map<string, Donus>(); private istemciler = new Map<string, AracIstemcisi>(); private araclari = new Map<string, Arac[]>(); private yenileyen = new Map<string, Promise<string>>(); /** süren girişin işareti; bağlantı kesilince silinir ve geç gelen giriş yazılmaz */ private bitiren = new Map<string, string>();
  constructor(kasa: Kasa, o: { saat?: () => number; ag?: Ag; kapilar?: readonly number[]; bilinen?: typeof BILINEN } = {}) { this.kasa = kasa; this.saat = o.saat ?? Date.now; this.ag = o.ag ?? {}; this.kapilar = o.kapilar ?? DONUS_KAPILARI; this.bilinen = o.bilinen ?? BILINEN; }
  /** Kayıtlı servis. Bilinen servisin adresi kayıttan değil programdan gelir. */
  private async kayit(id: string): Promise<ServisKaydi> { const { servisler } = await this.kasa.oku(), b = Object.hasOwn(this.bilinen, id) ? this.bilinen[id]! : null, k = Object.hasOwn(servisler, id) ? servisler[id]! : null; if (b) return { istemci: null, giris: null, jeton: null, acik: false, ...k, ad: b.ad, adres: b.adres, ozel: false }; if (!k) throw new ArsHata('ARS-104'); return k; }
  /** Uzun süren işten sonra yazar: kişi bu arada bağlantıyı kestiyse veya yeniden bağlandıysa eski kayıt geri gelmez. */
  private async tazele(id: string, yenileme: string, jeton: Jeton | null): Promise<boolean> { let oldu = false; await this.kasa.degistir((v) => { const x = Object.hasOwn(v.servisler, id) ? v.servisler[id]! : null; if (x?.jeton?.yenileme === yenileme) { x.jeton = jeton; oldu = true; } }); return oldu; }
  private yaz = (id: string, k: ServisKaydi): Promise<void> => this.kasa.degistir((v) => { v.servisler[id] = k; });
  async liste(): Promise<ServisDurumu[]> { const { servisler } = await this.kasa.oku(), idler = [...Object.keys(this.bilinen), ...Object.keys(servisler).filter((x) => !Object.hasOwn(this.bilinen, x))]; return Promise.all(idler.map(async (id) => { const k = await this.kayit(id); return { id, ad: k.ad, adres: k.adres, ozel: k.ozel, bagli: !!k.jeton || k.acik }; })); }

  async ekle(ad: unknown, adres: unknown): Promise<string> {
    if (typeof ad !== 'string' || !ad.trim() || ad.length > 40 || typeof adres !== 'string' || adres.length > 300) throw new ArsHata('ARS-806', 'Adını ve adresini yaz.'); const u = await adresDenetle(adres.trim(), this.ag), { servisler } = await this.kasa.oku(); u.hash = '';
    if (Object.values(this.bilinen).some((b) => b.adres === u.href) || Object.values(servisler).some((k) => k.ozel && k.adres === u.href)) throw new ArsHata('ARS-806', 'Bu servis listede zaten var.'); if (Object.values(servisler).filter((k) => k.ozel).length >= EN_COK_SERVIS) throw new ArsHata('ARS-806', 'Daha fazla servis eklenemez.');
    const id = `ek${randomBytes(4).toString('hex')}`; await this.yaz(id, { ad: ad.trim().replace(/\s+/g, ' '), adres: u.href, ozel: true, istemci: null, giris: null, jeton: null, acik: false }); return id;
  }
  /** Bağlanmayı başlatır. adres boşsa servis giriş istemiyordur ve bağlantı kurulmuştur. */
  async bagla(id: string): Promise<{ adres: string; bitti: Promise<void> }> {
    this.girisler.get(id)?.kapat(); const k = await this.kayit(id); let izin = ''; this.unut(id); const isaret = rastgele(); this.bitiren.set(id, isaret); const surer = () => { if (this.bitiren.get(id) !== isaret) throw new GirisBirakildi('Giriş bırakıldı'); };
    try { const l = await new AracIstemcisi(k.adres, async () => '', this.ag).araclar(); if (await girisIster(k.adres, this.ag)) throw new GirisGerek(''); surer(); this.araclari.set(id, l); await this.yaz(id, { ...k, acik: true, jeton: null }); return { adres: '', bitti: Promise.resolve() }; } catch (h) { if (!(h instanceof GirisGerek)) throw h instanceof ArsHata ? new ArsHata('ARS-806', h.ayrinti) : h; izin = h.baslik; }
    const g = await girisYeriBul(k.adres, izin, this.ag), dar = Object.hasOwn(this.bilinen, id) ? this.bilinen[id]!.kapsam : undefined; if (dar) g.kapsam = g.kapsam.filter((x) => dar.includes(x) || x === 'offline_access'); const sir = rastgele(), donus = await donusBekle(isaret, this.kapilar); if (this.bitiren.get(id) !== isaret) donus.kapat(); surer(); this.girisler.set(id, donus);
    let istemci: NonNullable<ServisKaydi['istemci']>; try { istemci = k.istemci && k.giris?.jeton === g.jeton ? k.istemci : await istemciAl(g, donus.adres, this.ag); } catch (h) { donus.kapat(); throw h; }
    const u = new URL(g.izin); for (const [a, v] of Object.entries({ response_type: 'code', client_id: istemci.id, redirect_uri: donus.adres, state: isaret, code_challenge: ozet(sir), code_challenge_method: 'S256', resource: g.kaynak, ...(g.kapsam.length ? { scope: g.kapsam.join(' ') } : {}) })) u.searchParams.set(a, v);
    const bitir = async (p: URLSearchParams) => {
      const iss = p.get('iss'); if (iss ? iss !== g.veren : g.verenli) throw new ArsHata('ARS-802', 'Dönen bilgi bu girişe ait değil.'); if (p.has('error')) throw new ArsHata('ARS-802', p.get('error') === 'access_denied' ? 'İzin verilmedi.' : '');
      let jeton: Jeton; try { jeton = jetonOku(await formGonder(g.jeton, { grant_type: 'authorization_code', code: p.get('code') ?? '', redirect_uri: donus.adres, client_id: istemci.id, code_verifier: sir, resource: g.kaynak, ...(istemci.gizli ? { client_secret: istemci.gizli } : {}) }, this.ag), this.saat(), null, g.kapsam); } catch (h) { if (h instanceof GirisHatasi) { if (this.bitiren.get(id) === isaret) await this.yaz(id, { ...k, istemci: null }); throw new ArsHata('ARS-802', h.message); } throw h; }
      surer(); await this.yaz(id, { ...k, istemci, giris: { jeton: g.jeton, iptal: g.iptal, kaynak: g.kaynak }, jeton, acik: false }); this.unut(id); await this.araclar(id);
    };
    const bitti = donus.sonuc.then(bitir).finally(() => { if (this.girisler.get(id) === donus) this.girisler.delete(id); }); bitti.catch(() => undefined); return { adres: u.href, bitti };
  }
  private unut(id: string): void { this.istemciler.delete(id); this.araclari.delete(id); }
  async kes(id: string): Promise<void> {
    this.girisler.get(id)?.kapat(); this.bitiren.delete(id); await this.yenileyen.get(id)?.catch(() => undefined); const k = await this.kayit(id); this.unut(id); if (k.ozel) await this.kasa.degistir((v) => { delete v.servisler[id]; }); else await this.yaz(id, { ...k, jeton: null, acik: false }); if (k.jeton && k.giris?.iptal && k.istemci) await formGonder(k.giris.iptal, { token: k.jeton.yenileme || k.jeton.erisim, client_id: k.istemci.id, ...(k.istemci.gizli ? { client_secret: k.istemci.gizli } : {}) }, this.ag).catch(() => undefined);
  }
  private async erisim(id: string, zorla = false): Promise<string> {
    const k = await this.kayit(id); if (k.acik) return ''; if (!k.jeton) throw new ArsHata('ARS-807', k.ad); if (!zorla && (k.jeton.bitis - this.saat() > 60_000 || !k.jeton.yenileme)) return k.jeton.erisim; let y = this.yenileyen.get(id); if (!y) this.yenileyen.set(id, (y = this.yenile(id, k).finally(() => this.yenileyen.delete(id)))); return y;
  }
  private async yenile(id: string, k: ServisKaydi): Promise<string> {
    const eski = k.jeton!, bitti = async () => { await this.tazele(id, eski.yenileme, null); this.unut(id); return new ArsHata('ARS-807', k.ad); }; if (!eski.yenileme || !k.giris || !k.istemci) throw await bitti();
    try { const j = jetonOku(await formGonder(k.giris.jeton, { grant_type: 'refresh_token', refresh_token: eski.yenileme, client_id: k.istemci.id, resource: k.giris.kaynak, ...(k.istemci.gizli ? { client_secret: k.istemci.gizli } : {}) }, this.ag), this.saat(), eski); if (!(await this.tazele(id, eski.yenileme, j))) throw new ArsHata('ARS-807', k.ad); return j.erisim; } catch (h) { if (bittiMi(h)) throw await bitti(); throw h instanceof GirisHatasi ? new ArsHata('ARS-806', h.message) : h; }
  }
  private istemci(id: string, adres: string): AracIstemcisi { let i = this.istemciler.get(id); if (!i) this.istemciler.set(id, (i = new AracIstemcisi(adres, () => this.erisim(id), this.ag))); return i; }
  /** Erişim beklenmedik biçimde reddedilirse bir kez yenilenir. Reddedilen istek serviste çalışmamıştır, yinelemek güvenlidir. */
  private async dene<T>(id: string, is: (i: AracIstemcisi) => Promise<T>): Promise<T> { const { adres, ad } = await this.kayit(id); try { return await is(this.istemci(id, adres)); } catch (h) { if (!(h instanceof GirisGerek)) throw h; await this.erisim(id, true); try { return await is(this.istemci(id, adres)); } catch (x) { throw x instanceof GirisGerek ? new ArsHata('ARS-807', ad) : x; } } }
  async araclar(id: string, sinyal?: AbortSignal): Promise<Arac[]> { const v = this.araclari.get(id); if (v) return v; const l = await this.dene(id, (i) => i.araclar(sinyal)); this.araclari.set(id, l); return l; }
  cagir(id: string, ad: string, girdi: Record<string, unknown>, sinyal: AbortSignal) { return this.dene(id, (i) => i.cagir(ad, girdi, sinyal)); }
}
