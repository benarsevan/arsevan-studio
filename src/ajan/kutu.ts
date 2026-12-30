/** Yapay zekânın yazdığı çizimi kapalı kutuda çalıştırır (sunucu/cizimKutusu.ts). Kutu her çizimde baştan açılır, dönen şey yalnız metindir. */
import { nesne } from '../ortak.ts';

const SURE = 20_000;
export type KutuSonucu = { tamam: true; veri: unknown } | { tamam: false; asama: 'ac' | 'ciz'; metin: string; yer: string };
const metin = (v: unknown) => (typeof v === 'string' ? v : '');
export async function kutudaCiz(paket: string): Promise<KutuSonucu> {
  const p = nesne(JSON.parse(paket)), k = document.createElement('iframe'); k.setAttribute('sandbox', 'allow-scripts'); k.src = '/api/cizim-kutusu'; k.hidden = true;
  try {
    await new Promise((r, x) => { k.onload = r; k.onerror = () => x(new Error('Çizim kutusu açılmadı.')); document.body.append(k); });
    const cevap = await new Promise<string>((r, x) => { const z = setTimeout(() => x(new Error('Çizim kutusu yanıt vermedi.')), SURE + 10_000); addEventListener('message', function al(e) { if (e.source !== k.contentWindow) return; removeEventListener('message', al); clearTimeout(z); r(metin(e.data)); }); k.contentWindow!.postMessage({ ...p, sure: SURE }, '*'); });
    const v = nesne(JSON.parse(cevap)); if (v.tamam === true) return { tamam: true, veri: v.veri };
    return { tamam: false, asama: v.asama === 'ciz' ? 'ciz' : 'ac', metin: metin(v.metin).slice(0, 2000) || 'çizim yarıda kaldı', yer: /[\w.-]+\.mjs:\d+/.exec(metin(v.iz).slice(0, 8000))?.[0] ?? '' };
  } finally { k.remove(); }
}
