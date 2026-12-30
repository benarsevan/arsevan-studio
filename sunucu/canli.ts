/**
 * Açık sekmelere haber verir ve ikinci sekme açılmasını önler. Her sekme bir bağlantıyı açık tutar; sunucu değişikliği oradan söyler, sayfa sormaz.
 * Komutların görünmeyen sayfası buraya bağlanmaz, bu yüzden açık sekme sayılmaz.
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import type { SohbetHaberi } from './yardimci/tur.ts';

/** degisti: komut bu videoyu kaydetti. ac: kişi bu videoyu görsün. video: yeni video hazır. */
export interface Degisim { taslak: string; guncel: string }
export type Haber = { tur: 'merhaba'; /** derlenen sayfanın kimliği; değiştiyse açık sekme kendini yeniler */ surum: string; son: Degisim | null } | ({ tur: 'degisti' } & Degisim) | { tur: 'ac' | 'video'; taslak: string } | { tur: 'goster' } | { tur: 'birak' } | { /** karakter listesi değişti */ tur: 'karakter' } | { /** klasöre çizim geldi; sayfa sıradaki adımı yeniden sorar */ tur: 'adim' } | { /** yapay zekâ bir komut yazdı, demek ki bu klasörde çalışıyor */ tur: 'ajan' } | { /** bir hesap bağlandı, bağlanamadı veya ayrıldı */ tur: 'baglanti'; id: string; hata?: { kod: string; ayrinti: string } } | ({ /** programın içindeki sohbet */ tur: 'sohbet' } & SohbetHaberi);
/** Sayfaya giden haber. onde: başka videoya geçecek sekme bu; öbürleri yalnız gösterdiği videoyu tazeler. */
export type SayfaHaberi = Haber & { onde: boolean };

/** Kopan sekmenin geri dönmesi için beklenen süre (ms): sayfa yenilenirken veya bilgisayar uyanırken bağlantı kısa süre yoktur. */
const DONUS = 5000, /** Program yeniden açılınca eski sekmenin bağlanması */ ACILIS = 5000, /** Yeni açılan tarayıcının sayfayı getirmesi */ GELIS = 15_000;
/** Tarayıcı bir adrese en çok 6 bağlantı açar. Her sekme birini tuttuğu için eski sekmeler bırakılır, yoksa sayfa donar. */
const EN_COK = 3;

export class Canli {
  private sayfalar = new Map<string, ServerResponse>(); private donus = 0; private bekleyen = new Set<() => void>(); private son: Degisim | null = null; private iz: string; readonly surum: string;
  /** iz: sekme açıkken duran dosya. Program sekmeden önce kapandıysa dosya kalır, sonraki açılış o sekmeyi bekler. */
  constructor(iz: string, surum = '') { this.iz = iz; this.surum = surum; if (existsSync(iz)) this.donus = Date.now() + ACILIS; }
  get acik() { return this.sayfalar.size > 0; }

  baglan(sekme: string, y: ServerResponse): void {
    y.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' }); y.write('retry: 1000\n\n');
    this.sayfalar.get(sekme)?.end(); this.sayfalar.delete(sekme); this.sayfalar.set(sekme, y); this.izle(true);
    for (const [ad, eski] of [...this.sayfalar].slice(0, -EN_COK)) { this.gonder(eski, { tur: 'birak', onde: false }); this.sayfalar.delete(ad); }
    y.on('close', () => { if (this.sayfalar.get(sekme) !== y) return; this.sayfalar.delete(sekme); if (this.acik) return; this.donus = Date.now() + DONUS; this.izle(false); });
    this.gonder(y, { tur: 'merhaba', surum: this.surum, son: this.son, onde: true }); for (const r of [...this.bekleyen]) r();
  }
  private gonder(y: ServerResponse, h: SayfaHaberi) { y.write(`data: ${JSON.stringify(h)}\n\n`); }
  private izle(acik: boolean) { try { if (acik) { mkdirSync(dirname(this.iz), { recursive: true }); writeFileSync(this.iz, ''); } else rmSync(this.iz, { force: true }); } catch { /* iz yazılamazsa yalnız yeniden açılışta ikinci sekme açılabilir */ } }
  yolla(h: Haber): void { if (h.tur === 'degisti') this.son = { taslak: h.taslak, guncel: h.guncel }; const son = [...this.sayfalar.keys()].at(-1); for (const [ad, y] of this.sayfalar) this.gonder(y, { ...h, onde: ad === son }); }

  /** Açık sekme var mı. Yeni kopmuş veya yolda olan sekme beklenir. gelecek: sekme yoksa soran hemen açacak; açılana kadar gelen ikinci istek yeni sekme açmaz. */
  async acikMi(gelecek = false): Promise<boolean> {
    while (!this.acik) { const kalan = this.donus - Date.now(); if (kalan <= 0) break; await new Promise<void>((r) => { const bitir = () => { clearTimeout(z); this.bekleyen.delete(bitir); r(); }, z = setTimeout(bitir, kalan); this.bekleyen.add(bitir); }); }
    if (this.acik) return true; if (gelecek) this.donus = Date.now() + GELIS; return false;
  }
}
