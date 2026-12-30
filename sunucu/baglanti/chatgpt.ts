/** Kişinin ChatGPT hesabı: "ChatGPT ile devam et" girişi ve sohbet istekleri. İstekler kişinin ChatGPT planından gider, anahtar gerekmez. Kaynak: developers.openai.com/siwc/token-sharing-open-source (30.12.2026). */
import { createPublicKey, verify } from 'node:crypto';
import { ArsHata, type HataKodu } from '../../src/hatalar.ts';
import { nesne } from '../../src/ortak.ts';
import { type Ag, gonder, govdeAl, olaylar } from './ag.ts';
import { bittiMi, type Donus, donusBekle, DONUS_KAPILARI, formGonder, GirisHatasi, jetonOku, ozet, rastgele } from './giris.ts';
import type { ChatgptKaydi, Kasa } from './kasa.ts';

const VEREN = 'https://auth.openai.com', KAYNAK = 'https://api.openai.com/v1', PLAN = 'chatgpt.tokens.use.direct', KAPSAM = ['openid', 'profile', 'email', 'offline_access', 'resource.invoke', PLAN], ILK_KAYIT = 'dynamic_agent_client';
export const KULLANIM = 'https://chatgpt.com/settings/usage';
export interface ChatgptAdresleri { izin: string; jeton: string; iptal: string; anahtarlar: string; api: string }
const ADRESLER: ChatgptAdresleri = { izin: `${VEREN}/api/accounts/authorize`, jeton: `${VEREN}/api/accounts/oauth/token`, iptal: `${VEREN}/api/accounts/oauth/revoke`, anahtarlar: `${VEREN}/.well-known/jwks.json`, api: KAYNAK };
export interface ChatgptDurumu { bagli: boolean; /** hesap girildi ama plan kullanımı kapalı */ izinsiz: boolean; eposta: string; surumler: { ad: string; deger: string }[]; surum: string; /** ilk girişin bilgisi daha gösterilmedi */ bilgi: boolean }
export type Oge = Record<string, unknown>;

export class Chatgpt {
  private kasa: Kasa; private saat: () => number; private a: ChatgptAdresleri; private ag: Ag; private kapilar: readonly number[]; private giris: Donus | null = null; private yenileyen: Promise<string> | null = null; private surumler: ChatgptDurumu['surumler'] = [];
  constructor(kasa: Kasa, o: { saat?: () => number; adresler?: ChatgptAdresleri; ag?: Ag; kapilar?: readonly number[] } = {}) { this.kasa = kasa; this.saat = o.saat ?? Date.now; this.a = o.adresler ?? ADRESLER; this.ag = o.ag ?? {}; this.kapilar = o.kapilar ?? DONUS_KAPILARI; }
  private async kayit(): Promise<ChatgptKaydi | null> { return (await this.kasa.oku()).chatgpt; }
  async durum(): Promise<ChatgptDurumu> {
    const k = await this.kayit(), bagli = !!k?.jeton; if (bagli && !this.surumler.length && k.jeton!.kapsam.includes(PLAN)) await this.surumleriAl().catch(() => undefined);
    return { bagli: bagli && k.jeton!.kapsam.includes(PLAN), izinsiz: bagli && !k.jeton!.kapsam.includes(PLAN), eposta: k?.eposta ?? '', surumler: this.surumler, surum: this.surumler.some((x) => x.deger === k?.surum) ? k!.surum : (this.surumler[0]?.deger ?? ''), bilgi: bagli && !k.bilgi };
  }
  /** Girişi başlatır. adres: kişinin tarayıcısında açılacak sayfa. bitti: giriş tamamlanınca çözülür, olmazsa hata verir. */
  async girisBaslat(): Promise<{ adres: string; bitti: Promise<void> }> {
    this.giris?.kapat(); const { bilgisayar, chatgpt: eski } = await this.kasa.oku(); if (!eski) await this.kasa.degistir(() => undefined);   // bilgisayarın adı ilk girişten önce diskte olur
    const isaret = rastgele(), tek = rastgele(), sir = rastgele(), donus = (this.giris = await donusBekle(isaret, this.kapilar)), u = new URL(this.a.izin);
    for (const [k, v] of Object.entries({ client_id: eski?.istemci ?? ILK_KAYIT, ...(eski ? { ...(eski.kimlik ? { id_token_hint: eski.kimlik } : {}), ...(eski.eposta ? { login_hint: eski.eposta } : {}), ...(eski.jeton && !eski.jeton.kapsam.includes(PLAN) ? { prompt: 'consent' } : {}) } : { agent_name_hint: 'Arsevan Studio' }), ext_agent_host_id: bilgisayar, response_type: 'code', redirect_uri: donus.adres, scope: KAPSAM.join(' '), resource: KAYNAK, state: isaret, nonce: tek, code_challenge_method: 'S256', code_challenge: ozet(sir) })) u.searchParams.set(k, v);
    const bitti = donus.sonuc.then((p) => this.bitir(p, { eski, tek, sir, donus: donus.adres })).finally(() => { if (this.giris === donus) this.giris = null; }); bitti.catch(() => undefined); return { adres: u.href, bitti };
  }
  private async bitir(p: URLSearchParams, g: { eski: ChatgptKaydi | null; tek: string; sir: string; donus: string }): Promise<void> {
    if (p.has('error')) throw new ArsHata('ARS-802', p.get('error') === 'access_denied' ? 'İzin verilmedi.' : ''); const iss = p.get('iss'), gelen = p.get('client_id') ?? '', istemci = g.eski?.istemci ?? gelen;
    if ((iss && iss !== VEREN) || !istemci || istemci === ILK_KAYIT || (gelen && gelen !== istemci)) throw new ArsHata('ARS-802', 'Dönen bilgi bu girişe ait değil.');
    let v: Record<string, unknown>; try { v = await formGonder(this.a.jeton, { grant_type: 'authorization_code', client_id: istemci, code: p.get('code') ?? '', code_verifier: g.sir, redirect_uri: g.donus, resource: KAYNAK }, this.ag); } catch (h) { throw h instanceof GirisHatasi ? new ArsHata('ARS-802', h.message) : h; }
    const jeton = jetonOku(v, this.saat()), kimlik = String(v.id_token ?? ''), kisi = await this.kimlikDenetle(kimlik, istemci, g.tek); if (g.eski && g.eski.kisi !== kisi.sub) throw new ArsHata('ARS-802', 'Başka bir hesapla girildi. Önce bağlantıyı kes, sonra o hesapla bağlan.');
    this.surumler = []; await this.kasa.degistir((x) => { x.chatgpt = { istemci, kisi: kisi.sub, eposta: kisi.eposta, kimlik, jeton, surum: g.eski?.surum ?? '', bilgi: g.eski?.bilgi ?? false }; }); if (!jeton.kapsam.includes(PLAN)) throw new ArsHata('ARS-803', 'Planını kullanma izni verilmedi.');
  }
  /** Kimlik belgesinin imzasını OpenAI'nin yayımladığı anahtarla denetler. */
  private async kimlikDenetle(belge: string, istemci: string, tek: string): Promise<{ sub: string; eposta: string }> {
    const hata = (n: string) => new ArsHata('ARS-802', n), [b, g, i, ...fazla] = belge.split('.'); if (!b || !g || !i || fazla.length) throw hata('Kimlik belgesi eksik.'); const ac = (x: string) => { try { return nesne(JSON.parse(Buffer.from(x, 'base64url').toString('utf8'))); } catch { throw hata('Kimlik belgesi okunamadı.'); } }, bas = ac(b), v = ac(g);
    if (bas.alg !== 'RS256') throw hata('Kimlik belgesinin imzası tanınmadı.'); const y = await gonder(this.a.anahtarlar, {}, this.ag), l = nesne(JSON.parse((await govdeAl(y, 1e6)).toString('utf8'))).keys, a = Array.isArray(l) ? l.map(nesne).find((k) => k.kid === bas.kid && k.kty === 'RSA') : undefined;
    if (!a || !verify('RSA-SHA256', Buffer.from(`${b}.${g}`), createPublicKey({ key: a as never, format: 'jwk' }), Buffer.from(i, 'base64url'))) throw hata('Kimlik belgesinin imzası tutmadı.');
    const kime = Array.isArray(v.aud) ? v.aud : [v.aud]; if (v.iss !== VEREN || !kime.includes(istemci) || typeof v.exp !== 'number' || v.exp * 1000 <= this.saat() - 60_000 || v.nonce !== tek || typeof v.sub !== 'string' || !v.sub) throw hata('Kimlik belgesi bu girişe ait değil.'); return { sub: v.sub, eposta: typeof v.email === 'string' ? v.email : '' };
  }
  /** Geçerli erişim. Süresi dolmak üzereyse bir kez yenilenir; aynı anda gelen istekler aynı yenilemeyi bekler. */
  private async erisim(zorla = false): Promise<string> {
    const j = (await this.kayit())?.jeton; if (!j) throw new ArsHata('ARS-801'); if (!j.kapsam.includes(PLAN)) throw new ArsHata('ARS-803', 'Planını kullanma izni verilmedi.'); if (!zorla && j.bitis - this.saat() > 5 * 60_000) return j.erisim;
    return (this.yenileyen ??= this.yenile().finally(() => { this.yenileyen = null; }));
  }
  private async yenile(): Promise<string> {
    const k = await this.kayit(); if (!k?.jeton?.yenileme) throw new ArsHata('ARS-801');
    try { const j = jetonOku(await formGonder(this.a.jeton, { grant_type: 'refresh_token', client_id: k.istemci, refresh_token: k.jeton.yenileme, resource: KAYNAK }, this.ag), this.saat(), k.jeton); await this.kasa.degistir((x) => { if (x.chatgpt?.jeton) x.chatgpt.jeton = j; }); return j.erisim; } catch (h) {
      if (bittiMi(h)) { await this.kasa.degistir((x) => { if (x.chatgpt) x.chatgpt.jeton = null; }); throw new ArsHata('ARS-801', 'Girişinin süresi doldu.'); } throw h instanceof GirisHatasi ? new ArsHata('ARS-805', h.message) : h;
    }
  }
  private async surumleriAl(): Promise<void> {
    const y = await gonder(`${this.a.api}/models`, { basliklar: { Authorization: `Bearer ${await this.erisim()}` } }, this.ag); if (!y.ok) throw await hataAl(y); const l = nesne(JSON.parse((await govdeAl(y)).toString('utf8'))).models;
    this.surumler = (Array.isArray(l) ? l.map(nesne) : []).filter((m) => m.visibility === 'list' && typeof m.slug === 'string').map((m) => ({ deger: m.slug as string, ad: typeof m.display_name === 'string' ? m.display_name : (m.slug as string) }));
  }
  async surumSec(surum: unknown): Promise<void> { if (!this.surumler.some((x) => x.deger === surum)) throw new ArsHata('ARS-104'); await this.kasa.degistir((x) => { if (x.chatgpt) x.chatgpt.surum = surum as string; }); }
  async bilgiGoruldu(): Promise<void> { await this.kasa.degistir((x) => { if (x.chatgpt) x.chatgpt.bilgi = true; }); }
  /** Hesaptan çıkar. Döner: ChatGPT tarafında da kapandığı doğrulandı mı. Kayıt bütünüyle silinir; kişi sonra başka bir hesapla girebilir. */
  async cik(): Promise<boolean> {
    this.giris?.kapat(); const k = await this.kayit(); let kapandi = !k?.jeton?.yenileme; if (k?.jeton?.yenileme) kapandi = await formGonder(this.a.iptal, { token: k.jeton.yenileme, token_type_hint: 'refresh_token', client_id: k.istemci }, this.ag).then(() => true, () => false);
    this.surumler = []; await this.kasa.degistir((x) => { x.chatgpt = null; }); return kapandi;
  }

  /** Bir cevap ister. yazi: gelen metin parçası. Döner: cevabın bütün öğeleri; yarım kalan cevap hata sayılır, öğeleri kullanılmaz. */
  async iste(g: { yonerge: string; girdi: Oge[]; araclar: Oge[] }, yazi: (parca: string) => void, sinyal: AbortSignal): Promise<Oge[]> {
    const { surum } = await this.durum(); if (!surum) throw new ArsHata('ARS-805', 'Yapay zekâ listesi alınamadı.');
    const govde = JSON.stringify({ model: surum, instructions: g.yonerge, input: g.girdi, ...(g.araclar.length ? { tools: g.araclar, parallel_tool_calls: false } : {}), store: false, stream: true }), yolla = async (zorla: boolean) => gonder(`${this.a.api}/responses`, { metot: 'POST', basliklar: { Authorization: `Bearer ${await this.erisim(zorla)}`, 'Content-Type': 'application/json', Accept: 'text/event-stream' }, govde, sinyal, sure: 120_000, akan: true }, this.ag);
    let y = await yolla(false); if (y.status === 401) { await y.body?.cancel(); y = await yolla(true); } if (!y.ok) throw await hataAl(y);
    const ogeler: Oge[] = []; try {
      for await (const m of olaylar(y)) {
        let o: Oge; try { o = nesne(JSON.parse(m)); } catch { continue; }
        if (o.type === 'response.output_text.delta' && typeof o.delta === 'string') yazi(o.delta); else if (o.type === 'response.output_item.done') ogeler.push(nesne(o.item));
        else if (o.type === 'response.completed') { const l = nesne(o.response).output; return Array.isArray(l) && l.length ? l.map(nesne) : ogeler; }
        else if (o.type === 'response.failed' || o.type === 'error') throw hataYap(500, nesne(o.type === 'error' ? (o.error ?? o) : nesne(o.response).error)); else if (o.type === 'response.incomplete') throw new ArsHata('ARS-805', 'Cevap yarım kaldı.');
      }
    } catch (h) { if (sinyal.aborted || h instanceof ArsHata) throw h; throw new ArsHata('ARS-805', 'Bağlantı koptu.'); } throw new ArsHata('ARS-805', 'Bağlantı koptu.');
  }
}
async function hataAl(y: Response): Promise<ArsHata> { let v: Oge = {}; try { v = nesne(JSON.parse((await govdeAl(y, 1e6)).toString('utf8'))); } catch { /* gövde boş veya düz yazı */ } return hataYap(y.status, nesne(v.error)); }
/** Sunucunun açıklaması kişiye gösterilmez; yalnız makine kodu ayrıntıya yazılır. */
function hataYap(durum: number, e: Oge): ArsHata {
  const kod = typeof e.code === 'string' && /^[\w.-]{1,80}$/.test(e.code) ? e.code : '', k: HataKodu = kod === 'subscription_sharing_usage_limit_exceeded' || durum === 429 ? 'ARS-804' : kod === 'subscription_sharing_invalid_user' || (durum === 401 && !kod) ? 'ARS-801' : kod === 'subscription_sharing_user_not_eligible' || kod.startsWith('chatpass_') || (durum === 403 && !kod) ? 'ARS-803' : 'ARS-805';
  return new ArsHata(k, `OpenAI yanıtı: ${durum}${kod ? ` ${kod}` : ''}`);
}
