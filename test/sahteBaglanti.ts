/** ChatGPT'nin giriş ve sohbet sunucusu ile Suno gibi bir servisin yerel taklidi. Dışarıya hiçbir istek gitmez. */
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ChatgptAdresleri, Oge } from '../sunucu/baglanti/chatgpt.ts';

export interface GelenIstek { yol: string; basliklar: IncomingHttpHeaders; govde: string }
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
export const kimlikYap = (v: Record<string, unknown>, anahtar = privateKey, kid = 'k1') => { const m = `${b64({ alg: 'RS256', kid })}.${b64(v)}`; return `${m}.${sign('RSA-SHA256', Buffer.from(m), anahtar).toString('base64url')}`; };
export const sse = (l: unknown[]) => l.map((x) => `event: x\ndata: ${JSON.stringify(x)}\n\n`).join('');
export const soz = (text: string): Oge => ({ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }), cagri = (name: string, g: unknown, id = `c${Math.random()}`): Oge => ({ type: 'function_call', name, call_id: id, arguments: JSON.stringify(g) });
export const tamam = (...output: Oge[]) => sse([...output.flatMap((o) => (o.type === 'message' ? [{ type: 'response.output_text.delta', delta: ((o.content as Oge[])[0]!).text }] : [])), { type: 'response.completed', response: { output } }]);

export async function sahteBaglanti() {
  const istekler: GelenIstek[] = [], kodlar = new Map<string, URLSearchParams>(); let no = 0;
  const h = { /** sıradaki sohbet cevapları */ cevaplar: [] as ({ durum: number; govde: string } | string)[], kapsam: null as string | null, sub: 'kisi-1', kimlikDegistir: (x: Record<string, unknown>) => x, yenilemeHatasi: '', /** yenileme bu bitene kadar cevaplanmaz */ bekle: null as Promise<void> | null, /** servisin giriş bilgisinde değişen alanlar */ bilgiEk: {} as Record<string, unknown>, sure: 3600, /** servis */ girisli: true, /** listeyi girişsiz gösterir, giriş istediğini yalnız bilgisinde yazar */ acikListe: false, /** sunucunun kökünde duran bilginin ait olduğu servis */ kokKaynak: '', kayitli: true, yeniSurum: false, araclar: [{ name: 'create_song', title: 'Şarkı yap', description: 'Şarkı üretir', inputSchema: { type: 'object', properties: { tarif: { type: 'string' } } } }, { name: 'search', title: 'Ara', inputSchema: { type: 'object' }, annotations: { readOnlyHint: true } }] as unknown[], aracCevabi: { content: [{ type: 'text', text: 'Hazır' }] } as unknown, gecerli: new Set<string>() };
  const s = createServer((i, y) => {
    let m = ''; i.on('data', (d: Buffer) => { m += d; }); i.on('end', () => {
      const u = new URL(i.url!, adres), js = (v: unknown, durum = 200, b: Record<string, string> = {}) => { y.writeHead(durum, { 'Content-Type': 'application/json', ...b }); y.end(JSON.stringify(v)); }, f = () => new URLSearchParams(m); istekler.push({ yol: u.pathname, basliklar: i.headers, govde: m });
      if (u.pathname.endsWith('/authorize')) { y.writeHead(200, { 'Content-Type': 'text/html' }); y.end('<p>giriş</p>'); return; }
      if (u.pathname === '/jwks') return js({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1' }] });
      if (u.pathname === '/token' || u.pathname === '/s/token') {
        const p = f(); if (p.get('grant_type') === 'refresh_token') { if (h.yenilemeHatasi) return js({ error: h.yenilemeHatasi }, 400); const t = `yeni-${++no}`; h.gecerli.add(t); const n = no; void (h.bekle ?? Promise.resolve()).then(() => js({ access_token: t, refresh_token: `r-${n}`, expires_in: 3600, token_type: 'Bearer' })); return; }
        const g = kodlar.get(p.get('code') ?? ''); if (!g || createHash('sha256').update(p.get('code_verifier') ?? '').digest('base64url') !== g.get('code_challenge') || p.get('redirect_uri') !== g.get('redirect_uri')) return js({ error: 'invalid_grant' }, 400); kodlar.delete(p.get('code')!);
        const t = `erisim-${++no}`; h.gecerli.add(t); return js({ access_token: t, refresh_token: `r-${no}`, expires_in: h.sure, token_type: 'Bearer', scope: h.kapsam ?? g.get('scope') ?? '', id_token: kimlikYap(h.kimlikDegistir({ iss: 'https://auth.openai.com', aud: p.get('client_id'), sub: h.sub, email: 'biri@ornek.com', nonce: g.get('nonce'), exp: 4e9 })) });
      }
      if (u.pathname === '/revoke' || u.pathname === '/s/revoke') return js({}); const izinli = h.gecerli.has((i.headers.authorization ?? '').replace('Bearer ', ''));
      if (u.pathname === '/v1/models') return izinli ? js({ models: [{ slug: 'gizli', visibility: 'hide' }, { slug: 'buyuk', display_name: 'Büyük', visibility: 'list' }, { slug: 'kucuk', display_name: 'Küçük', visibility: 'list' }] }) : js({}, 401);
      if (u.pathname === '/v1/responses') { if (!izinli) return js({ detail: 'x' }, 401); const c = h.cevaplar.shift() ?? tamam(soz('Tamam.')); if (typeof c !== 'string') { y.writeHead(c.durum, { 'Content-Type': 'application/json' }); y.end(c.govde); return; } y.writeHead(200, { 'Content-Type': 'text/event-stream' }); y.end(c); return; }
      if (u.pathname === '/.well-known/oauth-protected-resource' && h.kokKaynak) return js({ resource: `${adres}${h.kokKaynak}`, authorization_servers: [`${adres}/s`] });
      if (u.pathname === '/.well-known/oauth-protected-resource/s/mcp' && (h.girisli || h.acikListe)) return js({ resource: `${adres}/s/mcp`, authorization_servers: [`${adres}/s`], scopes_supported: ['muzik'] });
      if (u.pathname === '/.well-known/oauth-authorization-server/s') return js({ issuer: `${adres}/s`, authorization_endpoint: `${adres}/s/authorize`, token_endpoint: `${adres}/s/token`, revocation_endpoint: `${adres}/s/revoke`, ...(h.kayitli ? { registration_endpoint: `${adres}/s/register` } : {}), client_id_metadata_document_supported: true, code_challenge_methods_supported: ['S256'], scopes_supported: ['muzik', 'offline_access'], ...h.bilgiEk });
      if (u.pathname === '/s/register') return js({ client_id: 'kayit-1' }, 201); if (u.pathname === '/sarki.mp3') { y.writeHead(200, { 'Content-Type': 'audio/mpeg' }); y.end(Buffer.from('ID3 sahte ses')); return; } if (u.pathname === '/sayfa.mp3') { y.end('<html>'); return; }
      if (u.pathname === '/s/mcp') {
        if (h.girisli && !izinli) return js({}, 401, { 'WWW-Authenticate': `Bearer resource_metadata="${adres}/.well-known/oauth-protected-resource/s/mcp"` }); const v = JSON.parse(m) as { id?: number; method: string; params: Record<string, unknown> }, ver = (result: unknown) => js({ jsonrpc: '2.0', id: v.id, result }); if (v.id === undefined) { y.writeHead(202).end(); return; }
        if (h.yeniSurum && !(v.params._meta as Oge | undefined)?.['io.modelcontextprotocol/protocolVersion']) return js({ jsonrpc: '2.0', id: v.id, error: { code: -32022, message: 'eski' } }, 400);
        if (v.method === 'initialize') return js({ jsonrpc: '2.0', id: v.id, result: { protocolVersion: '2025-11-25', capabilities: {} } }, 200, { 'Mcp-Session-Id': 'o1' }); if (v.method === 'tools/list') return ver({ tools: h.araclar });
        if (v.method === 'tools/call') { y.writeHead(200, { 'Content-Type': 'text/event-stream' }); y.end(sse([{ jsonrpc: '2.0', method: 'notifications/progress', params: {} }, { jsonrpc: '2.0', id: v.id, result: h.aracCevabi }])); return; }
      }
      y.writeHead(404).end();
    });
  });
  await new Promise<void>((r) => { s.listen(0, '127.0.0.1', r); }); const adres = `http://127.0.0.1:${(s.address() as AddressInfo).port}`, adresler: ChatgptAdresleri = { izin: `${adres}/authorize`, jeton: `${adres}/token`, iptal: `${adres}/revoke`, anahtarlar: `${adres}/jwks`, api: `${adres}/v1` };
  /** Kişinin tarayıcıda izin vermesi: dönüş adresine kodla gider. */
  const izinVer = async (giris: string, ek: Record<string, string> = {}): Promise<number> => { const p = new URL(giris).searchParams, kod = `kod-${++no}`; kodlar.set(kod, p); const d = new URL(p.get('redirect_uri')!); for (const [k, v] of Object.entries({ code: kod, state: p.get('state')!, ...(p.get('client_id') === 'dynamic_agent_client' ? { client_id: 'oaiapp_1' } : {}), ...ek })) d.searchParams.set(k, v); const y = await fetch(d); await y.text(); return y.status; };
  return { adres, adresler, istekler, h, izinVer, kapat: () => new Promise<void>((r) => { s.closeAllConnections(); s.close(() => r()); }) };
}
