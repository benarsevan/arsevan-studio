/** Yardımcıyla sohbet. Kâğıdın üstünde durur; karakter ve video yandaki büyük ekranda görünmeye devam eder. Telefonda bütün ekranı alır. */
import { api } from '../api.ts';
import { cerceveli } from '../cerceve.ts';
import { dosyaSec, dugme, h } from '../dom.ts';
import { ArsHata, hataKoduMu } from '../hatalar.ts';
import { type Mesaj, yardimci } from '../yardimci.ts';
import { chatgptDugmesi, disBaglanti, KULLANIM, modelSecici } from './baglantilar.ts';
import { duyuru, hataKutusu } from './ortak.ts';
import { cizgi, servisSimgesi } from './simge.ts';

const EK_TURU = '.png,.jpg,.jpeg,.webp,.mp3,.m4a,.wav,.ogg,.opus,.aac,.flac,.txt,.md', BASLANGIC = ['Başımdan geçen bir olayı anlatmak istiyorum', 'Ürünümü tanıtan bir video istiyorum', 'Bana komik bir fikir öner'];
const dosyaAdi = (yol: string) => yol.split('/').at(-1)!, resimMi = (yol: string) => /\.(?:png|jpe?g|webp)$/i.test(yol), resim = (yol: string, an: number, alt: string) => h('img', { src: `/api/yardimci/resim?yol=${encodeURIComponent(yol)}&an=${an}`, alt });
export interface SohbetSayfasi { yer: HTMLElement; acik: () => boolean; /** ilk: hemen gönderilecek mesaj */ ac: (ilk?: string) => void; kapat: () => void }

export function sohbetKur(b: { /** sohbet açıldı veya kapandı */ degisti: () => void; /** kişinin kayıtlı karakteri varsa adı */ karakter: () => string }): SohbetSayfasi {
  const bilgi = duyuru(), liste = h('div', { sinif: 'ySohbet', role: 'log', 'aria-label': 'Sohbet', tabindex: 0 }), hal = h('p', { sinif: 'yHal', role: 'status' }), ekYeri = h('div', { sinif: 'yEkler' }), model = modelSecici(bilgi.hata), alt = h('div', { sinif: 'yPlan not' }, model.yer, h('p', {}, 'ChatGPT planın kullanılıyor. ', disBaglanti('Kullanımı yönet', KULLANIM)));
  const kutu = h('textarea', { rows: 1, 'aria-label': 'Yardımcına yaz', placeholder: 'Buraya yaz', maxlength: 20_000, oninput: () => boyla(), onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); gonder(); } } });
  const yolla = h('button', { type: 'button', sinif: 'dugme yYolla', 'aria-label': 'Gönder', onclick: () => gonder() }, cizgi('yolla')), dur = h('button', { type: 'button', sinif: 'dugme yYolla', 'aria-label': 'Durdur', hidden: true, onclick: () => { api.sohbetIsi('dur').catch(bilgi.hata); } }, cizgi('dur')), ek = dosyaSec('', EK_TURU, (l) => void dosyaKoy(l), 'yEk', true); ek.append(cizgi('ek'), h('span', { sinif: 'gizli' }, 'Dosya ekle'));
  const yaz = cerceveli(h('div', { sinif: 'yYaz kutu' }, ek, kutu, dur, yolla), 3), form = h('div', { sinif: 'yAlt' }, bilgi.yer, ekYeri, yaz, alt), yeni = dugme('Yeni sohbet', () => { api.sohbetIsi('sifirla').then(() => { sonNo = -1; kutu.focus(); }, bilgi.hata); }, 'sade');
  const yer = h('section', { sinif: 'yardimci', 'aria-labelledby': 'yBaslik', hidden: true }, h('header', {}, h('h1', { id: 'yBaslik', tabindex: -1 }, 'Yardımcın'), h('div', { sinif: 'sira' }, yeni, dugme('Sohbeti kapat', () => kapat(), 'sade'))), liste, hal, form); let ekler: string[] = [], yukleniyor = 0, sonNo = -1;
  const boyla = () => { kutu.style.height = 'auto'; kutu.style.height = `${Math.min(kutu.scrollHeight, innerHeight * .24)}px`; };

  async function dosyaKoy(l: File[]): Promise<void> { yukleniyor++; bilgi.yaz('Dosyan ekleniyor.'); try { for (const f of l.slice(0, 10 - ekler.length)) ekler.push((await api.sohbetDosyasi(f.name, f)).yol); bilgi.yaz(null); } catch (x) { bilgi.hata(x); } finally { yukleniyor--; ekCiz(); kutu.focus(); } }
  function ekCiz(): void { ekYeri.replaceChildren(...ekler.map((y) => cerceveli(h('span', { sinif: 'yDosya' }, cizgi(resimMi(y) ? 'resim' : 'ses'), dosyaAdi(y), dugme('Çıkar', () => { ekler = ekler.filter((x) => x !== y); ekCiz(); }, 'sade', { 'aria-label': `${dosyaAdi(y)} dosyasını çıkar` })), 2))); }
  function gonder(metin = kutu.value): void { const m = metin.trim(); if (yardimci.calisiyor || yukleniyor || (!m && !ekler.length)) return; const giden = ekler; bilgiyiKaldir(); yardimci.calisiyor = true; bilgi.yaz(null); ciz(); api.sohbeteYaz(m, giden).then(() => { if (kutu.value.trim() === m) { kutu.value = ''; boyla(); } ekler = []; ekCiz(); }, (x: unknown) => { yardimci.calisiyor = false; ciz(); bilgi.hata(x); }); }

  /** Kredi veya hesapla ilgili iş kişinin iznini bekler. */
  function onay(m: Extract<Mesaj, { tur: 'onay' }>): HTMLElement {
    const id = yardimci.servisler.find((s) => s.ad === m.servis)?.id ?? '', cevapla = (evet: boolean) => { for (const d of kart.querySelectorAll('button')) d.disabled = true; api.onayla(m.no, evet).catch(bilgi.hata); }, bilgiler = h('dl', {}, ...m.ayrinti.flatMap(([a, v]) => [h('dt', {}, a), h('dd', {}, v)]));
    if (m.hal !== 'bekliyor') return h('p', { sinif: 'yNot' }, m.hal === 'evet' ? `${m.servis}: izin verdin.` : `${m.servis}: izin vermedin, yapılmadı.`);
    const kart: HTMLElement = cerceveli(h('div', { sinif: 'yOnay', role: 'group', 'aria-label': `${m.servis} için onay` }, servisSimgesi(id, m.servis), h('div', { sinif: 'kat' }, h('strong', {}, `${m.servis} çalışsın mı?`), h('p', {}, `İş: ${m.is}. ${m.servis} hesabından kredi harcayabilir.`), m.ayrinti.length ? h('div', { sinif: 'yGiden' }, h('p', { sinif: 'not' }, `${m.servis} servisine gidecek bilgi:`), bilgiler) : null, h('div', { sinif: 'sira' }, dugme('Evet, yap', () => cevapla(true), 'orta evet'), dugme('Hayır', () => cevapla(false), 'sade')))), 3); return kart;
  }
  function mesaj(m: Mesaj): HTMLElement | null {
    switch (m.tur) {
      case 'kisi': return cerceveli(h('div', { sinif: 'yKisi' }, m.metin && h('p', {}, m.metin), ...m.ekler.map((y) => (resimMi(y) ? resim(y, m.no, dosyaAdi(y)) : h('p', { sinif: 'yDosyaAdi' }, cizgi('ses'), dosyaAdi(y))))), 2.5);
      case 'yardimci': return h('div', { sinif: 'ySoz' }, ...m.metin.split(/\n{2,}/).filter((x) => x.trim()).map((x) => h('p', {}, x.trim())));
      case 'resim': { const r = resim(m.yol, m.an, 'Yardımcının gösterdiği çizim'); r.addEventListener('load', dibe); return h('div', { sinif: 'yResim' }, r); }
      case 'soru': return m.cevap ? null : h('div', { sinif: 'ySecenek', role: 'group', 'aria-label': 'Cevapların' }, ...m.secenekler.map((s) => dugme(s, () => gonder(s), 'orta')));
      case 'onay': return onay(m); case 'dosya': return h('p', { sinif: 'yNot' }, cizgi(resimMi(m.yol) ? 'resim' : 'ses'), `${dosyaAdi(m.yol)} videona hazır.`);
      case 'hata': { const e = new ArsHata(hataKoduMu(m.kod) ? m.kod : 'ARS-805', m.ayrinti), d = h('div', { sinif: 'kat' }, hataKutusu(e)); d.append(m.kod === 'ARS-801' || m.kod === 'ARS-803' ? chatgptDugmesi(bilgi) : m.kod === 'ARS-804' ? disBaglanti('Kullanımı yönet', KULLANIM, 'ana') : '', dugme('Yeniden dene', () => { api.sohbetIsi('yeniden').catch(bilgi.hata); }, 'orta')); return d; }
    }
  }
  let dipte = true; const dibe = () => { liste.scrollTop = liste.scrollHeight; }; liste.addEventListener('scroll', () => { dipte = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 60; }); new ResizeObserver(() => { if (dipte) dibe(); }).observe(liste);
  /** ChatGPT planının kullanıldığını bir kez söyler; kişi "Tamam"a basınca veya yazınca kalkar. */
  const bilgiyiKaldir = () => { if (!yardimci.chatgpt.bilgi) return; liste.querySelector('.yIlk')?.remove(); yardimci.chatgpt.bilgi = false; api.bilgiGoruldu().catch(bilgi.hata); };
  /** Değişmeyen mesaj yeniden çizilmez; açık ayrıntı ve klavye yeri kaybolmaz. Kişi yukarıda eski bir şeyi okuyorsa liste aşağı kaymaz. */
  const cizilen = new Map<number, { iz: string; yer: HTMLElement | null }>();
  function ciz(): void {
    if (yer.hidden) return; const { mesajlar: l, calisiyor, chatgpt: c } = yardimci, kalsin = dipte, kisiYazdi = l.at(-1)?.tur === 'kisi' && l.at(-1)!.no !== sonNo; sonNo = l.at(-1)?.no ?? -1;
    const varolan = new Set(l.map((m) => m.no)); for (const [no, x] of cizilen) if (!varolan.has(no)) { x.yer?.remove(); cizilen.delete(no); }
    liste.querySelector('.yBos')?.remove(); let once: HTMLElement | null = null; for (const m of l) { const iz = JSON.stringify(m), e = cizilen.get(m.no); let y = e?.yer ?? null; if (e?.iz !== iz) { y = mesaj(m); if (e?.yer) { if (y) e.yer.replaceWith(y); else e.yer.remove(); } else if (y) { if (once) once.after(y); else liste.prepend(y); } cizilen.set(m.no, { iz, yer: y }); } if (y) once = y; }
    if (!l.length) { const k = b.karakter(); liste.append(h('div', { sinif: 'yBos kat' }, h('p', { sinif: 'buyuk' }, 'Nasıl bir video yapalım?'), h('p', {}, 'Aklındakini aşağıya yaz. Karakterini birlikte seçeriz, metnini yazarım, sahnelerini çizerim. Sesini sen kaydedersin.'), h('div', { sinif: 'ySecenek' }, ...[...(k ? [`${k} ile yeni bir video yapalım`] : []), ...BASLANGIC].map((s) => dugme(s, () => gonder(s), 'orta'))))); }
    if (c.bilgi && !liste.querySelector('.yIlk')) liste.prepend(h('div', { sinif: 'uyari bilgi yIlk' }, h('span', {}, 'Buradaki işler ChatGPT planından kullanır. Ne kadar kullandığını ChatGPT ayarlarında görürsün.'), dugme('Tamam', bilgiyiKaldir, 'sade')));
    if (!c.bagli && !liste.querySelector('.yBagla') && !l.some((m) => m.tur === 'hata')) liste.append(h('div', { sinif: 'kat yBagla' }, h('p', {}, 'Devam etmek için ChatGPT hesabına bağlan.'), chatgptDugmesi(bilgi))); else if (c.bagli) liste.querySelector('.yBagla')?.remove();
    hal.textContent = calisiyor ? `${yardimci.is || 'Düşünüyor'}…` : ''; hal.classList.toggle('bekler', l.some((m) => m.tur === 'onay' && m.hal === 'bekliyor')); dur.hidden = !calisiyor; yolla.hidden = calisiyor; form.hidden = !c.bagli && !l.length; alt.hidden = !c.bagli; model.ciz(calisiyor); yeni.hidden = !l.length || calisiyor; for (const d of liste.querySelectorAll<HTMLButtonElement>('.ySecenek button')) d.disabled = calisiyor; if (kalsin || kisiYazdi) dibe();
  }
  yardimci.addEventListener('degisti', ciz); yardimci.addEventListener('baglanti', () => { if (!yer.hidden && yardimci.chatgpt.bagli) bilgi.yaz(null); });
  function kapat(): void { if (yer.hidden) return; yer.hidden = true; b.degisti(); }
  return { yer, acik: () => !yer.hidden, kapat, ac: (ilk) => { if (yer.hidden) { yer.hidden = false; b.degisti(); ciz(); dibe(); kutu.focus({ preventScroll: true }); } if (ilk) gonder(ilk); } };
}
