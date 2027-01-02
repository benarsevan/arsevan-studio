/** Programın içindeki yardımcının sayfadaki hâli: ChatGPT bağlı mı, sohbet açık mı, ne yazıldı. Ekranlar buradan okur, "yardimci" olayıyla yenilenir. */
import type { ChatgptDurumu } from '../sunucu/baglanti/chatgpt.ts';
import type { ServisDurumu } from '../sunucu/baglanti/servisler.ts';
import type { Mesaj, SohbetHaberi } from '../sunucu/yardimci/tur.ts';
import { api } from './api.ts';
import { ArsHata, hataKoduMu } from './hatalar.ts';
export type { ChatgptDurumu, Mesaj, ServisDurumu };

export interface BaglantiHaberi { id: string; hata?: { kod: string; ayrinti: string } }
class Yardimci extends EventTarget {
  chatgpt: ChatgptDurumu = { bagli: false, izinsiz: false, eposta: '', surumler: [], surum: '', bilgi: false }; servisler: ServisDurumu[] = []; mesajlar: Mesaj[] = []; calisiyor = false; is = ''; /** programın çalıştığı sistem (process.platform); sunucudan gelene kadar Windows sayılır */ sistem = 'win32'; /** görünmeyen sayfayı açacak tarayıcı kurulu mu; sunucu söylemediyse var sayılır */ tarayici = true;
  /** Bağlantıları ve sohbeti sunucudan alır. */
  async al(): Promise<void> { const [b, s] = await Promise.all([api.baglantilar(), api.sohbet()]); this.chatgpt = b.chatgpt; this.servisler = b.servisler; this.sistem = b.sistem; this.tarayici = b.tarayici !== false; this.mesajlar = s.mesajlar; this.calisiyor = s.calisiyor; this.is = s.is; this.duyur(); }
  private async sohbetiAl(): Promise<void> { const s = await api.sohbet(); this.mesajlar = s.mesajlar; this.calisiyor = s.calisiyor; this.is = s.is; this.duyur(); }
  geldi(h: SohbetHaberi): void {
    this.calisiyor = h.calisiyor; this.is = h.is; if (h.sifir) { void this.sohbetiAl().catch(() => undefined); return; }
    if (h.mesaj) { const { mesaj: m } = h, i = this.mesajlar.findIndex((x) => x.no === m.no); if (i < 0) this.mesajlar.push(m); else this.mesajlar[i] = m; } this.duyur();
  }
  /** Bir giriş bitti. Pencereler sonucu "baglanti" olayından öğrenir. */
  async baglandi(h: BaglantiHaberi): Promise<void> { await this.al().catch(() => undefined); this.dispatchEvent(new CustomEvent<BaglantiHaberi>('baglanti', { detail: h })); }
  duyur(): void { this.dispatchEvent(new Event('degisti')); }
}
export const yardimci = new Yardimci();
/** Tarayıcı yokken giriş düğmesinin üstünde duran söz; sunucu/ajan.ts içindeki çizim hatası gibi sisteme göre yazılır. */
export const tarayiciYokSozu = (sistem: string): string => (sistem === 'win32' ? 'Bilgisayarda Edge veya Chrome bulunamadı. Çizim için Microsoft Edge kur.' : 'Bilgisayarda Chrome, Edge, Chromium veya Firefox bulunamadı. Çizim için Google Chrome kur.');
export const haberHatasi = (h: NonNullable<BaglantiHaberi['hata']>): ArsHata => new ArsHata(hataKoduMu(h.kod) ? h.kod : 'ARS-802', h.ayrinti);
/** Girişi başlatır ve kişinin giriş yapacağı sayfayı yeni sekmede açar. Sekme, tarayıcı engellemesin diye tıklama anında açılır. Döner: açılamadıysa kişinin basacağı adres, yoksa boş. */
export async function girisAc(id: string): Promise<string> {
  const w = open('about:blank', '_blank'); if (w) w.opener = null; try { const { adres } = await api.bagla(id); if (!adres) { w?.close(); return ''; } if (!w) return adres; w.location.replace(adres); return ''; } catch (x) { w?.close(); throw x; }
}
