/** Sayfanın üstü: yeni sürüm haberi, Videom, Karakterim, Videolarım ve Bağlantılar sekmeleri, altında "Sıradaki adım" kutusu. Yüksekliğini --ust ile bildirir; oda, kâğıt ve sayfalar altından başlar. */
import { baglanti, h } from '../dom.ts';

/** Yeni sürüme geçmenin adımları bu sayfadadır. */
export const GUNCELLEME_ADRESI = 'https://arsevan.studio/indir#guncelle';

export const SEKMELER = { videom: 'Videom', karakterim: 'Karakterim', videolarim: 'Videolarım', baglantilar: 'Bağlantılar' } as const; export type SekmeAdi = keyof typeof SEKMELER;
/** Videom dışındaki sekmelerin sayfası. */
export interface Sayfa { yer: HTMLElement; ac: () => void; kapat: () => void; acik: () => boolean; /** gösterdiği liste değişmiş olabilir */ tazele: () => void }

export function ustKur(kutu: HTMLElement, git: (s: SekmeAdi) => void, boyDegisti: () => void): { yer: HTMLElement; yaz: (acik: SekmeAdi) => void; /** yeni sürüm yoksa null */ surum: (yeni: string | null) => void } {
  const l = (Object.keys(SEKMELER) as SekmeAdi[]).map((ad) => [ad, h('button', { type: 'button', onclick: () => git(ad) }, SEKMELER[ad])] as const), nav = h('nav', { 'aria-label': 'Sayfalar' }, ...l.map(([, d]) => d)), yer = h('div', { sinif: 'ust' }, nav, kutu); let boy = -1;
  new ResizeObserver(() => { const y = yer.offsetHeight; if (y === boy) return; boy = y; document.documentElement.style.setProperty('--ust', `${y}px`); boyDegisti(); }).observe(yer);
  return { yer, surum: (yeni) => { nav.querySelector('.yeniSurum')?.remove(); if (yeni) nav.append(baglanti(`Yeni sürüm çıktı: ${yeni}`, GUNCELLEME_ADRESI, 'sade yeniSurum', { target: '_blank', rel: 'noopener noreferrer' })); }, yaz: (acik) => { for (const [ad, d] of l) if (ad === acik) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current'); } };
}
