/** Yeni sürüm var mı diye GitHub'a bakar. Kişi hakkında bilgi göndermez, bir şey indirmez; indirmeyi kişi isteyince guncelle.ts yapar. ARSEVAN_GUNCELLEME=0 ise hiç bakmaz. Store'dan kurulan kopyayı Windows yeniler, o da bakmaz. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Parca } from '../acilis/indir.mjs';
import { nesne } from '../src/ortak.ts';
import { type Ag, gonder, govdeAl } from './baglanti/ag.ts';

/** Güncelleme denemesi sürümü bu bilgisayardaki sahte sunucudan alır; başka bir adres kabul edilmez. */
const DENEME = /^http:\/\/127\.0\.0\.1:\d+$/.exec(process.env.ARSEVAN_GUNCELLEME ?? '')?.[0], DEPO = 'benarsevan/arsevan-studio', DOSYA = 'Arsevan-Studio.zip', TAZE = 6 * 3_600_000;
const ADRES = DENEME ? `${DENEME}/latest` : `https://api.github.com/repos/${DEPO}/releases/latest`, paketAdresi = (etiket: string) => (DENEME ? `${DENEME}/${DOSYA}` : `https://github.com/${DEPO}/releases/download/${etiket}/${DOSYA}`);
const coz = (x: unknown) => { const m = /^v?(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(typeof x === 'string' ? x : ''); return m && ([+m[1]!, +m[2]!, +m[3]!] as const); };
/** Döner: etiket çalışandan yeniyse sürüm numarası, değilse veya okunamıyorsa null. */
export function yeniMi(etiket: unknown, calisan: string): string | null { const y = coz(etiket), c = coz(calisan); if (!y || !c) return null; const i = y.findIndex((n, k) => n !== c[k]); return i >= 0 && y[i]! > c[i]! ? y.join('.') : null; }
/** Sürümün inecek ZIP'i. Adres cevaptan alınmaz, burada kurulur. Boyutu veya özeti yazmayan sürüm kendiliğinden kurulmaz, null döner. */
export function paketBul(cevap: unknown, surum: string): Parca | null {
  const c = nesne(cevap), d = (Array.isArray(c.assets) ? c.assets : []).map(nesne).find((x) => x.name === DOSYA), ozet = /^sha256:([0-9a-f]{64})$/.exec(String(d?.digest))?.[1], boyut = d?.size;
  return ozet && typeof boyut === 'number' && Number.isInteger(boyut) && boyut > 0 && boyut < 5e8 ? { ad: 'arsevan-studio', surum, boyut, ozet, adres: paketAdresi(String(c.tag_name)) } : null;
}
const paket = () => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8')) as { version: string; /** araclar/magaza.mjs yazar */ magaza?: boolean };
/** Haber aranmaz mı: kişi kapatmıştır veya kopya Store'dan kurulmuştur. */
export const kapaliMi = (env: NodeJS.ProcessEnv, p: { magaza?: boolean }): boolean => env.ARSEVAN_GUNCELLEME === '0' || p.magaza === true;

interface Ayar { adres?: string; calisan?: string; ag?: Ag; saat?: () => number; kapali?: boolean }
export class Surum {
  private son: { an: number; yeni: string | null; paket: Parca | null } | null = null; private suren: Promise<string | null> | null = null; private a: Ayar; readonly calisan: string;
  constructor(a: Ayar = {}) { this.a = a; this.calisan = a.calisan ?? paket().version; }
  /** Bulunan yeni sürümün inecek dosyası. */
  get paket(): Parca | null { return this.son?.paket ?? null; }
  /** İnternet yoksa veya cevap bozuksa null döner, hata vermez. Bulunan sonuç altı saat saklanır. */
  bak(): Promise<string | null> {
    const saat = this.a.saat ?? Date.now; if (this.a.kapali ?? kapaliMi(process.env, paket())) return Promise.resolve(null); if (this.son && saat() - this.son.an < TAZE) return Promise.resolve(this.son.yeni);
    return (this.suren ??= (async () => {
      try { const y = await gonder(this.a.adres ?? ADRES, { sure: 8000 }, this.a.ag ?? (DENEME ? { yerel: true } : {})); if (y.status !== 200) return null; const c = JSON.parse((await govdeAl(y, 1e6)).toString('utf8')) as { tag_name?: unknown } | null, etiket = c?.tag_name; if (!coz(etiket)) return null; const yeni = yeniMi(etiket, this.calisan); this.son = { an: saat(), yeni, paket: yeni ? paketBul(c, yeni) : null }; return yeni; } catch { return null; }
    })().finally(() => { this.suren = null; }));
  }
}
