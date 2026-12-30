/** Çizim kutusu: yapay zekânın yazdığı çizim kodunun çalıştığı boş sayfa. Görünmeyen sayfa (src/ajan/kutu.ts) onu kendi içinde açar.
 * Sınırı tarayıcı koyar: "sandbox" sayfayı programın adresinden ayırır, CSP bütün internet isteklerini kapatır, kod ayrı bir işçide (Worker) çalışır ve sayfa açamaz. Dışarı yalnız metin çıkar. */
import { createHash } from 'node:crypto';
import type { ServerResponse } from 'node:http';

export const KUTU_YOLU = 'cizim-kutusu';
const KOD = `'use strict';
addEventListener('message', (e) => {
  if (e.source !== parent) return; const { dosyalar, ana, takim, is, kesim, sure } = e.data, adresler = [];
  const js = (m) => URL.createObjectURL(new Blob([m], { type: 'text/javascript' })), adli = (m) => { let y = String(m); adresler.forEach((a, i) => { y = y.replaceAll(a, dosyalar[i].ad); }); return y; };
  for (const d of dosyalar) adresler.push(js(d.metin.replace(/(["'])kutu:(\\d+)\\1/g, (x, t, n) => t + adresler[n] + t)));
  const isler = { svg: "let c = k.default ?? k.svg; if (typeof c === 'function') c = await c(); veri = typeof c === 'string' && c.includes('<svg') ? c : null;", yan: 'const yan = t.boyYanSvg(k); veri = { yan, satir: t.kesimYeri?.(k).y };', kagit: 'veri = Object.entries(t.kagitSvg(k, ' + (JSON.stringify(kesim) ?? 'undefined') + '));' };
  const w = new Worker(js("(async () => { const yolla = postMessage.bind(globalThis), yaz = JSON.stringify; let asama = 'ac'; try { " + (takim < 0 ? '' : "const t = await import('" + adresler[takim] + "'); ") + "const k = await import('" + adresler[ana] + "'); asama = 'ciz'; let veri; " + isler[is] + " yolla(yaz({ tamam: true, veri })); } catch (h) { let metin = '', iz = ''; try { metin = String(h?.message ?? h); iz = String(h?.stack ?? ''); } catch {} yolla(yaz({ tamam: false, asama, metin: metin.slice(0, 2000), iz: iz.slice(0, 8000) })); } })();"));
  const bitir = (v) => { clearTimeout(z); w.terminate(); parent.postMessage(v, '*'); }, olmadi = (metin) => bitir(JSON.stringify({ tamam: false, asama: 'ac', metin, iz: '' })), z = setTimeout(() => olmadi(sure / 1000 + ' saniyede bitmedi. Bitmeyen bir döngü olabilir'), sure);
  w.onmessage = (x) => { if (typeof x.data !== 'string' || x.data.length > 6e7) olmadi('çok büyük bir çizim üretti'); else bitir(x.data.startsWith('{"tamam":false') ? adli(x.data) : x.data); }; w.onerror = (x) => { x.preventDefault(); olmadi(adli(x.message || 'çizim açılamadı')); };
});`;
const SAYFA = `<!doctype html><meta charset="utf-8"><title>Çizim kutusu</title><script>${KOD}</script>`;
export const KUTU_CSP = `sandbox allow-scripts; default-src 'none'; script-src 'sha256-${createHash('sha256').update(KOD).digest('base64')}' blob:; worker-src blob:; form-action 'none'; base-uri 'none'; frame-ancestors 'self'`;
export function kutuVer(y: ServerResponse): void { y.setHeader('Content-Type', 'text/html; charset=utf-8'); y.setHeader('Cache-Control', 'no-store'); y.setHeader('X-Frame-Options', 'SAMEORIGIN'); y.setHeader('Content-Security-Policy', KUTU_CSP); y.end(SAYFA); }
