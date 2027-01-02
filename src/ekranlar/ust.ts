/** Sayfanın üstü: yeni sürüm haberi, Videom, Karakterim, Videolarım ve Bağlantılar sekmeleri, altında "Sıradaki adım" kutusu. Yüksekliğini --ust ile bildirir; oda, kâğıt ve sayfalar altından başlar. */
import { h } from '../dom.ts';

export const SEKMELER = { videom: 'Videom', karakterim: 'Karakterim', videolarim: 'Videolarım', baglantilar: 'Bağlantılar' } as const; export type SekmeAdi = keyof typeof SEKMELER;
/** Videom dışındaki sekmelerin sayfası. */
export interface Sayfa { yer: HTMLElement; ac: () => void; kapat: () => void; acik: () => boolean; /** gösterdiği liste değişmiş olabilir */ tazele: () => void }

export function ustKur(kutu: HTMLElement, /** yeni sürüm haberi */ surum: HTMLElement, git: (s: SekmeAdi) => void, boyDegisti: () => void): { yer: HTMLElement; yaz: (acik: SekmeAdi) => void } {
  const l = (Object.keys(SEKMELER) as SekmeAdi[]).map((ad) => [ad, h('button', { type: 'button', onclick: () => git(ad) }, SEKMELER[ad])] as const), nav = h('nav', { 'aria-label': 'Sayfalar' }, ...l.map(([, d]) => d), surum), yer = h('div', { sinif: 'ust' }, nav, kutu); let boy = -1;
  new ResizeObserver(() => { const y = yer.offsetHeight; if (y === boy) return; boy = y; document.documentElement.style.setProperty('--ust', `${y}px`); boyDegisti(); }).observe(yer);
  return { yer, yaz: (acik) => { for (const [ad, d] of l) if (ad === acik) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current'); } };
}
