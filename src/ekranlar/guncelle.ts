/** Üst satırdaki yeni sürüm haberi. Program kendini güncelleyebiliyorsa tek düğme indirir, kurar ve sayfayı yeni sürümle açar. Güncelleyemiyorsa haber, sitedeki adımlara götürür. */
import { api, type SurumDurumu } from '../api.ts';
import { baglanti, dugme, h } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';

/** Yeni sürüme elle geçmenin adımları bu sayfadadır. */
export const GUNCELLEME_ADRESI = 'https://arsevan.studio/indir#guncelle';
const NOTLAR = (surum: string) => `https://github.com/benarsevan/arsevan-studio/releases/tag/v${surum}`, DISARI = { target: '_blank', rel: 'noopener noreferrer' };
/** Kurulan sürümün numarası; sayfa yenilenince sonucu söylemek için sekmede durur. */
const ISARET = 'arsevan-guncelleme', bekle = (ms: number) => new Promise((r) => { setTimeout(r, ms); });

/** mesgul: kayıt, video yapımı veya yazı sürüyor. sakla: yapılanları diske yazar, yazılamadıysa false döner. */
export function guncelleKur(o: { mesgul: () => boolean; sakla: () => Promise<boolean>; /** null eski hatayı kaldırır */ hata: (x: unknown) => void }): { yer: HTMLElement; bak: () => Promise<void> } {
  const yer = h('div', { sinif: 'yeniSurum', hidden: true }), koy = (...x: (HTMLElement | string)[]) => { yer.replaceChildren(...x); yer.hidden = !x.length; };
  const indir = (yazi: string) => koy(dugme(yazi, () => void indirKur().catch((x: unknown) => { o.hata(x); indir('Güncellemeyi yeniden dene'); }), 'sade'));
  async function indirKur(): Promise<void> {
    const soz = h('span', { role: 'status' }, 'Yeni sürüm iniyor'), yuzde = h('span', {}); koy(soz, yuzde); o.hata(null);
    for (let d = await api.surumIndir(); ; d = await api.surum()) { if (d.hata) throw new ArsHata(d.hata); if (d.hal === 'hazir') return kur(d, !o.mesgul()); yuzde.textContent = `, yüzde ${d.toplam ? Math.floor((d.inen / d.toplam) * 100) : 0}`; await bekle(500); }
  }
  /** simdi: kişinin süren işi yoksa hemen kurulur; varsa kişi bitince kendisi basar. */
  async function kur(d: SurumDurumu, simdi: boolean): Promise<void> {
    const sonra = () => koy(dugme('Yeni sürüm indi, şimdi kur', () => void kur(d, true), 'sade')); if (!simdi) { sonra(); return; }
    if (!(await o.sakla())) { sonra(); o.hata(new ArsHata('ARS-202')); return; } try { sessionStorage.setItem(ISARET, d.yeni!); await api.surumKur(); } catch (x) { sessionStorage.removeItem(ISARET); sonra(); o.hata(x); return; }
    const soz = h('p', { role: 'status' }, 'Program kapanıp kendiliğinden yeniden açılacak, bu sayfa da yenilenecek. Yaptıkların duruyor.'), p = h('dialog', { 'aria-labelledby': 'kurulum', oncancel: (e: Event) => e.preventDefault() }, h('header', {}, h('h2', { id: 'kurulum' }, 'Yeni sürüm kuruluyor')), soz); document.body.append(p); p.showModal();
    for (let i = 0; !(await api.yenidenAcildi()); i++) { if (i === 120) soz.textContent = 'Program açılmadı. Arsevan-Studio dosyasına çift tıkla, bu sayfa kendiliğinden yenilenir.'; await bekle(500); } location.reload();
  }
  return { yer, bak: async () => {
    const d = await api.surum(), kurulan = sessionStorage.getItem(ISARET); sessionStorage.removeItem(ISARET);
    if (kurulan === d.calisan) { koy(h('span', { role: 'status' }, `Program güncellendi, sürümün ${d.calisan}.`), baglanti('Neler değişti', NOTLAR(d.calisan), 'sade', DISARI)); return; } if (kurulan) o.hata(new ArsHata('ARS-903'));
    if (!d.yeni) return; if (d.kurar) indir('Yeni sürüm çıktı, güncelle'); else koy(baglanti(`Yeni sürüm çıktı: ${d.yeni}`, GUNCELLEME_ADRESI, 'sade', DISARI));
  } };
}
