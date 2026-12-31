/** Yeni sürüm var mı diye GitHub'a bakar. Kişi hakkında bilgi göndermez, bir şey indirmez; sayfa yalnız haber verir. ARSEVAN_GUNCELLEME=0 ise hiç bakmaz. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Ag, gonder, govdeAl } from './baglanti/ag.ts';

const ADRES = 'https://api.github.com/repos/benarsevan/arsevan-studio/releases/latest', TAZE = 6 * 3_600_000;
const coz = (x: unknown) => { const m = /^v?(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(typeof x === 'string' ? x : ''); return m && ([+m[1]!, +m[2]!, +m[3]!] as const); };
/** Döner: etiket çalışandan yeniyse sürüm numarası, değilse veya okunamıyorsa null. */
export function yeniMi(etiket: unknown, calisan: string): string | null { const y = coz(etiket), c = coz(calisan); if (!y || !c) return null; const i = y.findIndex((n, k) => n !== c[k]); return i >= 0 && y[i]! > c[i]! ? y.join('.') : null; }
const buSurum = () => (JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8')) as { version: string }).version;

export class Surum {
  private son: { an: number; yeni: string | null } | null = null; private suren: Promise<string | null> | null = null; private a: { adres?: string; calisan?: string; ag?: Ag; saat?: () => number; kapali?: boolean };
  constructor(a: { adres?: string; calisan?: string; ag?: Ag; saat?: () => number; kapali?: boolean } = {}) { this.a = a; }
  /** İnternet yoksa veya cevap bozuksa null döner, hata vermez. Bulunan sonuç altı saat saklanır. */
  bak(): Promise<string | null> {
    const saat = this.a.saat ?? Date.now; if (this.a.kapali ?? process.env.ARSEVAN_GUNCELLEME === '0') return Promise.resolve(null); if (this.son && saat() - this.son.an < TAZE) return Promise.resolve(this.son.yeni);
    return (this.suren ??= (async () => {
      try { const y = await gonder(this.a.adres ?? ADRES, { sure: 8000 }, this.a.ag); if (y.status !== 200) return null; const etiket = (JSON.parse((await govdeAl(y, 1e6)).toString('utf8')) as { tag_name?: unknown } | null)?.tag_name; if (!coz(etiket)) return null; const yeni = yeniMi(etiket, this.a.calisan ?? buSurum()); this.son = { an: saat(), yeni }; return yeni; } catch { return null; }
    })().finally(() => { this.suren = null; }));
  }
}
