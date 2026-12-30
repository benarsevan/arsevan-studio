/** Servislerin araçlarına bağlanan istemci (Model Context Protocol, HTTP). Yeni ve eski sürümün ikisini de konuşur. */
import { ArsHata } from '../../src/hatalar.ts';
import { nesne } from '../../src/ortak.ts';
import { type Ag, gonder, govdeAl, olaylar } from './ag.ts';

const ESKI = '2025-11-25', YENI = '2026-07-28', KIM = { name: 'arsevan-studio', title: 'Arsevan Studio', version: '1' };
export interface Arac { ad: string; baslik: string; aciklama: string; girdi: Record<string, unknown>; /** servis, aracın yalnız baktığını söylüyor */ yalnizOkur: boolean }
/** Servis giriş istiyor. baslik: WWW-Authenticate; giriş adresi onun içindedir. */
export class GirisGerek extends Error { readonly baslik: string; constructor(baslik: string) { super('Servis giriş istiyor'); this.baslik = baslik; } }
class AracHatasi extends Error { readonly kod: number; constructor(kod: number, m: string) { super(m); this.kod = kod; } }

export class AracIstemcisi {
  private adres: string; private jeton: () => Promise<string>; private ag: Ag; private no = 0; private cag: 'eski' | 'yeni' | null = null; private oturum = ''; private surum = ESKI;
  constructor(adres: string, jeton: () => Promise<string>, ag: Ag = {}) { this.adres = adres; this.jeton = jeton; this.ag = ag; }
  private async yolla(metot: string, params: Record<string, unknown>, o: { sinyal?: AbortSignal | undefined; bildirim?: boolean; sure?: number } = {}): Promise<Record<string, unknown>> {
    const id = ++this.no, yeni = this.cag === 'yeni', j = await this.jeton(), g = { jsonrpc: '2.0', ...(o.bildirim ? {} : { id }), method: metot, params: yeni ? { ...params, _meta: { 'io.modelcontextprotocol/protocolVersion': YENI, 'io.modelcontextprotocol/clientInfo': KIM, 'io.modelcontextprotocol/clientCapabilities': {} } } : params };
    const y = await gonder(this.adres, { metot: 'POST', govde: JSON.stringify(g), sinyal: o.sinyal, sure: o.sure ?? 60_000, basliklar: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...(j ? { Authorization: `Bearer ${j}` } : {}), ...(yeni ? { 'MCP-Protocol-Version': YENI, 'Mcp-Method': metot, ...(typeof params.name === 'string' ? { 'Mcp-Name': params.name } : {}) } : this.cag === 'eski' ? { 'MCP-Protocol-Version': this.surum, ...(this.oturum ? { 'Mcp-Session-Id': this.oturum } : {}) } : {}) } }, this.ag);
    if (y.status === 401) { await y.body?.cancel(); throw new GirisGerek(y.headers.get('www-authenticate') ?? ''); } if (metot === 'initialize') this.oturum = y.headers.get('mcp-session-id') ?? ''; if (o.bildirim) { await y.body?.cancel(); return {}; }
    if ((y.headers.get('content-type') ?? '').includes('text/event-stream') && y.ok) { for await (const m of olaylar(y)) { let v: Record<string, unknown>; try { v = nesne(JSON.parse(m)); } catch { continue; } if (v.id === id && ('result' in v || 'error' in v)) return sonuc(v); } throw new ArsHata('ARS-806', 'Servisin cevabı yarım kaldı.'); }
    let v: Record<string, unknown> = {}; try { v = nesne(JSON.parse((await govdeAl(y, 40e6)).toString('utf8'))); } catch (h) { if (h instanceof ArsHata) throw h; } if (v.jsonrpc !== '2.0') throw new AracHatasi(-y.status, `Servis ${y.status} cevabı verdi`); return sonuc(v);
  }
  private async hazirla(sinyal?: AbortSignal): Promise<void> {
    if (this.cag) return; try { const v = await this.yolla('initialize', { protocolVersion: ESKI, capabilities: {}, clientInfo: KIM }, { sinyal }); this.surum = typeof v.protocolVersion === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.protocolVersion) ? v.protocolVersion : ESKI; this.cag = 'eski'; await this.yolla('notifications/initialized', {}, { bildirim: true, sinyal }); } catch (h) { if (!(h instanceof AracHatasi)) throw h; this.cag = 'yeni'; }   // el sıkışmayı tanımayan servis yeni sürümü konuşur
  }
  /** Eski sürümde oturum düşebilir (404); araç daha çalışmamıştır, bir kez yeniden bağlanır. */
  private async iste(metot: string, params: Record<string, unknown>, sinyal?: AbortSignal, sure?: number): Promise<Record<string, unknown>> { await this.hazirla(sinyal); try { return await this.yolla(metot, params, { sinyal, ...(sure ? { sure } : {}) }); } catch (h) { if (!(h instanceof AracHatasi) || h.kod !== -404 || !this.oturum) throw h; this.cag = null; this.oturum = ''; await this.hazirla(sinyal); return this.yolla(metot, params, { sinyal }); } }
  async araclar(sinyal?: AbortSignal): Promise<Arac[]> {
    const l: Arac[] = []; let imlec: string | undefined; try { do { const v = await this.iste('tools/list', imlec ? { cursor: imlec } : {}, sinyal); for (const x of (Array.isArray(v.tools) ? v.tools : []).map(nesne)) if (typeof x.name === 'string') l.push({ ad: x.name, baslik: String(x.title ?? nesne(x.annotations).title ?? x.name).slice(0, 80), aciklama: String(x.description ?? '').slice(0, 1500), girdi: nesne(x.inputSchema), yalnizOkur: nesne(x.annotations).readOnlyHint === true }); imlec = typeof v.nextCursor === 'string' && v.nextCursor ? v.nextCursor : undefined; } while (imlec && l.length < 100); } catch (h) { this.cag = null; throw h instanceof AracHatasi ? new ArsHata('ARS-806', h.message.slice(0, 200)) : h; } return l;
  }
  /** Aracı çalıştırır. İstek kendiliğinden yinelenmez: ikinci istek krediyi ikinci kez harcayabilir. */
  async cagir(ad: string, girdi: Record<string, unknown>, sinyal: AbortSignal): Promise<{ hatali: boolean; parcalar: Record<string, unknown>[]; veri: unknown }> {
    try { const v = await this.iste('tools/call', { name: ad, arguments: girdi }, sinyal, 10 * 60_000); if (v.resultType === 'input_required') return { hatali: true, parcalar: [{ type: 'text', text: 'Servis ek bilgi istedi, bu program onu veremiyor.' }], veri: undefined }; return { hatali: v.isError === true, parcalar: (Array.isArray(v.content) ? v.content : []).map(nesne), veri: v.structuredContent }; } catch (h) { if (h instanceof AracHatasi) return { hatali: true, parcalar: [{ type: 'text', text: h.message.slice(0, 1000) }], veri: undefined }; throw h; }
  }
}
function sonuc(v: Record<string, unknown>): Record<string, unknown> { if ('error' in v) { const e = nesne(v.error); throw new AracHatasi(typeof e.code === 'number' ? e.code : 0, String(e.message ?? 'Servis hata verdi')); } return nesne(v.result); }
