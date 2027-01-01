/** "Bağlantılar": üstte ChatGPT, altında videoya müzik, ses ve resim katan servisler. Her satırda simge, ne işe yaradığı ve tek düğme durur. */
import { api } from '../api.ts';
import { cerceveli } from '../cerceve.ts';
import { alan, baglanti, dugme, h, kimlik } from '../dom.ts';
import { type BaglantiHaberi, girisAc, haberHatasi, type ServisDurumu, tarayiciYokSozu, yardimci } from '../yardimci.ts';
import { duyuru } from './ortak.ts';
import { pencere } from './pencere.ts';
import { marka, servisSimgesi } from './simge.ts';
import type { Sayfa } from './ust.ts';

export const KULLANIM = 'https://chatgpt.com/settings/usage', DEVAM = 'ChatGPT ile devam et';
/** ne: videoya ne katar. gerek: hangi hesap yeter. 30.12.2026'da servislerin kendi sayfalarına bakıldı. */
const SOZ: Record<string, { ne: string; gerek: string }> = {
  suno: { ne: 'Müzik yapar.', gerek: 'Denemesi ücretsiz. Para kazanacaksan ücretli plan gerekir.' }, elevenlabs: { ne: 'Ses efekti ve müzik yapar.', gerek: 'Hesap gerekir.' }, higgsfield: { ne: 'Arka plan ve eşya çizer.', gerek: 'Ücretli üyelik gerekir.' },
};
export const disBaglanti = (yazi: string, adres: string, sinif = 'sade') => baglanti(yazi, adres, sinif, { target: '_blank', rel: 'noopener noreferrer' });
/** ChatGPT düğmesi: simgesi ve OpenAI'nin istediği söz. */
export function chatgptDugmesi(bilgi: { yaz: (x: Node | string | null) => void; hata: (x: unknown) => void }): HTMLElement {
  const d = dugme(DEVAM, () => { d.setAttribute('disabled', ''); void baslat('chatgpt', 'ChatGPT', bilgi).finally(() => d.removeAttribute('disabled')); }, 'ana chatgpt'); d.querySelector('.cerceve')!.after(marka('chatgpt')); return d;
}
/** Giriş düğmesinin üstündeki uyarı: görünmeyen sayfayı açacak tarayıcı yoksa görünür. yer verilirse o güncellenir. */
export function tarayiciUyarisi(yer: HTMLElement = h('p', { sinif: 'uyari', role: 'status' })): HTMLElement { yer.hidden = yardimci.tarayici; yer.textContent = yardimci.tarayici ? '' : tarayiciYokSozu(yardimci.sistem); return yer; }
/** Girişi başlatır, kişiye ne yapacağını yazar. Sonuç "baglanti" olayıyla gelir. */
async function baslat(id: string, ad: string, bilgi: { yaz: (x: Node | string | null) => void; hata: (x: unknown) => void }): Promise<void> {
  try { const adres = await girisAc(id); bilgi.yaz(adres ? h('p', {}, 'Tarayıcın yeni sekmeyi açmadı. ', disBaglanti(`${ad} girişini aç`, adres)) : `Açılan sekmede ${ad} hesabına gir ve izin ver. Sonra buraya dön.`); } catch (x) { bilgi.hata(x); }
}

/** Hesabın açtığı modeller. Sohbetin altında ve Bağlantılar'da durur; seçim sonraki cevaptan başlar. Açık liste kapanmasın diye yalnız değişince yeniden çizilir. */
export function modelSecici(hata: (x: unknown) => void): { yer: HTMLElement; ciz: (kapali?: boolean) => void } {
  const id = kimlik('model'), kutu = h('select', { id, onchange: () => { api.surumSec(kutu.value).then(() => yardimci.al(), (x: unknown) => { kutu.value = yardimci.chatgpt.surum; hata(x); }); } }), yer = h('div', { sinif: 'model' }, h('label', { for: id }, 'Model'), kutu); let iz = '';
  return { yer, ciz: (kapali = false) => { const { bagli, surumler, surum } = yardimci.chatgpt, y = JSON.stringify(surumler); if (y !== iz) { iz = y; kutu.replaceChildren(...surumler.map((s) => h('option', { value: s.deger }, s.ad))); } if (kutu.value !== surum) kutu.value = surum; kutu.disabled = kapali; yer.hidden = !bagli || !surumler.length; } };
}

export function baglantilarKur(b: { sohbet: () => void }): Sayfa {
  const bilgi = duyuru(), govde = h('div', { sinif: 'bGovde' }), yer = h('main', { sinif: 'sayfa baglantilar', 'aria-labelledby': 'bBaslik', hidden: true }, h('header', {}, h('h1', { id: 'bBaslik', tabindex: -1 }, 'Bağlantılar')), bilgi.yer, govde);
  const yap = (is: Promise<unknown>, soz = '') => { is.then(() => yardimci.al()).then(() => bilgi.yaz(soz || null), bilgi.hata); };
  function chatgpt(): HTMLElement {
    const c = yardimci.chatgpt, model = modelSecici(bilgi.hata); model.ciz(yardimci.calisiyor);
    const kes = dugme('Bağlantıyı kes', () => { api.kes('chatgpt').then(async (y) => { await yardimci.al(); bilgi.yaz(y.kapandi === false ? h('p', {}, 'Bu programdan çıkıldı. ChatGPT tarafında da kapandığını doğrulayamadım. ', disBaglanti('ChatGPT ayarlarından kaldır', 'https://chatgpt.com/settings')) : 'ChatGPT bağlantısı kesildi. Videoların ve sohbetin duruyor.'); }).catch(bilgi.hata); }, 'sade');
    return cerceveli(h('section', { sinif: 'bAna', 'aria-label': 'ChatGPT' }, servisSimgesi('chatgpt', 'ChatGPT'), h('div', { sinif: 'kat' }, h('h2', {}, 'ChatGPT'), ...(c.bagli ? [h('p', { sinif: 'bagliSoz' }, `Bağlı${c.eposta ? `: ${c.eposta}` : ''}`), h('p', {}, 'Karakterini ve sahnelerini çizer. Kendi planın kullanılır.'), h('div', { sinif: 'sira' }, dugme('Sohbeti aç', b.sohbet, 'ana'), disBaglanti('Kullanımı yönet', KULLANIM), kes), model.yer]
      : c.izinsiz ? [h('p', {}, 'Hesabına girdin ama planını kullanma izni kapalı. Yardımcının çalışması için bu izin gerekir.'), tarayiciUyarisi(), h('div', { sinif: 'sira' }, chatgptDugmesi(bilgi), kes)]
      : [h('p', {}, 'Karakterini ve sahnelerini çizer. Kendi planın kullanılır.'), tarayiciUyarisi(), chatgptDugmesi(bilgi)]))), 3);
  }
  function satir(s: ServisDurumu): HTMLElement {
    const soz = SOZ[s.id]; return h('li', { sinif: 'bSatir' }, servisSimgesi(s.id, s.ad), h('div', { sinif: 'bSoz' }, h('h3', {}, s.ad), h('p', {}, soz?.ne ?? new URL(s.adres).hostname), s.bagli ? h('p', { sinif: 'bagliSoz' }, 'Bağlı') : soz && h('p', { sinif: 'not' }, soz.gerek)),
      h('div', { sinif: 'bIs' }, !s.bagli && dugme('Bağla', () => void baslat(s.id, s.ad, bilgi).then(() => yardimci.al()).catch(() => undefined), 'orta', { 'aria-label': `${s.ad} hesabını bağla` }), (s.bagli || s.ozel) && dugme(s.ozel ? 'Kaldır' : 'Bağlantıyı kes', () => yap(api.kes(s.id), s.ozel ? `${s.ad} listeden kalktı.` : `${s.ad} bağlantısı kesildi.`), 'sade', { 'aria-label': `${s.ad}: ${s.ozel ? 'kaldır' : 'bağlantıyı kes'}` })));
  }
  function ekle(): void {
    let ad = '', adres = ''; const b2 = duyuru(); pencere('Başka servis ekle', (kapat) => [h('div', { sinif: 'kat servisEkle' }, h('p', {}, 'Servisin yardım sayfasında "MCP" sözünü ara, oradaki adresi buraya yapıştır. Yalnız güvendiğin bir servisi ekle.'), alan('Adı', { deger: '', enCok: 40, ornek: 'Resim servisim', degisti: (v) => { ad = v; } }), alan('Adresi', { deger: '', enCok: 300, ornek: 'https://…', degisti: (v) => { adres = v; } }), b2.yer, dugme('Ekle', () => { api.servisEkle(ad, adres).then(async () => { await yardimci.al(); kapat(); bilgi.yaz(`${ad.trim()} listeye eklendi. Şimdi "Bağla"ya bas.`); }, b2.hata); }, 'ana'))]);
  }
  /** Kişi bir şey seçerken liste yeniden çizilmez; yalnız gösterilen bilgi değiştiyse çizilir. */
  let iz = ''; function ciz(): void {
    const y = JSON.stringify([yardimci.chatgpt, yardimci.servisler, yardimci.tarayici, yardimci.sistem]); if (yer.hidden || y === iz) return; iz = y; const acik = govde.contains(document.activeElement);
    govde.replaceChildren(chatgpt(), h('h2', {}, 'İsteğe bağlı servisler'), h('p', {}, 'Kredi harcamadan önce sana sorulur.'), h('ul', { sinif: 'bListe' }, ...yardimci.servisler.map(satir)), dugme('Başka servis ekle', ekle, 'sade')); if (acik) yer.querySelector('h1')!.focus({ preventScroll: true });
  }
  yardimci.addEventListener('degisti', ciz); yardimci.addEventListener('baglanti', (e) => { const { id, hata } = (e as CustomEvent<BaglantiHaberi>).detail; if (yer.hidden) return; if (hata) bilgi.hata(haberHatasi(hata)); else bilgi.yaz(id === 'chatgpt' ? 'ChatGPT bağlandı. "Sohbeti aç"a bas ve videonu anlat.' : `${yardimci.servisler.find((s) => s.id === id)?.ad ?? 'Servis'} bağlandı. Sohbette istemen yeter.`); });
  return { yer, acik: () => !yer.hidden, tazele: ciz, kapat: () => { yer.hidden = true; }, ac: () => { if (!yer.hidden) return; yer.hidden = false; iz = ''; bilgi.yaz(null); ciz(); yer.querySelector('h1')!.focus({ preventScroll: true }); yardimci.al().catch(bilgi.hata); } };
}
