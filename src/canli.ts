/** Canlı sayfa: komutlar bir şey değiştirince sunucu haber verir, açık sekme kendisi yenilenir. Kişi bir iş yapıyorsa araya girmez, yazdığı kalır. */
import type { SayfaHaberi } from '../sunucu/canli.ts';
import { api, SEKME } from './api.ts';
import { dugme, h } from './dom.ts';
import type { Durum } from './durum.ts';
import type { Proje } from './ortak.ts';
import type { SohbetHaberi } from '../sunucu/yardimci/tur.ts';
import type { BaglantiHaberi } from './yardimci.ts';

export interface CanliSayfa {
  d: Durum; ekran: () => number; /** ses kaydı, video yapımı, oynatma veya açık pencere sürüyor */ mesgul: () => boolean;
  /** başka videoya geçer; ekran verilmezse videonun kaldığı ekran */ ac: (p: Proje, ekran?: number) => Promise<void>; /** aynı videonun o ekranını yeniden çizer */ ciz: (ekran: number) => void;
  /** yardımcı bu videoyu göstermek istiyor; üstteki "Karakterim" sayfası kapanır */ one: () => void; /** karakter listesi değişti */ karakter: () => void; /** yapay zekâ klasörde bir komut çalıştırdı */ ajan: () => void; /** açık videoyu değiştirdi */ yardimci: () => void; /** sıradaki adım değişmiş olabilir */ adim: () => void; /** yapay zekâ kişiyi bu ekrana çağırdı */ cagirdi: (ekran: number) => void; /** programın içindeki sohbetten haber */ sohbet: (v: SohbetHaberi) => void; /** bir hesap bağlandı veya bağlanamadı */ baglanti: (v: BaglantiHaberi) => void;
  /** diskteki yeni videoyu getirir */ video: (taslak: string) => Promise<void>; /** kâğıdın üstündeki tek satırlık haber; boşsa kalkar */ yaz: (...x: Node[]) => void;
}
interface Is { ac: boolean; video: boolean; onde: boolean }
const AD = 'Arsevan Studio', KOPUK = 4000, YAZIYOR = 30_000;
/** Komutların değiştirdiği yerin ekranı; ekranda görünmeyen değişiklikte null. */
export function degisenEkran(eski: Proje, yeni: Proje): number | null {
  const fark = (al: (p: Proje) => unknown) => JSON.stringify(al(eski)) !== JSON.stringify(al(yeni)), sesli = yeni.sahneler.some((s) => s.ses);
  if (sesli && fark((p) => [p.cekimler, p.kurgu, p.sahneler.map((s) => s.duzen)])) return 3; if (fark((p) => p.sahneler.map((s) => [s.anlati, s.ses]))) return 2; if (fark((p) => p.tarz)) return 1; return fark((p) => [p.cizim, p.karakter, p.mizac]) ? 0 : null;
}

export function canliKur(o: CanliSayfa): { /** kişi bu videodan kendisi ayrıldı; komutlar onu sürdürse de sayfa geri dönmez */ ayrildi: (taslak: string) => void; /** bu videonun alınmayı bekleyen yeni hâli var */ bekliyor: (taslak: string) => boolean } {
  const isler = new Map<string, Is>(), istemedi = new Set<string>(); let suruyor = false, sayac: number | undefined, surum = '', yenile = false, son = '', sonYazi = -1e9, kopuk: number | undefined;
  addEventListener('input', () => { sonYazi = performance.now(); }, true);
  const yaziyor = () => { const a = document.activeElement; return document.hasFocus() && !a?.closest('.yardimci') && !!a?.matches('textarea, input:not([type=radio],[type=checkbox],[type=range])') && performance.now() - sonYazi < YAZIYOR; };
  const belli = (soz: string) => { if (document.hidden) document.title = `${soz}: ${AD}`; }; document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = AD; });
  /** Kişi yazarken ekran değişmez; geçişi kendisi seçer. */
  const sor = (gec: () => void | Promise<void>) => o.yaz(h('span', {}, 'Yapay zekâ yardımcın yeni bir şey hazırladı.'), dugme('Göster', () => { o.yaz(); void gec(); }, 'sade'));

  async function uygula(taslak: string, x: Is): Promise<void> {
    if (x.onde && (x.ac || x.video)) o.one();
    const p = o.d.proje, y = await api.ac(taslak); if (o.d.proje !== p) { olsun(taslak, x); return; } if (x.ac && x.onde) o.cagirdi(y.adim);
    if (taslak !== p.id) { if (!x.onde) return; const gec = () => o.ac(y, x.video ? 3 : undefined); belli('Yeni'); if (yaziyor() || (!x.ac && istemedi.has(taslak))) { sor(async () => o.ac(await api.ac(taslak), x.video ? 3 : undefined)); return; } istemedi.delete(taslak); o.yaz(); await gec(); return; }
    const eski = structuredClone(p), yeni = y.guncel !== p.guncel; if (yeni) await o.d.birles(y); if (x.video) await o.video(taslak); if (!yeni && !x.video && !x.ac) return;
    const hedef = x.ac ? y.adim : x.video ? 3 : degisenEkran(eski, y), simdi = o.ekran(); belli('Yeni'); if (hedef === null || hedef === simdi || !x.onde) { o.ciz(simdi); return; }
    if (yaziyor()) { o.ciz(simdi); sor(() => o.ciz(hedef)); return; } o.yaz(); o.ciz(hedef);
  }
  async function isle(): Promise<void> {
    if (suruyor) return; suruyor = true;
    try {
      while (isler.size || yenile) {
        if (o.mesgul()) { sayac ??= window.setTimeout(() => { sayac = undefined; void isle(); }, 400); return; }   // yalnız bekleyen iş varken, sayfanın içinde
        if (yenile) { yenile = false; await o.d.hemenKaydet(); if (!o.d.riskli) { location.reload(); return; } continue; }
        const taslak = isler.has(o.d.proje.id) ? o.d.proje.id : [...isler.keys()].at(-1)!, x = isler.get(taslak)!; isler.delete(taslak); await uygula(taslak, x).catch((e: unknown) => console.error(e));
      }
    } finally { suruyor = false; }
  }
  function olsun(taslak: string, x: Is) { const e = isler.get(taslak); isler.delete(taslak); isler.set(taslak, { ac: x.ac || !!e?.ac, video: x.video || !!e?.video, onde: x.onde }); void isle(); }

  function haber(v: SayfaHaberi) {
    if (v.tur === 'sohbet') { o.sohbet(v); return; } if (v.tur === 'baglanti') { if (v.onde || !v.hata) o.baglanti(v); return; }
    if ('taslak' in v && v.taslak === o.d.proje.id) o.yardimci(); if (v.tur !== 'goster') o.adim();
    if (v.tur === 'merhaba') { if (surum && surum !== v.surum) { yenile = true; void isle(); } const ilk = !surum && !son; surum = v.surum; const s = v.son; if (s && !ilk && s.guncel > son) olsun(s.taslak, { ac: false, video: false, onde: v.onde }); son = s?.guncel ?? (son || '0'); }   // bağlantı kopukken kaçan haber
    else if (v.tur === 'degisti') { son = v.guncel; olsun(v.taslak, { ac: false, video: false, onde: v.onde }); } else if (v.tur === 'ac' || v.tur === 'video') olsun(v.taslak, { ac: v.tur === 'ac', video: v.tur === 'video', onde: v.onde }); else if (v.tur === 'karakter') o.karakter(); else if (v.tur === 'ajan') o.ajan(); else if (v.tur === 'goster' && v.onde) belli('Burada');
  }
  /** Program kapandıysa veya bu adrese başka bir program geldiyse kişi ne yapacağını görür. */
  async function kopukSoyle() {
    const baska = await fetch('/api/durum').then((y) => y.json()).then((y: { uygulama?: string }) => y.uygulama !== 'arsevan-studio', (e: unknown) => e instanceof SyntaxError); if (kopuk === undefined) return;
    o.yaz(h('span', { sinif: 'kopuk' }, baska ? 'Arsevan Studio artık başka bir sekmede açık. Bu sekmeyi kapat, oradan devam et.' : 'Program kapalı. Arsevan-Studio dosyasına çift tıkla, bu sayfa kendiliğinden devam eder. Yeni bir sekme açılırsa bunu kapat.')); kopuk = window.setTimeout(() => void kopukSoyle(), KOPUK);
  }
  (function bagla() {
    const e = new EventSource(`/api/canli?sekme=${SEKME}`);
    e.onopen = () => { if (kopuk === undefined) return; clearTimeout(kopuk); kopuk = undefined; if (document.querySelector('.kopuk')) o.yaz(); };
    e.onmessage = (m: MessageEvent<string>) => { const v = JSON.parse(m.data) as SayfaHaberi; if (v.tur !== 'birak') { haber(v); return; } e.close(); o.yaz(h('span', {}, 'Arsevan Studio başka sekmelerde de açık. Bu sekme artık kendiliğinden yenilenmez.'), dugme('Buradan devam et', () => location.reload(), 'sade')); };
    e.onerror = () => { kopuk ??= window.setTimeout(() => void kopukSoyle(), KOPUK); if (e.readyState === EventSource.CLOSED) window.setTimeout(bagla, 1000); };
  })();
  return { ayrildi: (taslak) => { if (taslak) istemedi.add(taslak); }, bekliyor: (taslak) => isler.has(taslak) };
}
