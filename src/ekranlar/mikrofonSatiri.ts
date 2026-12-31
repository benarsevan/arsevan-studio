/** Kayıttan önce hangi mikrofonun dinleneceğini gösterir ve değiştirir. */
import { dugme, h, kimlik } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { istenenMikrofon, type Mikrofon, mikrofonAc, mikrofonSec, secili, takililar } from '../ses/mikrofon.ts';

/** hata: mikrofona izin verilmedi veya mikrofon yok. */
export function mikrofonSatiri(hata: (x: unknown) => void): HTMLElement {
  const id = kimlik('mikrofon'), yer = h('div', { sinif: 'model mikrofon' });
  const izin = dugme('Mikrofonumu göster', () => { izin.disabled = true; mikrofonAc().then((a) => { for (const t of a.getTracks()) t.stop(); return ciz(); }).catch((x: unknown) => hata(new ArsHata((x as Error).name === 'NotFoundError' ? 'ARS-305' : 'ARS-304'))).finally(() => { izin.disabled = false; }); }, 'sade');
  const kutu = h('select', { id, onchange: () => { const m = liste.find((x) => x.id === kutu.value); if (m) { mikrofonSec(m); void ciz(); } } }), not = h('p', { sinif: 'uyari', role: 'status' }); let liste: Mikrofon[] = [];
  const ciz = async () => { liste = await takililar().catch(() => []); const { mikrofon, yok } = secili(liste, istenenMikrofon()); if (!mikrofon) return yer.replaceChildren(izin); kutu.replaceChildren(...liste.map((x) => h('option', { value: x.id }, x.ad))); kutu.value = mikrofon.id; not.textContent = yok ? `${istenenMikrofon()!.ad} takılı değil. Kayıt şimdi ${mikrofon.ad} ile yapılır.` : ''; not.hidden = !yok; if (!kutu.isConnected) yer.replaceChildren(h('label', { for: id }, 'Mikrofon'), kutu, not); };
  // Mikrofon takılıp çıkarılınca liste kendiliğinden yenilenir; ekrandan çıkan satır dinlemeyi bırakır
  const m = navigator.mediaDevices, degisti = () => { if (yer.isConnected) void ciz(); else m.removeEventListener('devicechange', degisti); }; if (m) { m.addEventListener('devicechange', degisti); void ciz(); } return yer;
}
