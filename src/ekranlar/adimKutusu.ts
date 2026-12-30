/** Sayfanın üstündeki "Sıradaki adım" kutusu. Sekmelerin altında durur (ust.ts). */
import { type AdimDurumu, ADIMLAR, type AdimSozu, adimSozu } from '../adim.ts';
import { dugme, h } from '../dom.ts';
import { yaptirPenceresi } from './yaptir.ts';

export interface AdimKutusuBaglami { /** açık ekran; "Karakterim" açıkken null */ ekran: () => number | null; git: (ekran: number) => void; /** video şu an hazırlanıyor */ uretiliyor: () => boolean; /** kişi iki yoldan birini daha seçmedi veya yapılan işi kâğıtta görüyor; kutu beklemede kalır */ secimde: () => boolean; /** yapay zekâ çalışıyor; ne yaptığı yazar, yapıştıracak cümle çıkmaz */ bagli: () => boolean; /** kişi videosunu kendisi yapıyor; yapay zekâya yazılacak cümle çıkmaz */ kendi: () => boolean; /** bir bölümü kaydeden kişinin kaydetmediği bölümler */ kalan: () => number; /** ağız gösterme ekranı açık */ agizda: () => boolean; /** programın içindeki yardımcı kullanılabilir; yapıştırılacak cümle yerine düğme çıkar */ iceride: () => boolean; /** sohbet şu an ekranda */ sohbette: () => boolean; /** sohbeti açar; söz verilirse yollar */ sohbet: (soz?: string) => void }
export interface AdimKutusu { yer: HTMLElement; /** null: bilinmiyor, kutu kalkar */ yaz: (a: AdimDurumu | null) => void; /** açık ekran değişti */ tazele: () => void }

const HAZIRLANIYOR: AdimSozu = { no: ADIMLAR.length, baslik: 'Videon hazırlanıyor', soz: '', sorunlu: false, yaz: '', dugme: null };
export function adimKutusuKur(b: AdimKutusuBaglami): AdimKutusu {
  const soz = h('div', { sinif: 'aSoz', role: 'status' }), noktalar = h('span', { sinif: 'aNokta', 'aria-hidden': 'true' }, ...ADIMLAR.map(() => h('i'))), is = h('div', { sinif: 'aIs' }), yer = h('aside', { sinif: 'adimKutusu', 'aria-label': 'Sıradaki adım', hidden: true }, soz, is); let son: AdimDurumu | null = null, iz = '', kopyalandi: number | undefined;
  function kopya(yaz: string): HTMLElement[] {
    const cumle = h('q', {}, yaz), d = dugme('Kopyala', () => { navigator.clipboard.writeText(yaz).then(() => { yazi.data = 'Kopyalandı'; clearTimeout(kopyalandi); kopyalandi = window.setTimeout(() => { yazi.data = 'Kopyala'; }, 2500); }, () => { getSelection()?.selectAllChildren(cumle); yazi.data = 'Ctrl+C’ye bas'; }); }, 'orta', { 'aria-live': 'polite' }), yazi = [...d.childNodes].find((x) => x instanceof Text)!;
    return [h('div', { sinif: 'aCumle' }, h('span', {}, 'Yapay zekâna yaz:'), cumle), d, dugme('Nereye yazacağım?', () => yaptirPenceresi({ mesaj: () => yaz }), 'sade nereye')];
  }
  function ciz() {
    const x = b.uretiliyor() ? HAZIRLANIYOR : son && !b.secimde() ? adimSozu(son, b.ekran(), b.kalan(), b.bagli(), b.agizda(), b.iceride()) : null, s = x?.yaz && b.kendi() ? null : x, bagli = b.bagli(), iceride = b.iceride(), sohbette = b.sohbette(), y = JSON.stringify([s, bagli, iceride, sohbette]); if (y === iz) return; const eskiNo = Number(yer.dataset.no); iz = y; yer.hidden = !s; if (!s) return;
    yer.dataset.no = String(s.no); yer.classList.toggle('sorunlu', s.sorunlu); yer.classList.toggle('sayacsiz', !bagli);   // ilerlemeyi yapay zekâyla çalışırken bu kutu, kişi kendisi yaparken kâğıt gösterir
    [...noktalar.children].forEach((x, i) => { x.className = i + 1 < s.no ? 'bitti' : i + 1 === s.no ? 'simdi' : ''; });
    soz.replaceChildren(h('p', { sinif: 'aUst' }, noktalar, h('span', {}, 'Sıradaki adım', h('span', { sinif: 'aNo' }, ` ${s.no}/${ADIMLAR.length}`))), h('strong', {}, s.baslik), ...(s.soz ? [h('span', {}, s.soz)] : []));
    const { dugme: d } = s; is.replaceChildren(...(s.yaz && iceride ? (sohbette ? [] : bagli ? [dugme('Sohbeti aç', () => b.sohbet(), 'orta')] : [dugme('Yardımcım yapsın', () => b.sohbet(s.yaz.replace(/^AGENTS\.md dosyasını oku[.,]\s*/, '').replace(/^./u, (c) => c.toLocaleUpperCase('tr'))), 'orta')]) : s.yaz && bagli ? [dugme('Yapay zekâm durdu', () => yaptirPenceresi({ baslik: 'Yapay zekâma yaz', mesaj: () => s.yaz }), 'sade nereye')] : s.yaz ? kopya(s.yaz) : d ? [dugme(d.yazi, () => b.git(d.ekran), 'orta')] : [])); if (eskiNo && eskiNo !== s.no) { yer.classList.remove('yeni'); void yer.offsetWidth; yer.classList.add('yeni'); }
  }
  return { yer, yaz: (a) => { son = a; ciz(); }, tazele: ciz };
}
