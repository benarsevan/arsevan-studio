/** Görünmeyen sayfa: studio.mjs komutlarını yapar. Karakter, kurgu ve video ekrandakiyle aynı koddan çıkar; burada yalnız komut okunur ve sonuç yazılır. */
import '@fontsource-variable/shantell-sans/wght.css';
import type { AjanIsi, AjanSonucu, Secenekler } from '../../sunucu/ajan.ts';
import { api } from '../api.ts';
import { cekimHazirla, setCiz } from '../cekim/ciz.ts';
import { kuklaAc } from '../cekim/kukla-ac.ts';
import { kuklaYukle } from '../kukla/ac.ts';
import { DOSYALAR, kayitCoz } from '../kukla/kaynak.ts';
import { yalin } from '../cekim/plan.ts';
import { sahneUyarilari } from '../cekim/sahne-uyari.ts';
import { type CekimPlani, KAMERALAR, type Sekil, SEKILLER, type SetResmi } from '../cekim/tur.ts';
import { bosProje, Durum } from '../durum.ts';
import { ArsHata } from '../hatalar.ts';
import { doluBolge, pngAc, resimHazirla } from '../ice-al/png.ts';
import { zeminSil } from '../ice-al/zeminSil.ts';
import { cekimleKurulur, hazirKukla, KAHRAMANLAR, kuklaMi, setPozlari } from '../kahramanlar.ts';
import { cumlelereBol, hece } from '../kurgu/cumle.ts';
import { ozelAc } from '../kurgu/ozel.ts';
import { duzenAl, type FilmCumlesi } from '../kurgu/plan.ts';
import { bosSahne, BOY, CIZGILER, EFEKTLER, EN, EN_COK_SAHNE, FONLAR, GECISLER, HAREKETLER, HZ, icerikIzi, KADRAJLAR, MIZACLAR, nesne, type Proje, RENKLER, type Sahne, SINIR, STILLER, YERLESIMLER, ZEMINLER } from '../ortak.ts';
import { Cizer } from '../sahne/ciz.ts';
import { type Film, filmCiz, filmHazirla, filmKur } from '../sahne/film.ts';
import { obekBul } from '../sahne/jest.ts';
import { JESTLI } from '../sahne/oynatici.ts';
import { type Kesim, duzenle, hamaCevir, kes, sessizeKaydir, sozKes, supheBul, tekrarBul } from '../ses/ayikla.ts';
import { benzerlik, metinYap, sahneKelimeleri } from '../ses/kelime.ts';
import { muzikAc, sesAc } from '../ses/kayit.ts';
import { videoUret } from '../uretim.ts';
import { kalanSozu } from '../uretim/kalan.ts';
import { type Olcek, OLCEKLER } from '../uretim/kare.ts';
import RESIM_METINLERI from './resim-metinleri.md?raw';
import { KUKLA_GEREKLI, KUKLA_ISTEGE_BAGLI, type KuklaDosyalari, projeCoz } from '../ortak.ts';
import { adYap } from './alan.ts';
import { ayniYaz, bulunamayanYaz, cekimAnlari, cekimleriOku, cekimNotu, cekimSozu, cizimAdi, cizimSorunu, degisenler, dusenYaz, filmSorunu, gozYaz, planOzeti, planYaz, saklanan, setOku, yollar, yollariDegis } from './cekim.ts';
import { durusSorunu } from './durus.ts';
import { durusBak, type KagitSonucu, kagitlariDenetle, kagitVarMi, kuklaKareleri, type PaftaKaresi, resimDenetle } from './kukla.ts';
import { durusResimleri, sayfaKareleri } from './klasor.ts';
import { kutudaCiz } from './kutu.ts';
import { GORUNUS_DOSYASI, hataYaz, type IsBaglami, isYaz, karakterSec, komut as komutYaz, metinKorunur, metinleriOku, sistemSec } from './metin.ts';
import { MALZEME, malzemeDegis, malzemeOku, malzemeYollari, sahneAnlari, sahneOzeti, sahneYaz } from './sahne.ts';
import { basKes, govdeSablonu, kolSablonu, SABLONLAR } from './sablon.ts';
import { svgCiz } from './svg.ts';
import { bosKlasor, DENETIM_DOSYASI, denetimCoz, KAGITLAR, KARAKTER_DOSYASI, type KlasorHali, karakterKlasoru, klasorHali, siradakiAdim, videoDosyalari } from './sirada.ts';

type Sonuc = Omit<AjanSonucu, 'tamam' | 'video'> & { video?: { id: string; ad: string } };
const d = new Durum(), cizer = new Cizer(); let is: AjanIsi, sonHaber = 0;
d.birlesir = true;   // kişi komut sürerken aynı videoya yazabilir
const sn = (ms: number) => (ms / 1000).toFixed(1).replace('.', ','), dur = (m: string): never => { throw new Error(m); }, yazi = (v: string | true | undefined) => (typeof v === 'string' ? v.trim() : '');
const haber = (metin: string, hemen = true) => { if (!hemen && performance.now() - sonHaber < 1000) return; sonHaber = performance.now(); void api.ajan('ilerleme', { id: is.id, metin }).catch(() => undefined); };
/** Bilinmeyen değerde ne yazılabileceğini söyler; yanlış yazılan seçenek sessizce geçilmez. */
function sec<T extends string>(ad: string, v: unknown, l: readonly T[]): T { return l.find((x) => x === v) ?? dur(`"${ad}" için "${String(v)}" olmaz. Şunlardan birini yaz: ${l.join(', ')}.`); }
const anahtar = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];
function bilinen(s: Record<string, unknown>, l: readonly string[], yer: string) { const x = anahtar(s).find((a) => !l.includes(a)); if (x) dur(`${yer} "${x}" diye bir şey tanımıyor. Kullanabileceklerin: ${l.join(', ')}.`); }
const dosyaAl = async (yol: string): Promise<File> => new File([await (await api.ajanDosya(yol)).blob()], yol.split(/[\\/]/).at(-1)!);
/** Kişinin çizilmiş karakterleri. Hazır karakterler yardımcıya ayrı listeyle verilir. */
const cizilmisler = async () => (await api.karakterler()).filter((k) => k.cizim.tur !== 'hazir');
const kaydet = async () => { await d.hemenKaydet(); if (d.hal === 'hata') throw d.hata!; if (d.proje.id) await api.ajan('degisti', { taslak: d.proje.id, guncel: d.proje.guncel }); };
const bolumNo = (s: Secenekler): number => { const n = s.bolum === undefined ? 1 : Number(s.bolum); return Number.isInteger(n) && n >= 1 && n <= d.proje.sahneler.length ? n - 1 : dur(`${String(s.bolum)}. bölüm yok. Bu videoda ${d.proje.sahneler.length} bölüm var.`); };
const sesli = () => d.film().length > 0 || dur('Bu videoda ses yok. Kişi "ac ses" ile açılan ekranda kaydetsin veya ses dosyasını dosyalar klasörüne koysun, sonra: ses dosyalar/<ad>');
function ozelDenetle() { const kullanilan = new Set(d.proje.sahneler.flatMap((x) => x.duzen.map((y) => y.sahne))); for (const [ad, neden] of d.ozelHata) if (kullanilan.has(ad)) dur(`Özel sahne açılamadı (${ad}): ${neden}`); for (const x of d.film()) for (const o of x.ozeller?.values() ?? []) if (o.hata) dur(`sahneler/${o.ad}.js çizerken durdu: ${o.hata}`); }
/** Filmi kurar ve çekimlerin resimlerini açar. */
const film = async (): Promise<Film> => { sesli(); return filmHazirla(filmKur(d.film(), d.proje.fps, d.proje.kurgu, d.muzik, d.proje), d.proje, (ad) => d.dosyaOku(ad)); };

/** Kareleri etiketleri ve sözleriyle tek resme dizer. */
async function pafta(ad: string, l: PaftaKaresi[], sutun: number, en: number) {
  const boy = Math.round((en * BOY) / EN), t = document.createElement('canvas'), kare = document.createElement('canvas'), n = Math.min(sutun, l.length), c = t.getContext('2d')!, YAZI = (kalin: number, b: number) => `${kalin} ${b}px "Shantell Sans Variable", sans-serif`; kare.width = EN; kare.height = BOY; c.font = YAZI(500, 16);
  // Söz en çok üç satıra bölünür, sığmayanı kısalır
  const satirlar = l.map((x) => { const k: string[] = []; for (const w of (x.soz ?? '').split(' ').filter(Boolean)) { const son = k.at(-1); if (son !== undefined && c.measureText(`${son} ${w}`).width <= en - 6) k[k.length - 1] = `${son} ${w}`; else k.push(w); } return k.length > 3 ? [...k.slice(0, 2), `${k[2]}…`] : k; }), ust = l.some((x) => x.etiket) ? 30 + 20 * Math.max(0, ...satirlar.map((x) => x.length)) : 0;
  t.width = n * (en + 8) + 8; t.height = Math.ceil(l.length / n) * (boy + ust + 8) + 8; const k = kare.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.imageSmoothingQuality = 'high'; c.textBaseline = 'middle';
  for (const [i, x] of l.entries()) { const X = 8 + (i % n) * (en + 8), Y = 8 + Math.floor(i / n) * (boy + ust + 8); k.reset(); x.ciz(k); c.drawImage(kare, X, Y + ust, en, boy); c.fillStyle = '#1e1f26'; c.font = YAZI(700, 18); c.fillText(x.etiket, X + 2, Y + 16, en - 4); c.font = YAZI(500, 16); satirlar[i]!.forEach((m, j) => c.fillText(m, X + 2, Y + 38 + j * 20, en - 4)); } await resimYaz(ad, t);
}
const pngYap = async (t: HTMLCanvasElement): Promise<Blob> => (await new Promise<Blob | null>((r) => t.toBlob(r, 'image/png'))) ?? dur('Resim yazılamadı.');
async function resimYaz(ad: string, t: HTMLCanvasElement) { await api.ajanResim(ad, await pngYap(t)); }
const klasoreYaz = (yol: string, b: Blob) => api.ajanResim(encodeURIComponent(yol), b), varMi = (yol: string) => is.dosyalar.some((x) => x.yol.toLowerCase() === yol.toLowerCase());

// ---- karakter ----
/** Tek resmi yüzde çizgileriyle yazar; ajan ağzın yerini buradan okur. Sağdaki büyütme yüzdür. */
async function izgara() {
  const c0 = d.proje.cizim; if (c0.tur !== 'tek') return; const p = await pngAc(await d.dosyaOku(c0.dosya)), k = doluBolge(p), H = 1100, W = Math.round((H * p.en) / p.boy), yb = { x: Math.max(0, k.x - 0.02), y: Math.max(0, k.y - 0.01), en: Math.min(1, k.en + 0.04), boy: k.boy * 0.27 }, ZW = 900, ZH = Math.round((ZW * yb.boy * p.boy) / (yb.en * p.en)), t = document.createElement('canvas'); t.width = 50 + W + 60 + ZW + 20; t.height = Math.max(H, ZH) + 60; const c = t.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.imageSmoothingQuality = 'high';
  const ciz = (X: number, Y: number, w: number, h: number, b: { x: number; y: number; en: number; boy: number }, adim: number) => {
    c.fillStyle = '#dfe6e8'; c.fillRect(X, Y, w, h); c.drawImage(p.resim, b.x * p.en, b.y * p.boy, b.en * p.en, b.boy * p.boy, X, Y, w, h); c.font = '700 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const yatay of [false, true]) { const bas = yatay ? b.y : b.x, son = bas + (yatay ? b.boy : b.en); for (let v = Math.ceil((bas * 100) / adim) * adim; v <= son * 100; v += adim) { const u = (v / 100 - bas) / (son - bas), kalin = Math.round(v / adim) % 2 === 0; c.fillStyle = kalin ? 'rgba(200,30,30,.75)' : 'rgba(30,60,160,.4)'; if (yatay) c.fillRect(X, Y + u * h, w, 1); else c.fillRect(X + u * w, Y, 1, h); if (kalin) { c.fillStyle = '#c01818'; if (yatay) c.fillText(String(v), X - 16, Y + u * h); else c.fillText(String(v), X + u * w, Y - 12); } } }
    const a = c0.agiz; if (a && a.x >= b.x && a.y >= b.y && a.x <= b.x + b.en && a.y <= b.y + b.boy) { c.fillStyle = '#00a03c'; c.beginPath(); c.arc(X + ((a.x - b.x) / b.en) * w, Y + ((a.y - b.y) / b.boy) * h, 7, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); }
  }; ciz(50, 40, W, H, { x: 0, y: 0, en: 1, boy: 1 }, 5); ciz(50 + W + 60, 40, ZW, ZH, yb, 2); await resimYaz('karakter-noktalar.png', t);
}
/** Hazır kahraman veya tek resim konuşurken: ağız kapalı, açık ve yakından. */
async function deneme() {
  const o = d.oyuncu!, p = d.proje, an = (etiket: string, ms: number, agiz: number, kadraj: Sahne['kadraj'] = 'uzak') => ({ etiket, ciz: (c: CanvasRenderingContext2D) => cizer.ciz(c, p, { kadraj, hareket: 'bekle' }, o, { ses: JESTLI, sesMs: ms, sureMs: 1e9, tamMs: ms, resim: d.arkaResim(-1), agiz }) });
  await pafta('karakter-deneme.png', [an('ağız kapalı', 100, 0), an('ağız açık', 100, 1), an('yakından, kapalı', 100, 0, 'yakin'), an('yakından, açık', 100, 0.8, 'yakin')], 4, 300);
}
const oku = (ad: string) => d.dosyaOku(ad), BOS_PLAN: CekimPlani = { cekimler: [], yazilar: [], efektler: [], bulunamayan: [] };
const parmakIzi = async (b: BufferSource): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');
/** Resmi olduğu gibi, küçültmeden taslağa koyar. PNG olmayan resim yalnız PNG'ye çevrilir. */
async function resimSakla(yol: string): Promise<{ dosya: string; en: number; boy: number }> {
  const f = await dosyaAl(yol); let blob: Blob = f, en: number, boy: number; try { const p = await pngAc(f); ({ en, boy } = p); p.resim.close(); } catch { try { ({ blob, en, boy } = await resimHazirla(f, 4096)); } catch (h) { return dur(`${yol} açılamadı. ${(h as Error).message}`); } }
  const dosya = saklanan(yol, await parmakIzi(await blob.arrayBuffer())); await api.dosyaYaz(d.proje.id, dosya, blob); return { dosya, en, boy };
}
const agizAdlari = (l: readonly SetResmi[]) => l.filter((x) => x.tur === 'agiz').map((x) => x.ad), pozAdlari = () => setPozlari(d.proje.cizim) ?? [], ifadeAdlari = () => (d.proje.cizim.tur === 'set' ? d.proje.cizim.resimler.filter((x) => x.tur === 'ifade').map((x) => x.ad) : []), /** video çekim çekim mi kuruluyor */ cekimli = () => cekimleKurulur(d.proje, d.proje.sahneler);
/** Klasördeki çizimleri karakter yapar. Kapalı resme uymayan çizim kullanılmaz; adı ve ne yapılacağı döner. */
async function setKoy(ad: string): Promise<string[]> {
  const l = setOku(is.ek), sorun: string[] = []; let resimler: SetResmi[] = [], olcu = { en: 0, boy: 0 };
  for (const [i, x] of l.entries()) { haber(`Çizimler alınıyor: ${i + 1}/${l.length}`, false); const { dosya, en, boy } = await resimSakla(x.yol); if (x.tur === 'kapali') olcu = { en, boy }; resimler.push({ ad: x.ad, tur: x.tur, dosya }); }
  haber('Ağızlar, göz ve pozlar yerleştiriliyor.'); const cizim = () => ({ tur: 'set' as const, resimler, ...olcu }), once = await cekimHazirla(BOS_PLAN, cizim(), oku), tutmayan = new Set(once.sorunlar.map((x) => adYap(x.ad)));
  for (const x of once.sorunlar) sorun.push(cizimSorunu(adYap(x.ad), x.neden, 'kapali.png', resimler.some((r) => r.ad === adYap(x.ad) && r.tur === 'poz'))); resimler = resimler.filter((x) => !tutmayan.has(cizimAdi(x)));
  if (tutmayan.has('kapali') || !agizAdlari(resimler).length) dur(`Karakter konmadı, çizimler kullanılamıyor:\n${sorun.join('\n')}`);
  const hazir = tutmayan.size ? await cekimHazirla(BOS_PLAN, cizim(), oku) : once, agizlar = SEKILLER.filter((k) => resimler.some((x) => x.ad === k)), pozlar = resimler.filter((x) => x.tur === 'poz').map((x) => x.ad), acik = agizlar.find((k) => k !== 'kapali')!, gozVar = resimler.some((x) => x.tur === 'goz'), gozOturdu = (poz: string) => !!hazir.set?.pozlar.get(poz)?.goz, setKare = (c: CanvasRenderingContext2D, poz: string, k: Sekil, goz = false) => { c.fillStyle = '#dfe6e8'; c.fillRect(0, 0, EN, BOY); setCiz(c, hazir, poz, k, poz ? 'orta' : 'yakin', goz); }; await d.cizimKoy(cizim(), ad); if (d.cizimHatasi) throw d.cizimHatasi;
  // Ağızlar yakından gösterilir. Pozlar açık ağızla gösterilir: ağzın her pozda yerine oturduğu da görülür
  await pafta('karakter-deneme.png', [...agizlar.map((k) => ({ etiket: k === 'kapali' ? 'kapalı' : `ağız: ${k}`, ciz: (c: CanvasRenderingContext2D) => setKare(c, '', k) })), ...(gozVar ? [{ etiket: 'göz kapalı', ciz: (c: CanvasRenderingContext2D) => setKare(c, '', 'kapali', true) }] : []), ...pozlar.map((k) => ({ etiket: `poz: ${k}`, ciz: (c: CanvasRenderingContext2D) => setKare(c, k, acik) }))], 6, 360);
  const eksik = SEKILLER.filter((k) => k !== 'kapali' && !agizlar.includes(k)); return [`Ağızlar: ${agizlar.filter((k) => k !== 'kapali').join(', ')}.${eksik.length ? ` Eksik olan ${eksik.join(', ')} yerine en yakını kullanılır.` : ''} Pozlar: ${pozlar.join(', ') || 'yok, karakter tek duruşta konuşur'}.`, ...gozYaz(gozVar, tutmayan.has('goz'), gozOturdu('kapali') ? pozlar.filter((x) => !gozOturdu(x)) : []), ...(sorun.length ? ['Kullanılmayan çizimler:', ...sorun.map((x) => `  ${x}`), 'Düzeltince aynı komutu yeniden çalıştır.'] : [])];
}
/** Karakterin klasöründeki kağıtları denetler; şablonları ve sonucu klasöre yazar. */
async function kagitBak(klasor: string): Promise<{ k: KagitSonucu; hal: KlasorHali }> {
  haber('Çizimler denetleniyor.'); const l = is.dosyalar.filter((x) => x.yol.toLowerCase().startsWith(`${klasor.toLowerCase()}/`)), k = await kagitlariDenetle(klasor, l, async (yol) => (varMi(yol) ? dosyaAl(yol) : null), async (b) => (await parmakIzi(await b.arrayBuffer())).slice(0, 24)); for (const [ad, b] of k.yaz) await klasoreYaz(`${klasor}/${ad}`, b); return { k, hal: klasorHali(klasor, is.dosyalar, k.denetim) };
}
/** Tutan kağıtları karakter yapar. */
async function kuklaKoy(klasor: string, ad: string, { k, hal }: Awaited<ReturnType<typeof kagitBak>>): Promise<string[]> {
  const kukla = k.kukla ?? dur(`Karakter konmadı, çizimleri eksik. Neyin eksik olduğunu görmek için: ${komutYaz('sirada')}`), dosyalar: Record<string, string> = {}; haber('Karakter hazırlanıyor.');
  const kodla = !varMi(`${klasor}/${SABLONLAR.kol}`) && varMi(`${klasor}/${KARAKTER_DOSYASI}`), bozuk = durusSorunu(await durusBak(kukla, await dosyaAl(k.dosyalar.get(DOSYALAR.referans)!), kayitCoz(JSON.parse(await k.kayit!.text()))!), kodla);
  if (bozuk) { await pafta('karakter-deneme.png', kuklaKareleri(kukla), 8, 300); dur(`${ad} kurulamadı. ${bozuk}\nNasıl göründüğü: calisma/karakter-deneme.png\n${kodla ? `${klasor}/${KARAKTER_DOSYASI} dosyasını düzelt, sonra: ${komutYaz(`karakter-ciz ${klasor.split('/').at(-1)!}`)}` : `${klasor} klasöründeki ${DOSYALAR.referans} ve ${DOSYALAR.govde} resimlerini yeniden çiz, sonra: ${komutYaz(`karakter --set ${klasor}`)}`}`); }
  for (const x of [...KUKLA_GEREKLI, ...KUKLA_ISTEGE_BAGLI]) if (x === 'kukla.json') { const b = k.kayit!, y = `kukla-${(await parmakIzi(await b.arrayBuffer())).slice(0, 12)}.json`; await api.dosyaYaz(d.proje.id, y, b); dosyalar[x] = y; } else if (k.dosyalar.has(x) && hal.l.some((h) => h.ad === x && h.hal === 'tamam')) dosyalar[x] = (await resimSakla(k.dosyalar.get(x)!)).dosya;
  await d.cizimKoy({ tur: 'kukla', dosyalar: dosyalar as KuklaDosyalari }, ad); if (d.cizimHatasi) throw d.cizimHatasi; d.degistir((p) => { p.karakter.klasor = klasor; }); await kaydet(); await api.ajan('ilerleme', { id: is.id, metin: 'Karakter hazır.', konan: klasor }); await pafta('karakter-deneme.png', kuklaKareleri(kukla), 8, 300);
  return [`Karakter hazır: ${ad}. Yürür, konuşur, göz kırpar, eşya tutar. Çizimleri ${klasor} klasöründe, sonraki videoda yeniden çizilmez.`, ...k.notlar, 'Kontrol resmi: calisma/karakter-deneme.png. Aç ve bak: yüz hep aynı mı, kollar ve bacaklar yerinde mi? ' + (kodla ? `Bozuk yer varsa ${klasor}/${KARAKTER_DOSYASI} dosyasını düzelt, sonra: ${komutYaz(`karakter-ciz ${klasor.split('/').at(-1)!}`)}` : `Bozuk olan varsa o kağıdı yeniden çiz, sonra: ${komutYaz(`karakter --set ${klasor}`)}`)];
}
/** Yeni karakterin klasörünü ve kaydını açar. Resim aracıyla çizilecekse şablonları da koyar. */
async function karakterBasla(ad: string, klasor: string, resimle = false) {
  d.degistir((p) => { p.kendi = { ad, cizim: null }; p.karakter.ad = ad; p.karakter.klasor = klasor; }); await kaydet(); if (!resimle) return; await klasoreYaz(`${klasor}/${SABLONLAR.govde}`, await pngYap(govdeSablonu())); await klasoreYaz(`${klasor}/${SABLONLAR.kol}`, await pngYap(await kolSablonu()));
}
/** Komutun verdiği SVG metinleri: dosya adı, içeriği ve tam boyda çizim takımının bildirdiği kesim satırı. Metinleri yardımcının kendi komutu üretir, burada yalnız resme çevrilir. */
const svgleri = (): [ad: string, svg: string, kesim?: number][] => is.ek.map((x) => { const v: unknown = JSON.parse(x); return Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'string' ? [v[0], v[1], typeof v[2] === 'number' && v[2] > 0 ? v[2] : undefined] : dur('Çizim okunamadı.'); });
/** Çizer ve yazar. Çizimi değişmeyen kağıda dokunulmaz; denetimi geçmişse yeniden denetlenmez. Değişen dosyalar döner. */
async function cizYaz(l: readonly [string, string, number?][], klasor = ''): Promise<string[]> {
  const yer = `${klasor}/${DENETIM_DOSYASI}`, den = denetimCoz(klasor && varMi(yer) ? await (await dosyaAl(yer)).text().then(JSON.parse).catch(() => null) : null), y: string[] = [], iz = await Promise.all(l.map(async ([, svg]) => (await parmakIzi(new TextEncoder().encode(svg).buffer)).slice(0, 24))), ayni = ([yol]: readonly [string, string, number?], i: number) => { const ad = yol.split('/').at(-1)!, f = is.dosyalar.find((x) => x.yol.toLowerCase() === yol.toLowerCase()), c = den.cizimler[ad]; return !!f && !!c && den.kaynak?.[ad] === iz[i] && c.boyut === f.boyut && c.an === f.an; }, is_ = l.flatMap((x, i) => (klasor && ayni(x, i) ? [] : [{ x, i }]));
  for (const [n, { x: [yol, svg], i }] of is_.entries()) { haber(`Çiziliyor: ${yol}, ${n + 1}/${is_.length}`); await klasoreYaz(yol, await pngYap(yanDurus?.svg === svg ? yanDurus.t : await svgCiz(svg, yol))); y.push(yol); (den.kaynak ??= {})[yol.split('/').at(-1)!] = iz[i]!; }
  if (klasor && y.length) await klasoreYaz(yer, new Blob([JSON.stringify(den, null, 1)], { type: 'application/json' })); return y;
}
interface Alan { x: number; y: number; w: number; h: number }
/** Zemini silinmiş çizimde karakterin kapladığı yer. */
function doluAlan(t: HTMLCanvasElement): Alan {
  const { data, width: w, height: h } = t.getContext('2d')!.getImageData(0, 0, t.width, t.height); let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]! > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } return x1 > x0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: 0, y: 0, w, h };
}
/** Başı kesilen yan duruş; hemen ardından gelen kağıt işinde ikinci kez çizilmez. */
let yanDurus: { svg: string; t: HTMLCanvasElement } | null = null;
/** studio.mjs karakterin dosyasını iki kez sorar: önce yan duruş çizilir ve başın yeri bulunur, sonra kağıtlar o yere göre çizilir. */
async function karakterCiz(): Promise<Sonuc> {
  const { s } = is, l = svgleri(), kesim = async (ad: string, svg: string, satir?: number) => { const t = await svgCiz(svg, ad), k = basKes(await createImageBitmap(t), satir); return { t, k }; }, seffaf = (t: HTMLCanvasElement) => { const c = t.getContext('2d')!, v = c.getImageData(0, 0, t.width, t.height); zeminSil({ data: v.data, en: t.width, boy: t.height }); c.putImageData(v, 0, 0); return t; };
  if (s.asama === 'secenek') {
    const cizilen: { r: HTMLCanvasElement; a: Alan }[] = [], sorun: string[] = []; for (const [i, [ad, svg, satir]] of l.entries()) { haber(`Çiziliyor: ${i + 1}/${l.length}`); const { t, k } = await kesim(ad, svg, satir); if ('sorun' in k) sorun.push(`${ad}: ${k.sorun}. Seçilirse boynu düzelt.`); const r = seffaf(t); cizilen.push({ r, a: doluAlan(r) }); }
    // Üçü aynı ölçekle yere basar: kısa olan kısa görünür. Kişi numarayla seçer; sayı büyüktür ve üstünde kimse durmaz
    const o = Math.min(...cizilen.map(({ a }) => Math.min((EN - 100) / a.w, (BOY - 320) / a.h))), kareler: PaftaKaresi[] = cizilen.map(({ r, a }, i) => ({ etiket: '', ciz: (c) => { c.fillStyle = '#dfe6e8'; c.fillRect(0, 0, EN, BOY); c.drawImage(r, a.x, a.y, a.w, a.h, (EN - a.w * o) / 2, BOY - 80 - a.h * o, a.w * o, a.h * o); c.fillStyle = '#1e1f26'; c.font = `700 ${Math.round(EN / 5)}px "Shantell Sans Variable", sans-serif`; c.textBaseline = 'top'; c.fillText(String(i + 1), 56, 44); } }));
    await pafta('karakter-secenek.png', kareler, 3, 420); return { metin: [`${l.length} taslak çizildi: calisma/karakter-secenek.png. Aç ve bak, bozuk olanı düzeltip yeniden çiz.`, ...sorun].join('\n') };
  }
  if (s.asama === 'yan') { const [yol, svg, satir] = l[0]!; haber('Yan duruş çiziliyor.'); const { t, k } = await kesim(yol, svg, satir); yanDurus = { svg, t }; if ('sorun' in k) return dur(`${yol.split('/').at(-2)}: ${k.sorun}. Karakterin dosyasında boynu açıkça görünür yap, omuzları boyundan geniş tut. Sonra aynı komutu yeniden çalıştır.`); return { metin: '', veri: { kesim: k.kayit.bas } }; }
  // Kağıt adları çizim kodundan gelir; beklenmeyen ad klasördeki başka bir dosyanın yerine geçemez
  const klasor = l[0]![0].split('/').slice(0, -1).join('/'), baska = l.slice(1).find(([yol]) => !KAGITLAR.some((k) => yol === `${klasor}/${k}`)); if (baska) return dur(`Çizim beklenmeyen bir kağıt verdi: ${baska[0]}`); const y = await cizYaz(l, klasor); yanDurus = null;
  // Kesim yeri çizim takımından geldiyse yan duruşun iziyle yazılır, denetim onu yeniden tahmin etmez
  const bas = typeof s.kesim === 'string' ? kayitCoz({ surum: 1, bas: JSON.parse(s.kesim) }) : null; if (bas) await klasoreYaz(`${klasor}/kukla.json`, new Blob([JSON.stringify({ ...bas, iz: (await parmakIzi(await (await dosyaAl(l[0]![0])).arrayBuffer())).slice(0, 24) }, null, 1)], { type: 'application/json' }));
  return { metin: y.length ? `Çizildi: ${y.map((x) => x.split('/').at(-1)).join(', ')}.` : 'Çizim değişmemiş, kağıtlar aynı.', veri: { suren: !!suren() && d.proje.karakter.klasor === klasor } };
}
/** Karakterin hazır duruşlarını "calisma" klasörüne çizer; studio.mjs onları kişinin klasörüne taşır. */
async function karakterResimleri(): Promise<Sonuc> {
  const { s, ek } = is, p = d.proje, c = p.cizim; bilinen(s, [], 'karakter-klasoru komutu'); const klasor = ek[0] ? `dosyalar/${ek[0].replaceAll('\\', '/').split('/').filter(Boolean).at(-1)!}` : '', baska = klasor && klasor !== p.karakter.klasor;
  const k = baska ? (varMi(`${klasor}/kukla.json`) ? await kuklaYukle((ad) => (varMi(`${klasor}/${ad}`) ? dosyaAl(`${klasor}/${ad}`) : Promise.resolve(null))) : null) : c.tur === 'kukla' ? await kuklaAc(c, oku) : c.tur === 'hazir' ? await hazirKukla(c.kim) : null;
  if (!k) return dur(klasor ? `${klasor} klasöründe hazır karakter yok. Önce karakteri kur: karakter-ciz ${klasor.split('/').at(-1)!}` : 'Bu videoda çizilmiş karakter yok. Önce karakteri kur.'); const dosyalar: string[] = [];
  haber('Karakterin duruşları çiziliyor.'); for (const { dosya, t } of durusResimleri(k, doluAlan)) { await resimYaz(`durus-${dosya}.png`, t); dosyalar.push(`${dosya}.png`); } await pafta('durus-sayfasi.png', sayfaKareleri(k), 4, 400);
  return { metin: '', veri: { ad: baska ? klasor.split('/').at(-1)! : p.karakter.ad, dosyalar } };
}
async function ciz(): Promise<Sonuc> { const y = await cizYaz(svgleri()); hatirla('cizilen', { yollar: [...new Set([...cizilenler(), ...y.map((x) => x.toLowerCase())])] }); return { metin: `Çizildi: ${y.join(', ')}. Aç ve bak.` }; }
/** Kolun büküldüğü ve metnin komuttan alındığı sürümden kalan seçenekler. */
const ESKI: Record<string, string> = { sol: '--sol artık gerekmiyor, kol bükülmüyor. Kol hareketi çizilmiş pozlardan gelir.', sag: '--sag artık gerekmiyor, kol bükülmüyor. Kol hareketi çizilmiş pozlardan gelir.', tarif: '--tarif artık gerekmiyor. Çizim metinleri AGENTS.md dosyasında yazıyor.' };
async function karakter(): Promise<Sonuc> {
  // Karakter yokken ad vermek yeni karakter başlatır; varken yalnız adını değiştirir
  if (is.s.ad && is.s.taslak) {
    const ad = yazi(is.s.ad).slice(0, SINIR.ad); bilinen(is.s, ['ad', 'taslak'], 'karakter komutu'); if (!ad) dur('Karakterin adını yaz: karakter --ad "Cem" --taslak 2'); const klasor = bosKlasor(ad, is.dosyalar); if (d.proje.cizim.tur === 'hazir') await karakterBasla(ad, klasor); return { metin: `Karakter: ${ad}. Klasörü ${klasor}.`, veri: { klasor, ad } };
  }
  if (is.s.ad && !['set', 'kim', 'resim', 'agiz', 'mizac'].some((a) => is.s[a] !== undefined)) {
    const p = d.proje, ad = yazi(is.s.ad).slice(0, SINIR.ad); bilinen(is.s, ['ad', 'resimle'], 'karakter komutu'); if (!ad) dur('Karakterin adını yaz: karakter --ad "Cem"'); const yeniMi = p.cizim.tur === 'hazir' && !p.kendi && !p.adim && !cumleSayisi() && !p.sahneler.some((x) => x.ses);
    if (yeniMi) { const k = bosKlasor(ad, is.dosyalar), kok = `dosyalar/${adYap(ad)}`; await karakterBasla(ad, k, !!is.s.resimle); return { metin: [`Karakter başladı: ${ad}. Klasörü ${k}.`, ...(k === kok || !adYap(ad) ? [] : [`${kok} klasöründe başka bir karakter var. Kişi onu istiyorsa: ${komutYaz(`karakter --set ${kok}`)}`])].join('\n') }; }
    d.degistir(() => { p.karakter.ad = ad; if (p.cizim.tur === 'hazir' && p.kendi && !p.kendi.cizim) p.kendi.ad = ad; }); await kaydet(); return { metin: `Karakterin adı: ${ad}.` };
  }
  const s: Secenekler = { ...is.s }, p = d.proje, not: string[] = []; for (const [a, m] of Object.entries(ESKI)) if (s[a] !== undefined) { not.push(m); delete s[a]; } bilinen(s, ['set', 'kim', 'resim', 'ad', 'agiz', 'agiz-en', 'mizac', 'yeter'], 'karakter komutu');
  if (s.mizac) d.degistir(() => { p.mizac = sec('--mizac', s.mizac, anahtar(MIZACLAR)); });
  if (s.kim) { const k = KAHRAMANLAR.find((x) => x.kim === s.kim) ?? dur(`Hazır karakterler: ${KAHRAMANLAR.map((x) => x.kim).join(', ')}.`); await d.cizimKoy({ tur: 'hazir', kim: k.kim }, yazi(s.ad) || k.ad); d.degistir(() => { p.adim ||= 1; p.karakter.klasor = ''; }); }
  if (s.set && (kagitVarMi(is.ek) || !is.ek.some((y) => (SEKILLER as readonly string[]).includes(adYap(y)) && adYap(y) !== 'kapali'))) {
    const klasor = is.ek[0]!.split('/').slice(0, -1).join('/').toLowerCase(), eski = p.cizim.tur === 'hazir' ? p.kendi?.ad : p.karakter.ad, k = await kagitBak(klasor), ad = yazi(s.ad).slice(0, SINIR.ad) || eski || (await cizilmisler().catch(() => [])).find((x) => x.klasor.toLowerCase() === klasor)?.ad || klasor.split('/').at(-1)!.replace(/^./, (h) => h.toLocaleUpperCase('tr')), eksik = k.hal.l.filter((x) => x.hal !== 'tamam');
    if (k.k.kukla && (!eksik.length || s.yeter)) return { metin: [...not, ...await kuklaKoy(klasor, ad, k)].join('\n') };
    if (p.cizim.tur === 'hazir') { await karakterBasla(ad, klasor, !varMi(`${klasor}/${KARAKTER_DOSYASI}`)); return { metin: `${ad} tamam değil, ${eksik.length} çizimi eksik veya bozuk.` }; }
    return dur([`Karakter değişmedi, ${klasor} klasöründe eksik veya bozuk çizim var:`, ...eksik.map((x) => `  ${x.ad}: ${x.denetim?.ayrinti || 'yok'}`)].join('\n'));
  }
  if (s.set) { const l = await setKoy(yazi(s.ad).slice(0, SINIR.ad) || (p.cizim.tur === 'hazir' ? 'Karakter' : p.karakter.ad)), klasor = is.ek[0]!.split('/').slice(0, -1).join('/'); d.degistir(() => { p.karakter.klasor = /^dosyalar\/[a-z0-9-]{1,50}$/.test(klasor) ? klasor : ''; }); await kaydet(); await api.ajan('ilerleme', { id: is.id, metin: 'Karakter hazır.', konan: klasor }); return { metin: [...not, `Karakter: ${p.karakter.ad}.`, ...l, 'Kontrol resmi: calisma/karakter-deneme.png. Aç ve bak: yüz hep aynı mı, ağız yerinde mi, eller doğru mu? Tutmayanı yeniden çiz.'].join('\n') }; }
  if (s.resim) {
    haber('Resim hazırlanıyor.'); const f = await dosyaAl(yazi(s.resim)), r = await resimHazirla(f, 1600, true); if (r.sorun) not.push({ iki: 'Uyarı: resimde birden fazla karakter var gibi görünüyor.', kesik: 'Uyarı: resim alttan kesilmiş görünüyor. Baştan ayağa çizim daha iyi durur.', kucuk: 'Uyarı: karakter resimde küçük kalmış, videoda bulanık görünebilir.' }[r.sorun]);
    await d.cizimKoy({ tur: 'tek', dosya: d.cizimDosyasi(r.blob), ad: f.name, en: r.en, boy: r.boy, agiz: null, oteki: r.asil ? d.cizimDosyasi(r.asil) : '', silik: r.silik }, yazi(s.ad) || (p.cizim.tur === 'hazir' ? 'Karakter' : p.karakter.ad));
  } else if (s.ad && !s.kim) d.degistir(() => { p.karakter.ad = yazi(s.ad).slice(0, SINIR.ad); });
  const c = p.cizim; if (s.agiz) {
    if (c.tur !== 'tek' || !d.tek) return dur('Ağız noktası yalnız tek resimde seçilir. Önce: karakter --resim dosyalar/<ad>'); const t = d.tek, l = yazi(s.agiz).split(/[\s,;]+/).filter(Boolean).map((x) => Number(x) / 100); if (l.length !== 2 || l.some((x) => !(x >= 0 && x <= 1))) dur('--agiz için ağzın yatay ve dikey yüzdesini yaz, örneğin "50 22".');
    const yer = t.alana([l[0]!, l[1]!]); if (!t.ustunde(yer, 8)) dur('Ağız noktası karakterin dışında kaldı. calisma/karakter-noktalar.png resminden yeniden oku.'); const m = t.agizBul(yer), [x, y] = t.resme([m.x, m.y]), enOrani = t.resme([1, 0])[0] - t.resme([0, 0])[0];
    haber('Ağız ayarlanıyor.'); await d.cizimKoy({ ...c, agiz: { x, y, en: Math.min(0.6, Math.max(0.02, s['agiz-en'] ? Number(s['agiz-en']) / 100 || 0.1 : m.en * enOrani)) } });
  }
  if (d.cizimHatasi) throw d.cizimHatasi; await kaydet(); const son = d.proje.cizim; if (son.tur === 'set') return { metin: [...not, `Karakter: ${p.karakter.ad}. Ağızlar: ${agizAdlari(son.resimler).join(', ')}. Pozlar: ${pozAdlari().join(', ') || 'yok'}.`].join('\n') };
  const kukla = son.tur === 'kukla' ? await kuklaAc(son, oku) : son.tur === 'hazir' ? await hazirKukla(son.kim) : null; if (kukla) { await pafta('karakter-deneme.png', kuklaKareleri(kukla), 8, 300); return { metin: [...not, `Karakter: ${p.karakter.ad}${son.tur === 'hazir' ? ', hazır karakter' : ''}. Yürür, konuşur, eşya tutar.`, 'Kontrol resmi: calisma/karakter-deneme.png'].join('\n') }; }
  await deneme(); if (son.tur !== 'tek') return { metin: [...not, `Karakter: ${p.karakter.ad}, hazır karakter. Kolları sabit durur.`, 'Kontrol resmi: calisma/karakter-deneme.png'].join('\n') }; await izgara();
  return { metin: [...not, `Karakter: ${p.karakter.ad}, tek resim. Yalnız ağzı oynar, kolları sabit durur.`, son.agiz ? 'Kontrol resmi: calisma/karakter-deneme.png. Aç ve bak: ağız doğru yerde mi? Değilse calisma/karakter-noktalar.png resminden yeniden oku.' : 'Ağzın yeri belli değil, bu yazılmadan video yapılmaz. calisma/karakter-noktalar.png resmini aç, ağzın ortasını yüzde olarak oku ve yaz. Örnek: karakter --agiz "50 14"'].join('\n') };
}

// ---- senaryo ----
const cumleSayisi = () => d.proje.sahneler.reduce((t, s) => t + cumlelereBol(s.anlati).length, 0), sureTahmini = (m: string) => hece(m) / 5.6 + cumlelereBol(m).length * 0.35;
async function senaryo(): Promise<Sonuc> {
  const { s } = is, p = d.proje, ek = typeof s.degistir === 'string' ? [...is.ek, s.degistir] : is.ek; bilinen(s, ['degistir'], 'senaryo komutu'); if (!ek.length) return { metin: cumleSayisi() ? p.sahneler.map((x) => x.anlati.trim()).filter(Boolean).join('\n---\n') : 'Senaryo yok. Metni dosyalar klasöründe bir .txt dosyasına yaz, sonra: senaryo dosyalar/<o dosya>.txt' };
  const tek = ek.join(' ').trim(), metin = /\.(txt|md)$/i.test(tek) ? await (await dosyaAl(tek)).text() : tek, l = metin.replace(/^\uFEFF/, '').replace(/\r/g, '').split(/^\s*---+\s*$/m).map((x) => x.trim()).filter(Boolean); if (!l.length) return dur('Senaryo boş.'); if (l.length > EN_COK_SAHNE) dur(`En çok ${EN_COK_SAHNE} bölüm olabilir.`);
  const uzun = l.findIndex((x) => x.length > SINIR.anlati || sureTahmini(x) > 58); if (uzun >= 0) dur(`${uzun + 1}. bölüm yaklaşık ${Math.round(sureTahmini(l[uzun]!))} saniye sürer. Bir bölüm en çok 60 saniyedir: kısalt veya araya yalnız --- yazan bir satır koyarak böl.`);
  if (!s.degistir && (p.sahneler.some((x) => x.ses) || (await api.sonVideo(p.id)))) { const neden = metinKorunur(p.sahneler.flatMap((x) => (x.ses?.duyulan.length ? x.ses.duyulan : x.anlati.split(/\s+/).filter(Boolean).map((soz) => ({ soz, bas: 0, son: 0 })))), l.join(' '), p.cizim.tur === 'hazir' ? '' : p.karakter.ad.trim()); if (neden) dur(neden); }
  const fazla = p.sahneler.slice(l.length).filter((x) => x.ses).length;
  d.degistir(() => { l.forEach((anlati, i) => { const x = (p.sahneler[i] ??= bosSahne()); x.anlati = anlati; x.sesten = false; if (x.ses) x.ses = { ...x.ses, metin: anlati }; }); while (p.sahneler.length > l.length && !p.sahneler.at(-1)!.ses) p.sahneler.pop(); }); await kaydet(); const sure = l.reduce((t, x) => t + sureTahmini(x), 0);
  return { metin: [`Senaryo yazıldı: ${cumleSayisi()} cümle, okununca yaklaşık ${Math.round(sure)} saniye.`, p.sahneler.some((x) => x.ses) ? 'Kayıtlı ses duruyor. Senaryo sesten farklıysa altyazı da farklı olur.' : '', fazla ? `${fazla} eski bölümün sesi durduğu için o bölümler de duruyor.` : ''].filter(Boolean).join('\n') };
}

// ---- ses ----
type Ses = NonNullable<Sahne['ses']>;
/** Kişinin hiç değişmeyen kaydı; temizlenmiş ses seçiliyse öbür dosyadadır. */
const hamDosya = (x: Ses) => (x.temiz ? x.oteki!.dosya : x.dosya);
/** Sesi temizler. Olmazsa ham kayıtla devam edilir, neden döner. */
async function temizle(s: Sahne): Promise<string> { haber('Ses temizleniyor.'); try { await d.sesTemizle(s); return ''; } catch (h) { console.error(h); return 'Ses temizlenemedi, kayıt olduğu gibi kullanılıyor.'; } }
async function ses(): Promise<Sonuc> {
  const { s, ek } = is; bilinen(s, ['dosya', 'bolum'], 'ses komutu'); const yol = yazi(s.dosya) || ek.join(' '); if (!yol) return { metin: sesDurumu() }; const i = bolumNo(s), x = d.proje.sahneler[i]!; haber('Ses açılıyor.'); const f = await dosyaAl(yol), pcm = await sesAc(f, true); await d.sesKoy(x, pcm, f.name); const not = await temizle(x); await kaydet();
  return { metin: [`Ses kondu: ${f.name}, ${sn(x.ses!.sureMs)} saniye.${not ? '' : ' Gürültüsü ve uzun durakları temizlendi, ham kayıt duruyor.'}`, not].filter(Boolean).join('\n') };
}
const sesDurumu = () => d.proje.sahneler.map((s, i) => `${d.proje.sahneler.length > 1 ? `${i + 1}. bölüm: ` : ''}${s.ses ? `${s.ses.ad}, ${sn(s.ses.sureMs)} saniye` : 'ses yok'}`).join('\n');

// ---- ayikla ----
const METIN_ISTE = 'Bu kaydın yazısı yok, yazı olmadan altyazı ve görsel konamaz. Uydurma, kişiye sor: "Kayıtta ne söyledin? Altyazı için bana yazar mısın?" Cevabını dosyaya yaz, sonra: senaryo dosyalar/<o dosya>.txt';
/** Sesi yazıya döken parçayı ilk kullanımda programa indirtir. Olmazsa nedeni döner. */
async function yaziParcasi(): Promise<{ neden: string; kapan?: boolean }> {
  let y = await api.yaziDurumu(); if (y.hazir) return { neden: '' }; const mb = Math.round(y.toplam / 1e6); haber(`Sesi yazıya döken parça iniyor, ${mb} MB. Bir kez iner. Ses bu bilgisayardan çıkmaz.`); y = await api.yaziIndir();
  for (; !y.hazir; y = await api.yaziDurumu()) {
    if (y.hata === 'ARS-701') return { kapan: true, neden: `Sesi yazıya döken parça inemedi, internete ulaşılamadı. Kişiye söyle: "Sesini yazıya dökmek için ${mb} MB'lık bir dosya inecek ama buradan indiremiyorum. Bu klasördeki Arsevan-Studio dosyasına çift tıkla. Siyah bir pencere açılır, onu kapatma. Program tarayıcında açılınca bana 'açtım' yaz." Sonra: ayikla. Beklemek istemezse bu adım atlanır, tekrarlar seste kalır.` };
    if (y.hata || !y.iniyor) return { neden: `Sesi yazıya döken parça kurulamadı${y.hata ? `: ${new ArsHata(y.hata).message}` : ''}. Kişiye söyle: "Sesinde takıldığın veya iki kez söylediğin yerleri kesemedim, kaydın olduğu gibi duruyor."` }; haber(`Yazıya döken parça iniyor: yüzde ${Math.floor((y.inen / y.toplam) * 100)}`, false); await new Promise((r) => setTimeout(r, 400));
  } return { neden: '' };
}
async function yaziyaDok(s: Sahne): Promise<string> {
  const bas = performance.now(), yaz = () => haber(`Ses yazıya dökülüyor, ${Math.round((performance.now() - bas) / 1000)} saniye oldu.`); haber('Ses yazıya dökülüyor.'); const z = setInterval(yaz, 20_000);
  try { await d.sesDok(s, new AbortController().signal); return ''; } catch (h) { console.error(h); return h instanceof ArsHata ? h.message : 'Ses yazıya dökülemedi.'; } finally { clearInterval(z); }
}
interface Ham { taslak: string; bolum: number; /** kesilmemiş kayıt ve yazısı */ ham: Ses; anlati: string; sesten: boolean; /** kesilince oluşan ham ses ve yazı */ kesik: string; kalan: string }
const hamlar = (): Ham[] => (Array.isArray(is.hafiza.ham) ? (is.hafiza.ham as Ham[]) : []), hamKaydi = (i: number) => { const x = d.proje.sahneler[i]!.ses; return hamlar().find((h) => x && h.taslak === d.proje.id && h.bolum === i && h.kesik === hamDosya(x)); };
/** Aralıklar ham kaydın zamanıyladır. Ses, duyulan sözler ve yazı birlikte kısalır; ses yeniden temizlenir. */
async function kesVeKoy(i: number, l: readonly Pick<Kesim, 'basMs' | 'bitMs'>[]): Promise<{ hafiza: Record<string, unknown>; atilan: number }> {
  const s = d.proje.sahneler[i]!, eski = s.ses!, once = hamKaydi(i), { anlati, sesten } = s, pcm = eski.temiz ? await sesAc(await d.dosyaOku(hamDosya(eski))) : d.sahneSesi(i)!.pcm, sure = (pcm.length / HZ) * 1000, araliklar = duzenle(l.map((x) => ({ basMs: x.basMs <= 30 ? 0 : sessizeKaydir(pcm, HZ, x.basMs), bitMs: x.bitMs >= sure - 30 ? sure : sessizeKaydir(pcm, HZ, x.bitMs) })), sure), atilan = araliklar.reduce((t, [a, b]) => t + b - a, 0); if (!araliklar.length) dur('Kesilecek yer sesin dışında kaldı.'); if (sure - atilan < 1000) dur('Bu kesimden sonra ses kalmıyor.');
  const y = eski.duyulan.length ? sozKes(eski.duyulan, anlati, araliklar) : { duyulan: [], yazi: anlati }; await d.sesKoy(s, kes(pcm, HZ, araliklar), eski.ad); d.degistir(() => { s.anlati = y.yazi; s.ses = { ...s.ses!, duyulan: y.duyulan, metin: y.yazi }; }); await kaydet(); await temizle(s);
  const yeni: Ham = { taslak: d.proje.id, bolum: i, ham: once?.ham ?? eski, anlati: once?.anlati ?? anlati, sesten: once?.sesten ?? sesten, kesik: hamDosya(s.ses!), kalan: y.yazi }; return { atilan, hafiza: { ...is.hafiza, ham: [...hamlar().filter((h) => h.taslak !== d.proje.id || h.bolum !== i), yeni].slice(-40) } };
}
const kesilen = (l: readonly Kesim[]) => l.map((k) => `  "${k.metin}" (${k.neden === 'dolgu' ? 'düşünürken çıkan ses' : 'iki kez söyledin, ilkini kestim'})`);
/** Emin olunmayan tekrarlar. */
function supheli(x: Sahne): string[] {
  const l = supheBul(x.ses!.duyulan.map((k) => ({ kelime: k.soz, basMs: k.bas, bitMs: k.son })), x.sesten ? '' : x.anlati);
  return l.length ? ['Emin olamadım, bak. Bunları kesmedim, iki ayrı cümle de olabilir:', ...l.map((y) => `  "${y.ilk.metin}"  /  "${y.sonra.metin}"`), `Takılmaysa ilkini sözüyle kes, örneğin: ${komutYaz(`ayikla --kes "${l[0]!.ilk.metin}"`)}`] : [];
}
/** Sözün seste ilk geçtiği yer, ham kaydın zamanıyla. */
function sozYeri(x: Ses, soz: string): Pick<Kesim, 'basMs' | 'bitMs'> {
  const a = soz.split(/\s+/).map(yalin).filter(Boolean), l = x.duyulan.map((k) => yalin(k.soz)), i = l.findIndex((_, n) => a.length > 0 && a.every((w, j) => l[n + j] === w)); if (i < 0) return dur(`"${soz}" seste duyulmadı. "ayikla" komutunun yazdığı sözlerden aynen al.`);
  const son = x.duyulan[i + a.length - 1]!.son, sonra = x.duyulan[i + a.length]; return { basMs: x.duyulan[i]!.bas, bitMs: sonra ? Math.min(sonra.bas, son + 400) : son };
}
async function ayikla(): Promise<Sonuc> {
  const { s } = is; bilinen(s, ['kes', 'geri', 'bolum'], 'ayikla komutu'); sesli();
  if (s.geri) { const i = bolumNo(s), h = hamKaydi(i) ?? dur('Bu bölümde kesilmiş bir ses yok, kayıt ilk hâliyle duruyor.'); d.degistir((p) => { const x = p.sahneler[i]!; if (x.anlati === h.kalan) Object.assign(x, { anlati: h.anlati, sesten: h.sesten }); x.ses = h.ham; }); await kaydet(); return { metin: `Kesilen yerler geri geldi. Ses ${sn(h.ham.sureMs)} saniye.` }; }
  if (s.kes) { const i = bolumNo(s), { temiz, harita } = d.proje.sahneler[i]!.ses ?? dur('Bu bölümde ses yok.'), ham = (ms: number) => (temiz ? hamaCevir(harita, ms) : ms), l = !/^[\d.,;\s-]+$/.test(yazi(s.kes)) ? [sozYeri(d.proje.sahneler[i]!.ses!, yazi(s.kes))] : yazi(s.kes).split(/[;\s]+/).filter(Boolean).map((x) => { const m = /^([\d.,]+)-([\d.,]+)$/.exec(x), a = Number(m?.[1]?.replace(',', '.')) * 1000, b = Number(m?.[2]?.replace(',', '.')) * 1000; return a < b ? { basMs: ham(a), bitMs: ham(b) } : dur('--kes için saniye aralığı yaz, örneğin "3.2-5.1" veya "3.2-5.1 8-9.4".'); }), { atilan, hafiza } = await kesVeKoy(i, l); await kaydet(); return { hafiza, metin: `${sn(atilan)} saniye kesildi, ses ${sn(d.proje.sahneler[i]!.ses!.sureMs)} saniye oldu.\n${duyulanYaz(i)}Ham kayıt duruyor. Geri almak için: ayikla --geri` }; }
  const m: string[] = [], bak = d.proje.sahneler.some((x) => x.ses && !x.ses.duyulan.length) ? await yaziParcasi() : { neden: '' }; if (bak.neden) m.push(bak.neden);
  for (const [i, x] of d.proje.sahneler.entries()) {
    if (!x.ses) continue; if (d.proje.sahneler.length > 1) m.push(`${i + 1}. bölüm:`); const neden = x.ses.duyulan.length || bak.neden ? '' : await yaziyaDok(x); if (neden) m.push(neden);
    if (!x.ses.duyulan.length) { m.push(`Konuşulan parçalar (saniye): ${obekBul(d.sahneSesi(i)!.zarf, 280).map((o) => `${sn(o.bas)}-${sn(o.son)}`).join('  ')}`, x.anlati.trim() ? `Senaryoda ${cumlelereBol(x.anlati).length} cümle var. Kişi nerede takıldığını söylerse kes: ayikla --kes "3.2-5.1"` : METIN_ISTE); continue; }
    const l = tekrarBul(x.ses.duyulan.map((k) => ({ kelime: k.soz, basMs: k.bas, bitMs: k.son })), x.sesten ? '' : x.anlati); if (l.length) { const { hafiza } = await kesVeKoy(i, l); is.hafiza = hafiza; m.push('Kişiye söyle: "Sesinden şunları kestim, geri istediğin olursa söyle."', ...kesilen(l), 'Geri almak için: ayikla --geri'); } else m.push('Kesin takılma veya tekrar bulunmadı.'); m.push(...supheli(x));
    m.push(duyulanYaz(i).trimEnd()); if (x.sesten) m.push('Bu yazı altyazı olur. Yanlış duyulan söz varsa düzeltilmiş metnin tamamını dosyaya yaz, sonra: senaryo dosyalar/<o dosya>.txt'); else if (benzerlik(x.ses.duyulan, x.anlati) < 0.7) m.push(`Senaryo seste söylenenden farklı. Seste duyulan: ${metinYap(x.ses.duyulan)}`);
  } await kaydet(); return { metin: m.join('\n'), hafiza: is.hafiza, ...(bak.kapan ? { kapan: true } : {}) };
}
/** Kalan sesin cümleleri ve zamanları; ajan duyulmayan veya fazla kalan yeri buradan görür. */
function duyulanYaz(i: number): string {
  const l = sahneKelimeleri(d.proje.sahneler[i]!); if (!l.length) return ''; const c: string[] = []; let bas = 0; l.forEach((k, n) => { if (/[.!?…]["”']?$/.test(k.soz) || n === l.length - 1) { c.push(`  ${metinYap(l.slice(bas, n + 1))}`); bas = n + 1; } }); return `Seste kalan:\n${c.join('\n')}\n`;
}

// ---- kurgu ----
const CUMLE_ALANI = ['no', 'kamera', 'hareket', 'gecis', 'efekt', 'vurgu', 'gorsel', 'sahne', 'ayar', 'yer'] as const, GENEL = ['stil', 'zemin', 'fon', 'renk', 'cizgi', 'arka', 'muzik'] as const;
const YOK = new Set(['', 'yok', 'otomatik']), bosOlabilir = <T extends string>(ad: string, v: unknown, l: readonly T[]): T | '' => (v === '' || v === 'otomatik' ? '' : sec(ad, v, l));
async function genelKur(x: Record<string, unknown>) {
  const p = d.proje; if (x.stil !== undefined) { const v = sec('stil', x.stil, cekimli() ? anahtar(STILLER) : [...anahtar(STILLER), 'yok']); d.degistir(() => { p.kurgu.stil = v; }); } for (const [ad, tablo] of [['fon', FONLAR], ['renk', RENKLER], ['cizgi', CIZGILER]] as const) if (x[ad] !== undefined) { const v = sec(ad, x[ad], Object.keys(tablo)); d.degistir(() => { Object.assign(p.tarz, { [ad]: v }); }); }
  if (x.zemin !== undefined) { const v = sec('zemin', x.zemin, anahtar(ZEMINLER)); d.degistir(() => { p.tarz.zemin = v; p.tarz.resim = ''; }); } if (x.arka !== undefined) { if (YOK.has(String(x.arka))) d.degistir(() => { p.tarz.resim = ''; }); else await d.resimKoy(-1, await dosyaAl(String(x.arka))); }
  if (x.muzik !== undefined) { if (YOK.has(String(x.muzik))) d.degistir(() => { p.kurgu.muzik = p.kurgu.muzikAdi = ''; }); else { const f = await dosyaAl(String(x.muzik)); await muzikAc(f); const ad = await d.muzikAc(f); d.degistir(() => { p.kurgu.muzik = ad; p.kurgu.muzikAdi = f.name; }); } }
}
/** Cümlenin yalnız yazılan alanları değişir. Boş veya "otomatik" yazılan alanı program seçer. */
async function cumleKur(x: Record<string, unknown>, l: readonly FilmCumlesi[]) {
  const c = l[Number(x.no) - 1] ?? dur(`${String(x.no)}. cümle yok. Bu videoda ${l.length} cümle var.`), yer = `${String(x.no)}. cümlede`; bilinen(x, CUMLE_ALANI, yer); const y: Partial<ReturnType<typeof duzenAl>> = {};
  if (x.kamera !== undefined) y.kadraj = bosOlabilir(`${yer} kamera`, x.kamera, anahtar(KADRAJLAR)); if (x.hareket !== undefined) y.hareket = bosOlabilir(`${yer} hareket`, x.hareket, anahtar(HAREKETLER)); if (x.gecis !== undefined) y.gecis = bosOlabilir(`${yer} gecis`, x.gecis, anahtar(GECISLER)); if (x.efekt !== undefined) y.efekt = bosOlabilir(`${yer} efekt`, x.efekt, EFEKTLER); if (x.vurgu !== undefined) y.vurgu = String(x.vurgu).slice(0, 60);
  if (x.gorsel !== undefined) { y.resim = YOK.has(String(x.gorsel)) ? '' : await d.gorselSakla(await dosyaAl(String(x.gorsel))); y.tarif = y.sahne = y.ayar = ''; }
  if (x.sahne !== undefined) { const ad = String(x.sahne); if (YOK.has(ad)) y.sahne = y.ayar = ''; else { if (!is.sahneler.includes(ad)) dur(`sahneler/${ad}.js yok. Var olanlar: ${is.sahneler.join(', ')}. Yenisini yazmak için sahneler/OKU.md dosyasını oku.`); await ozelAc(ad); y.sahne = ad; y.resim = y.tarif = ''; y.yer = 'tam'; } }
  if (x.ayar !== undefined) { y.ayar = JSON.stringify(nesne(x.ayar)); if (y.ayar.length > 4000) dur(`${yer} "ayar" çok uzun.`); } if (x.yer !== undefined) y.yer = sec(`${yer} yer`, x.yer, anahtar(YERLESIMLER)); const sahne = d.film()[c.sahne]!.sahne; d.degistir(() => { Object.assign(duzenAl(sahne, c), y); });
}
/** Çekim listesi değişmeden önceki hâl: proje ve değişen çekimlerin eski kareleri. */
interface OncekiHal { cekimler: Proje['cekimler']; kareler: Map<Proje['cekimler'][number], Uint8ClampedArray[]> }
/** Çekimin dört anından küçük kare; iki hâli karşılaştırmak için. */
function cekimKareleri(f: Film, ayar: Proje['cekimler'][number]): Uint8ClampedArray[] {
  const l = f.cekim!.cekimler.filter((x) => x.ayar === ayar); if (!l.length) return []; const bas = l[0]!.bas, son = l.at(-1)!.son, kare = document.createElement('canvas'), t = document.createElement('canvas'); kare.width = EN; kare.height = BOY; t.width = EN / 4; t.height = BOY / 4; const k = kare.getContext('2d')!, c = t.getContext('2d', { willReadFrequently: true })!;
  return [0.15, 0.4, 0.65, 0.9].map((o) => { k.reset(); filmCiz(k, cizer, f, Math.min(f.kareler - 1, Math.round(((bas + (son - bas) * o) * f.fps) / 1000)), d.proje, d.oyuncu!); c.drawImage(kare, 0, 0, t.width, t.height); return c.getImageData(0, 0, t.width, t.height).data; });
}
/** Yeni listede ayarı değişen çekimlerin eski karelerini saklar. Değişen yoksa null. */
async function oncekiHal(v: unknown, malzeme: Record<string, unknown>): Promise<OncekiHal | null> {
  const eski = d.proje.cekimler; if (!eski.length || !d.film().length) return null; const l = degisenler(eski, cekimleriOku(v, pozAdlari(), ifadeAdlari(), kuklaMi(d.proje.cizim) ? malzemeOku(malzeme, d.proje.malzeme) : null)); if (!l.length) return null;
  try { const f = await film(); return { cekimler: eski, kareler: new Map(l.slice(0, 12).map(([, e]) => [eski[e]!, cekimKareleri(f, eski[e]!)])) }; } catch { return null; }   // eski hâl çizilemiyorsa karşılaştırılmaz
}
function ayniKalan(once: OncekiHal, f: Film): string[] {
  if (!f.cekim) return []; const p = d.proje; return degisenler(once.cekimler, p.cekimler).flatMap(([y, e]) => { const a = once.kareler.get(once.cekimler[e]!), b = a?.length ? cekimKareleri(f, p.cekimler[y]!) : []; return a && b.length === a.length && b.length && a.every((x, i) => x.every((n, j) => n === b[i]![j])) ? [ayniYaz(y + 1, once.cekimler[e]!, p.cekimler[y]!, p.malzeme)] : []; });
}
/** Çekim listesini, sahnenin mekânlarını ve eşyalarını koyar. Resimler taslağa olduğu gibi kopyalanır; aynı resim bir kez saklanır. */
async function cekimKoy(v: unknown, g: Record<string, unknown>) {
  const p = d.proje, once = kuklaMi(p.cizim) ? malzemeYollari(p.malzeme) : [], m = kuklaMi(p.cizim) ? malzemeOku(g, p.malzeme) : null, l = cekimleriOku(v, pozAdlari(), ifadeAdlari(), m), adlar = new Map<string, string>(), y = [...new Set([...yollar(l), ...(m ? malzemeYollari(m).filter((x) => !once.includes(x)) : [])])], yeni = (yol: string) => adlar.get(yol) ?? yol;
  for (const [i, yol] of y.entries()) { haber(`Resimler alınıyor: ${i + 1}/${y.length}`, false); adlar.set(yol, (await resimSakla(yol)).dosya); } d.degistir(() => { p.cekimler = yollariDegis(l, yeni); if (m) p.malzeme = projeCoz({ malzeme: malzemeDegis(m, yeni) }, p.id).malzeme; });
}
/** Filmdeki bütün sözler, videodaki zamanıyla. */
const filmSozleri = (f: Film) => f.cekim!.cekimler.flatMap((x) => x.sozler), sahnesi = (f: Film) => (f.sahne && f.oyun ? { plan: f.sahne.plan, oyun: f.oyun.oyun } : null);
/** Videoya girmeyen çekimler ve uymayan çizimler, ne yapılacağıyla. */
const uyarilar = (f: Film): string[] => [...sahneUyarilari(f.oyun?.oyun), ...(f.cekim ? [...bulunamayanYaz(f.cekim, f.sahne?.plan.bulunamayan), ...dusenYaz(f.cekim, d.proje.cekimler.filter((x) => !f.sahne || x.resim))] : []), ...(f.sorunlar.length ? ['Uymayan çizimler, bunlar videoda kullanılmaz:', ...f.sorunlar.map((x) => `  ${filmSorunu(x, d.proje.cekimler, pozAdlari(), d.proje.malzeme)}`)] : [])];
async function kurgu(): Promise<Sonuc> {
  const { s } = is, p = d.proje; bilinen(s, ['dosya', 'sifirla', 'cumle', ...GENEL, ...CUMLE_ALANI.filter((x) => x !== 'no' && x !== 'ayar')], 'kurgu komutu'); const degisti = Object.keys(s).length > 0, not: string[] = []; let once: OncekiHal | null = null;
  let v: Record<string, unknown> = Object.fromEntries(GENEL.filter((a) => s[a] !== undefined).map((a) => [a, s[a]])), l: Record<string, unknown>[] = [], cekimler: unknown, malzeme: Record<string, unknown> = {};
  if (s.dosya) { let j: unknown; try { j = JSON.parse((await (await dosyaAl(yazi(s.dosya))).text()).replace(/^\uFEFF/, '')); } catch (h) { return dur(h instanceof ArsHata ? h.message : `Kurgu dosyası okunamadı: ${(h as Error).message}`); } const { cumleler, cekimler: c, ...kalan } = nesne(j); bilinen(kalan, [...GENEL, ...MALZEME, 'cekimler', 'cumleler'], 'Kurgu dosyası'); malzeme = Object.fromEntries(MALZEME.filter((a) => kalan[a] !== undefined).map((a) => [a, kalan[a]])); for (const a of MALZEME) delete kalan[a]; v = { ...kalan, ...v }; l = Array.isArray(cumleler) ? cumleler.map(nesne) : []; cekimler = c; }
  if (s.cumle) l.push({ no: s.cumle, ...Object.fromEntries(CUMLE_ALANI.filter((a) => a !== 'no' && s[a] !== undefined).map((a) => [a, s[a]])) });
  // Bir video ya cümle cümle ya çekim çekim kurulur. İkisi karışırsa hangisinin geçtiği belli olmaz
  if (l.length && (p.cizim.tur === 'set' || kuklaMi(p.cizim) || (cekimler === undefined ? p.cekimler.length : !Array.isArray(cekimler) || cekimler.length))) dur('Bu videonun kurgusu çekim listesiyle yapılıyor, "cumleler" kullanılmaz. Değişikliği kurgu dosyasındaki "cekimler" listesine yaz.');
  if (Object.keys(malzeme).length) { if (!kuklaMi(p.cizim)) dur(`"${Object.keys(malzeme)[0]}" yalnız parça kağıtlarıyla çizilen karakterde kullanılır. Bu karakterde sahneyi "resim" ile ver.`); if (cekimler === undefined) dur('Kurgu dosyasında "cekimler" listesi yok. Mekân ve eşya onunla birlikte yazılır.'); }
  if (s.sifirla) d.degistir(() => { p.malzeme = projeCoz({}, p.id).malzeme; p.cekimler = []; for (const x of p.sahneler) x.duzen = []; });
  if (s.dosya) is.hafiza = { ...is.hafiza, kurgular: Object.fromEntries([...Object.entries(nesne(is.hafiza.kurgular)).filter(([a]) => a !== p.id), [p.id, yazi(s.dosya)]].slice(-40)) };   // video sonradan açılınca kendi kurgu dosyası söylenir
  if (cekimler !== undefined) { if (sesli() && !p.sahneler.some((x) => x.ses && x.anlati.trim())) dur('Bu sesin yazısı yok, çekimler söze bağlanamaz. Önce: ayikla'); once = await oncekiHal(cekimler, malzeme); await cekimKoy(cekimler, malzeme); if (p.cekimler.length) v.stil ??= 'komik'; }
  await genelKur(v); if (l.some((x) => x.hareket !== undefined)) not.push('"hareket" artık gerekmiyor, kollar bükülmüyor.');
  if (l.length) { const c = (await film()).kurgu?.cumleler ?? dur('Kurgu kapalı. Önce bir stil seç: kurgu --stil sakin'); if (!c.some((x) => x.metin)) dur('Bu sesin yazısı yok. Önce söylenenleri senaryo komutuyla yaz.'); for (const x of l) { haber(`${String(x.no)}. cümle ayarlanıyor.`, false); await cumleKur(x, c); } }
  if (degisti) { await d.hazirla(); ozelDenetle(); await kaydet(); } let f: Film; try { f = await film(); } catch (h) { if (!degisti) throw h; console.error(h); return { metin: `Kurgu kaydedildi. Çekimler daha gösterilemiyor: ${hataYaz(h)}` }; } if (once) not.push(...ayniKalan(once, f)); const k = f.kurgu, plan = f.cekim, ad = (x: FilmCumlesi) => { const g = k!.cekimler.find((e) => x.basMs >= e.bas - 1 && x.basMs < e.son)?.gorsel; return g ? `, ${g.ozel ? `sahne ${g.ozel.ad}` : 'görsel'} ${g.yer}` : ''; };
  const bas = `Stil: ${p.kurgu.stil}. Yer: ${[...new Set(f.sahne?.plan.mekanlar.map((x) => x.ad))].join(', ') || (p.tarz.resim ? 'kendi resmi' : p.tarz.zemin)}. Müzik: ${p.kurgu.muzikAdi || 'yok'}. Süre: ${sn((f.kareler / f.fps) * 1000)} sn.`, ortak = `stil: ${anahtar(STILLER).join(', ')}${plan ? '' : ', yok'}. zemin: ${anahtar(ZEMINLER).join(', ')}. gecis: ${anahtar(GECISLER).join(', ')}. efekt: ${EFEKTLER.join(', ')}.`;
  const g = sahnesi(f); if (g) return { metin: [...not, ...uyarilar(f), bas, ...sahneYaz(g, filmSozleri(f)), sahneOzeti(g)].join('\n') };
  if (plan) return { metin: [...not, ...uyarilar(f), ...(plan.cekimler.some((x) => x.sozler.length) ? [] : ['Bu sesin yazısı yok, o yüzden sözler görünmüyor. Önce: ayikla']), bas, ...planYaz(plan), planOzeti(plan), ...(degisti ? [] : ['', `Seçenekler. poz: ${pozAdlari().join(', ') || 'yok'}. kamera: ${KAMERALAR.join(', ')}. ${ortak}`])].join('\n') };
  return { metin: [...not, bas, ...(k ? k.cumleler.map((x, i) => `${i + 1}. ${sn(x.basMs)}-${sn(x.sonMs)} sn ${x.metin || '(yazısı yok)'}\n   kamera ${x.kadraj}, geçiş ${x.gecis}${x.vurgu ? `, vurgu "${x.vurgu}"` : ''}${ad(x)}`) : ['Kurgu kapalı, video sade çıkar.']), ...(degisti ? [] : ['', `Seçenekler. kamera: ${anahtar(KADRAJLAR).join(', ')}. ${ortak} yer: ${anahtar(YERLESIMLER).join(', ')}. sahne: ${is.sahneler.join(', ')}.`])].join('\n') };
}

// ---- kareler, video ----
async function kareler(): Promise<Sonuc> {
  const { s } = is; bilinen(s, ['an', 'cekim', 'cumle'], 'kareler komutu'); haber('Kareler çiziliyor.'); const f = await film(), son = f.kareler - 1, k = f.kurgu, plan = f.cekim, o = d.oyuncu!, l: { ms: number; etiket: string; soz: string }[] = [], ekle = (ms: number, e = '', soz = '') => { l.push({ ms, etiket: `${sn(ms)} sn${e}`, soz }); }; let cikti = 'kareler.png';
  const g = sahnesi(f), sozler = g ? filmSozleri(f) : []; if (s.cekim && !plan) dur('Bu videoda çekim listesi yok. Cümleye bakmak için: kareler --cumle <no>'); if (s.cumle && plan) dur('Bu video çekimlerle kuruluyor. Birine bakmak için: kareler --cekim <no>');
  if (s.an) for (const x of yazi(s.an).split(/[\s;]+/).filter(Boolean)) { const ms = Number(x.replace(',', '.')) * 1000; if (!(ms >= 0)) dur('--an için saniye yaz, örneğin "1.5 4 7.2".'); ekle(ms, '', plan?.cekimler.flatMap((c) => c.sozler).find((w) => ms >= w.bas && ms < w.son)?.soz); }
  else if (g && s.cekim) { const c = g.plan.gruplar[Number(s.cekim) - 1] ?? dur(`${String(s.cekim)}. söz yok. Bu videoda ${g.plan.gruplar.length} söz var.`); for (let i = 0; i < 10; i++) { const ms = c.bas + ((c.son - c.bas) * (i + 0.5)) / 10; ekle(ms, '', sozler.find((w) => ms >= w.bas && ms < w.son)?.soz); } cikti = `kareler-cekim-${Number(s.cekim)}.png`; }
  else if (g) for (const x of sahneAnlari(g, sozler)) ekle(x.ms, `, ${x.no}. söz`, x.soz);
  else if (plan && s.cekim) { const c = plan.cekimler[Number(s.cekim) - 1] ?? dur(`${String(s.cekim)}. çekim yok. Bu videoda ${plan.cekimler.length} çekim var.`); for (let i = 0; i < 10; i++) { const ms = c.bas + ((c.son - c.bas) * (i + 0.5)) / 10; ekle(ms, '', c.sozler.find((w) => ms >= w.bas && ms < w.son)?.soz); } cikti = `kareler-cekim-${Number(s.cekim)}.png`; }
  else if (plan) plan.cekimler.forEach((c, i) => { const not = cekimNotu(plan, i); for (const x of cekimAnlari(c)) ekle(x.ms, `, ${i + 1}. çekim${x.not || not ? `, ${x.not || not}` : ''}`, x.not === 'söz bitince' ? '' : cekimSozu(c)); });
  else if (s.cumle) { const c = k?.cumleler[Number(s.cumle) - 1] ?? dur(`${String(s.cumle)}. cümle yok.`), bas = c.kes, bit = k!.cumleler[Number(s.cumle)]?.kes ?? c.sonMs + 300; for (let i = 0; i < 8; i++) ekle(bas + ((bit - bas) * (i + 0.5)) / 8); cikti = `kareler-cumle-${Number(s.cumle)}.png`; }
  else if (k) for (const [i, c] of k.cumleler.slice(0, 30).entries()) { ekle(c.basMs + Math.min(900, (c.sonMs - c.basMs) * 0.6), `, ${i + 1}. cümle`, c.metin); const x = k.cekimler.find((e) => c.basMs >= e.bas - 1 && c.basMs < e.son); if (x?.gorsel?.ozel && c.sonMs - c.basMs > 1500) ekle(c.sonMs - 150, `, ${i + 1}. cümle sonu`); } else for (let i = 0; i < 10; i++) ekle((son / f.fps) * 1000 * ((i + 0.5) / 10));
  if (!l.length) dur('Gösterilecek kare yok.'); await pafta(cikti, l.map((x) => ({ etiket: x.etiket, soz: x.soz, ciz: (c) => { haber('Kareler çiziliyor.', false); filmCiz(c, cizer, f, Math.min(son, Math.max(0, Math.round((x.ms * f.fps) / 1000))), d.proje, o); } })), l.length < 5 ? l.length : 5, l.length === 1 ? EN : l.length > 40 ? 220 : 300); ozelDenetle(); hatirla('kareler', { iz: icerikIzi(d.proje) });
  return { metin: [...uyarilar(f), `${l.length} kare: calisma/${cikti}. Aç ve bak. Kare, videoda çıkacak karenin aynısıdır.`, ...(plan && !s.an && !s.cekim ? [g ? sahneOzeti(g) : planOzeti(plan), 'Kendine sor: sesi kapatsam bu videodan hikâye anlaşılır mı? Eşya doğru sözde mi geliyor, karakterin ayağı yere basıyor mu, yazı yüzü kapatıyor mu?'] : [])].join('\n') };
}
/** Videonun içeriği ve programın sürümü; program yenilenince video da yeniden yapılır. */
async function videoIzi(p: Proje, olcek: Olcek): Promise<string> { const l = [...new Set(p.sahneler.flatMap((s) => s.duzen.map((x) => x.sahne)))].filter(Boolean), m = await Promise.all(l.map((ad) => fetch(`/api/sahne/${ad}.js`).then((y) => y.text()))); return parmakIzi(new TextEncoder().encode([icerikIzi(p), olcek, import.meta.url.split('/').at(-1), ...m].join('\n'))); }
/** Videoda kaç çekim, kaç sahne var? */
function videoOzeti(f: Film): string { const g = sahnesi(f); if (g) return sahneOzeti(g); if (f.cekim) return planOzeti(f.cekim); if (!f.kurgu) return 'Kurgu kapalı, sade video.'; const n = f.kurgu.cekimler.filter((x) => x.gorsel).length; return `${f.kurgu.cumleler.length} cümle, ${n ? `${n} görsel girdi` : 'görsel yok'}.`; }
/** Ağzı gösterilmemiş resimle video yapılmaz; tahmin edilen ağız göğse düşebiliyordu. */
function agizli() { const c = d.proje.cizim; if (c.tur === 'tek' && !c.agiz) dur('Video yapılmadı: karakterin ağzının yeri belli değil. calisma/karakter-noktalar.png resmini aç, ağzın ortasını yüzde olarak oku ve yaz. Örnek: karakter --agiz "50 14"'); }
async function video(): Promise<Sonuc> {
  const { s } = is, p = d.proje; bilinen(s, ['fps', 'hizli', 'yeniden'], 'video komutu'); const olcek: Olcek = s.hizli ? 1 : OLCEKLER[0]; agizli(); const f = await film(); if (f.cekim?.bulunamayan.length) dur(`Video yapılmadı. ${bulunamayanYaz(f.cekim, f.sahne?.plan.bulunamayan).join('\n')}`); ozelDenetle(); if (s.fps) { const fps = Number(sec('--fps', s.fps, ['24', '30'])) as 24 | 30; d.degistir(() => { p.fps = fps; }); } if (p.adim !== 3) d.degistir(() => { p.adim = 3; }); await kaydet();
  const iz = await videoIzi(p, olcek), once = nesne(is.hafiza.video), eski = once.taslak === p.id && once.iz === iz && !s.yeniden ? await api.sonVideo(p.id) : null; if (eski && eski.id === once.id) return { video: { id: eski.id, ad: eski.ad }, metin: `Son videodan beri bir şey değişmedi, aynı video.\n${videoOzeti(f)}` };
  const v = await videoUret({ olcek, proje: p, cizer, oyuncu: d.oyuncu!, sahneler: d.film(), muzik: d.muzik, dur: new AbortController().signal, basladi: () => undefined, goster: () => undefined, ilerleme: (a) => haber(a.ad === 'kontrol' ? 'Video denetleniyor.' : `Video hazırlanıyor: yüzde ${Math.floor((a.kare / a.toplam) * 100)}${a.kalanSn ? `. ${kalanSozu(a.kalanSn)}` : ''}`, a.ad === 'kontrol') }); try { ozelDenetle(); } catch (h) { dur(`${hataYaz(h)}\nVideo yapıldı ama bu sahnesi yarım kaldı, o yüzden "videolar" klasörüne konmadı.`); }
  return { video: { id: v.id, ad: v.ad }, hafiza: { ...is.hafiza, video: { taslak: p.id, id: v.id, iz } }, metin: `${[...uyarilar(f), videoOzeti(f)].join('\n')}` };
}

// ---- kontrol, yeni, ac ----
function kimOzeti(): string {
  const c = d.proje.cizim; if (c.tur === 'kukla') return `kendisi yürür, konuşur ve eşya tutar. Çizimleri: ${d.proje.karakter.klasor || 'programda'}`; if (c.tur === 'hazir' && d.proje.kendi && !d.proje.kendi.cizim && d.proje.kendi.ad.trim()) return 'çizimleri sürüyor'; if (kuklaMi(c)) return 'hazır karakter. Kendisi yürür, konuşur ve eşya tutar'; if (c.tur === 'set') return `çizilmiş karakter. Ağızlar: ${agizAdlari(c.resimler).join(', ')}. Pozlar: ${pozAdlari().join(', ') || 'yok'}`; return c.tur === 'tek' ? `tek resim${c.agiz ? '' : ', ağzının yeri gösterilmedi'}` : c.tur === 'katman' ? 'parçalı çizim' : `hazır karakter${pozAdlari().length ? `. Pozlar: ${pozAdlari().join(', ')}` : ''}`;
}
async function ozet(): Promise<string> {
  if (!d.proje.id) return 'Açık video yok. Yeni video için: yeni. Eski videolar için: yeni --eski';
  const p = d.proje, v = p.id ? await api.sonVideo(p.id).catch(() => null) : null, sesi = p.sahneler.some((s) => s.ses);
  return [`Karakter: ${p.karakter.ad}, ${kimOzeti()}`, `Senaryo: ${cumleSayisi() ? `${cumleSayisi()} cümle` : 'yok'}`, sesi ? `Ses: ${sesDurumu().replaceAll('\n', '; ')}` : 'Ses: yok', `Kurgu: ${p.kurgu.stil}${cekimli() ? `, çekim listesinde ${p.cekimler.length} çekim` : ''}`, `Video: ${v ? `${v.ad}${v.iz === icerikIzi(p) ? '' : ' (sonradan değişiklik yapıldı, yeniden yap)'}` : 'yok'}`].join('\n');
}
async function yeni(): Promise<Sonuc> {
  const { s, ek } = is; bilinen(s, ['eski', 'devam', 'karakter'], 'yeni komutu'); const l = (await api.taslaklar()).filter((t) => t.dolu);
  if (s.eski) return { metin: l.length ? `${l.slice(0, 15).map((t, i) => `${i + 1}. ${t.ad}, ${new Date(t.guncel).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${t.bitti ? ', videosu var' : ''}${t.id === d.proje.id ? ' (açık olan)' : ''}`).join('\n')}\nBirine dönmek için: yeni --devam <sıra>` : 'Eski video yok.' };
  if (s.devam) { const t = l[Number(s.devam) - 1] ?? dur('Bu sırada video yok. Listeyi gör: yeni --eski'); await d.yukle(await api.ac(t.id)); return { taslak: t.id, metin: `Açık video: ${t.ad}\n${await ozet()}` }; } if (ek.length) dur('yeni komutu ad almaz. Karakterin adı için: karakter --ad "Ad"');
  if (s.karakter) {
    const l_ = await cizilmisler(), k = karakterSec(l_, yazi(s.karakter)) ?? dur(l_.length ? `"${yazi(s.karakter)}" adlı karakter yok. Kayıtlı karakterler: ${l_.map((x) => x.ad).join(', ')}.` : 'Kayıtlı karakter yok. Yeni video için: yeni');
    await d.yukle(await api.karakterVideo(k.id)); hatirla('acildi', { an: Date.now() }); return { taslak: d.proje.id, metin: `Yeni video açıldı, karakteri ${k.ad}. Çizimleri aynı, yeniden çizilmez.` };
  }
  await d.yukle(bosProje()); d.degistir(() => undefined); await kaydet(); hatirla('acildi', { an: Date.now() }); return { taslak: d.proje.id, metin: 'Yeni video açıldı. Önceki videolar duruyor.' };
}
async function ac(): Promise<Sonuc> { const { s, ek } = is; bilinen(s, [], 'ac komutu'); const EKRAN = ['karakter', 'yer', 'ses', 'video'] as const, adim = EKRAN.indexOf(sec('ac', ek[0] ?? EKRAN[d.proje.adim]!, EKRAN)); d.degistir((p) => { p.adim = adim; }); await kaydet(); return { ac: true, metin: 'Kişiye bakacağı ekranı gösterdim.' }; }

// ---- sıradaki iş ----
const METINLER = metinleriOku(RESIM_METINLERI);
/** Komutlar arasında bu video için saklanan bilgi. */
const hatirla = (ad: string, v: Record<string, unknown>) => { is.hafiza = { ...is.hafiza, [ad]: { ...v, taslak: d.proje.id } }; }, hatirlanan = (ad: string): Record<string, unknown> => { const x = nesne(is.hafiza[ad]); return x.taslak === d.proje.id ? x : {}; };
const cizilenler = (): string[] => { const l = hatirlanan('cizilen').yollar; return Array.isArray(l) ? l.map(String) : []; };
const sesDosyalari = () => d.proje.sahneler.flatMap((x) => (x.ses ? [x.ses.dosya] : [])).join(' '), ayiklandi = () => !!sesDosyalari() && hatirlanan('ayikla').sesler === sesDosyalari(), suren = () => { const { cizim, kendi } = d.proje; return cizim.tur === 'hazir' && kendi && !kendi.cizim && !sesDosyalari() ? kendi.ad.trim() : ''; };
/** Programın kendi yapacağı işler: gelen kağıtları denetler, hepsi tuttuysa karakteri koyar, yeni sesin tekrarlarını keser. */
async function ilerle(): Promise<Sonuc> {
  const m: string[] = [], ad = suren(); if (ad) { const klasor = d.proje.karakter.klasor || bosKlasor(ad, is.dosyalar); if (!d.proje.karakter.klasor) await karakterBasla(ad, klasor); const k = await kagitBak(klasor); bakis = k.k.denetim; if (k.k.kukla && k.hal.l.every((x) => x.hal === 'tamam')) m.push(...await kuklaKoy(klasor, ad, k)); else m.push(...k.k.notlar); }
  if (sesDosyalari() && !ayiklandi()) { is.s = {}; const y = await ayikla(); is.hafiza = y.hafiza ?? is.hafiza; hatirla('ayikla', { sesler: sesDosyalari() }); m.push(y.metin); return { ...y, metin: m.join('\n') }; } return { metin: m.join('\n') };
}
/** Bu işte yapılan denetimin sonucu; yoksa klasördeki denetim.json okunur. */
let bakis: KagitSonucu['denetim'] | null = null;
const SAHNE_RESMI = /^dosyalar\/[^/]+\.(png|jpe?g|webp)$/i;
/** Bu video açıldıktan sonra gelen mekân, eşya ve kişi resimlerine bakar. */
async function sahneBak(): Promise<IsBaglami['sahne']> {
  const an = Number(hatirlanan('acildi').an) || 0, l = is.dosyalar.filter((x) => x.an >= an && SAHNE_RESMI.test(x.yol) && (/^(mekan|esya|yan)/.test(adYap(x.yol)) || cizilenler().includes(x.yol.toLowerCase()))); if (!l.length) return null; haber('Resimlere bakılıyor.');
  const c = d.proje.cizim, k = c.tur === 'kukla' ? await kuklaAc(c, oku) : c.tur === 'hazir' ? await hazirKukla(c.kim) : null, s = { metin: [] as string[], sorun: false, bozuk: [] as string[] }, kareler: PaftaKaresi[] = []; for (const x of l) { const y = await resimDenetle(x.yol, await dosyaAl(x.yol), k); s.metin.push(...y.metin); s.sorun ||= y.sorun; if (y.sorun) s.bozuk.push(x.yol); kareler.push(...y.kareler); } await pafta('sahne-resimleri.png', kareler, 6, 300); return s;
}
async function sonraki(): Promise<string> {
  const p = d.proje; if (!p.id) return `SIRADAKİ İŞ: yeni video.\n${komutYaz('yeni')}`; const klasor = karakterKlasoru(p), denetim: unknown = bakis ?? (klasor && varMi(`${klasor}/${DENETIM_DOSYASI}`) ? await (await dosyaAl(`${klasor}/${DENETIM_DOSYASI}`)).text().then(JSON.parse).catch(() => null) : null), v = await api.sonVideo(p.id).catch(() => null), iz = icerikIzi(p);
  const a = siradakiAdim(p, is.dosyalar, denetim, { video: !v ? 'yok' : v.iz === iz ? 'yeni' : 'eski', ayiklandi: ayiklandi(), kukla: kuklaMi(p.cizim) }), kukla = kuklaMi(p.cizim), yol = `${klasor}/${GORUNUS_DOSYASI}`;
  const dosya = videoDosyalari(is.dosyalar, Number(hatirlanan('acildi').an) || 0), kd = nesne(is.hafiza.kurgular)[p.id]; if (typeof kd === 'string') dosya.kurgu = kd.replace(/\.json$/i, '');
  return isYaz(a, { dosya, ad: p.cizim.tur === 'hazir' ? '' : p.karakter.ad, metinler: METINLER, klasor, kukla, resimle: varMi(`${klasor}/${SABLONLAR.kol}`), yazildi: varMi(`${klasor}/${KARAKTER_DOSYASI}`), hal: a.adim === 'cizim' ? klasorHali(klasor, is.dosyalar, denetim) : null, gorunus: a.adim === 'cizim' && varMi(yol) ? (await (await dosyaAl(yol)).text()).replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim() : '', hazirlar: KAHRAMANLAR, eskiler: [...new Set(is.dosyalar.flatMap((x) => (/^(dosyalar\/[^/]+)\/boy-yan\.png$/i.exec(x.yol)?.[1] ?? [])))].slice(0, 6), kayitli: a.adim === 'karakter' ? (await cizilmisler().catch(() => [])).map((x) => x.ad) : [], sahne: a.adim === 'sahne' && kukla ? await sahneBak() : null, duranlar: a.adim === 'sahne' ? is.dosyalar.filter((x) => SAHNE_RESMI.test(x.yol) && varMi(x.yol.replace(/\.\w+$/, '.mjs'))).sort((x, y) => y.an - x.an).map((x) => x.yol).slice(0, 8) : [], sozler: a.adim === 'sahne' ? p.sahneler.flatMap((x) => cumlelereBol(metinYap(sahneKelimeleri(x)))) : [], /** parça yalnız Windows'ta iner; sistem bildirilmeyen iş Windows sayılır */ inecek: (a.adim === 'ses' || a.adim === 'hikaye') && (is.sistem ?? 'win32') === 'win32' ? await api.yaziDurumu().then((y) => (y.hazir ? 0 : Math.round(y.toplam / 1e6)), () => 0) : 0, karelerBakildi: hatirlanan('kareler').iz === iz, video: v ? `videolar/${v.ad}` : '' });
}
const KOMUTLAR: Record<string, () => Promise<Sonuc>> = { kontrol: async () => ({ metin: await ozet() }), sirada: ilerle, yeni, karakter, 'karakter-ciz': karakterCiz, 'karakter-klasoru': karakterResimleri, /** studio.mjs'in iç işi, kişinin komutu değil */ kutu: async () => ({ metin: '', veri: await kutudaCiz(is.ek[0] ?? '') }), ciz, senaryo, ses, ayikla, kurgu, kareler, video, ac };

/** Açık taslağı getirir. "yeni" açık videoya bakmadan çalışır; yalnız eski videoların listesi onu da gösterir. Kişi arada ekranda değiştirdiyse yeni hâli gelir; değişmediyse yalnız özel sahneler yeniden okunur. */
async function taslakAc() {
  const id = is.taslak, liste = is.komut === 'yeni'; if (liste && !is.s.eski) return; const p = id ? await api.ac(id).catch((h: unknown) => { if (liste || (h instanceof ArsHata && h.kod === 'ARS-201')) return null; throw h; }) : null;
  if (!p) { if (['karakter', 'karakter-ciz'].includes(is.komut) && !id) { const { s, ek } = is; is.s = {}; is.ek = []; await yeni(); is.s = s; is.ek = ek; return; } if (!['kontrol', 'sirada', 'yeni'].includes(is.komut)) dur(`${id ? 'Açık video silinmiş' : 'Açık video yok'}. Yeni video için: yeni. Eski videolar için: yeni --eski`); await d.yukle(bosProje()); return; }   // yalnız "yeni" komutu video açar
  if (d.proje.id === id && d.proje.guncel === p.guncel) await d.tazele(); else await d.yukle(p);
}
/** Komut yarıda kaldıysa ne olduğunu doğru söyler: bir kısmı kaydedildiyse yazar, kaydedilmeyen değişikliği atar. */
let ilk = ''; const yarida = (h: unknown): string => (d.proje.id && ilk && d.proje.guncel !== ilk ? `${hataYaz(h)}\nBundan önceki değişiklik kaydedildi. Videonun son hâli için: ${komutYaz('sirada')}` : hataYaz(h));
async function yap(i: AjanIsi) {
  is = i; sistemSec(i.sistem); bakis = null; ilk = ''; haber('Başladı.'); let s: AjanSonucu | (Sonuc & { tamam: boolean }), atilsin = false, acik = false; const komut = KOMUTLAR[i.komut], video = () => (acik && d.proje.id ? { taslak: d.proje.id } : {});   // sayfada önceki işin videosu durabilir; bu işte açılmadıysa bildirilmez
  try { if (!komut) dur(`"${i.komut}" diye bir komut yok. Komutlar: ${Object.keys(KOMUTLAR).filter((x) => x !== 'kutu').join(', ')}.`); if (i.komut !== 'kutu') { await taslakAc(); acik = i.komut !== 'yeni'; } ilk = d.proje.id ? d.proje.guncel : ''; let y = await komut!(); is.hafiza = y.hafiza ?? is.hafiza; if (i.komut === 'ayikla') hatirla('ayikla', { sesler: sesDosyalari() }); if (i.komut === 'ses' && i.ek.length + Number(!!i.s.dosya)) try { const z = await ilerle(); y = { ...y, ...z, metin: `${y.metin}\n${z.metin}` }; } catch (h) { console.error(h); y = { ...y, metin: `${y.metin}\nSes kaydedildi, takılmaları ayıklanamadı: ${hataYaz(h)}` }; }
    // Belgeyi okumayan yardımcı da sıradaki işi buradan görür
    if (!['ac', 'ciz', 'karakter-ciz'].includes(i.komut) && !y.veri && !y.kapan) y = { ...y, metin: `${y.metin}\n\n${await sonraki().catch((h: unknown) => { console.error(h); return `Bu komutun işi yapıldı, yalnız sıradaki iş okunamadı: ${hataYaz(h)}\nYeniden bak: ${komutYaz('sirada')}`; })}`.trim() }; s = { tamam: true, ...video(), ...y, hafiza: is.hafiza }; } catch (h) { console.error(h); atilsin = d.saklanmadi; s = { tamam: false, metin: yarida(h), ...video() }; }
  await api.ajan('sonuc', { id: i.id, s }).catch((h: unknown) => api.ajan('sonuc', { id: i.id, s: { tamam: false, metin: yarida(h) } })); if (d.hal === 'hata' || atilsin) location.reload();   // yarım kalan değişiklik sonraki işe taşınmasın
}
/** Program kapandıysa sayfa da kapanır. */
void (async () => { for (let bos = 0; bos < 5;) try { const { is: i } = await api.ajanIsi(); bos = 0; if (i) await yap(i); } catch { bos++; await new Promise((r) => setTimeout(r, 1000)); } window.close(); })();
