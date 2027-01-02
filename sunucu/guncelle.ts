/** Programı yeni sürüme geçirir: ZIP'i indirir, özetini ve içindeki dosyaları denetler, "parcalar/guncelleme" klasöründe hazırlar.
 * Çalışan dosyalara dokunmaz; onları program kapanınca acilis/kur.mjs değiştirir. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statfsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type IndirmeSonucu, type Parca, parcaIndir } from '../acilis/indir.mjs';
import { ArsHata, type HataKodu } from '../src/hatalar.ts';
import { Surum } from './surum.ts';

/** kurar: program kendini güncelleyebilir. Kaynak koddan çalışan program ve macOS ile Linux güncelleyemez. inen ve toplam: bayt. */
export interface SurumDurumu { calisan: string; yeni: string | null; kurar: boolean; hal: 'bos' | 'iniyor' | 'hazir'; inen: number; toplam: number; hata: HataKodu | null }
interface Icerik { surum: string; node: string; dosyalar: Record<string, string> }
const KOK = join(import.meta.dirname, '..'), YER = 1e9, NEDEN: Record<Exclude<IndirmeSonucu, 'tamam' | 'durdu'>, HataKodu> = { internet: 'ARS-901', bozuk: 'ARS-901', yer: 'ARS-902', acilmadi: 'ARS-903' };
const ozet = (yol: string) => createHash('sha256').update(readFileSync(yol)).digest('hex'), icerikOku = (yol: string) => JSON.parse(readFileSync(yol, 'utf8')) as Icerik;
/** Klasörün dışını gösteremeyen yol. */
const duzYol = (y: string) => !/[\\:]/.test(y) && y.split('/').every((x) => x && x !== '.' && x !== '..');

export class Guncelleme {
  private surum: Surum; private kok: string; private hal: SurumDurumu['hal'] = 'bos'; private inen = 0; private hata: HataKodu | null = null; private paket: Parca | null = null; private sistem: string;
  constructor(a: { surum?: Surum; /** programın klasörü */ kok?: string; sistem?: string } = {}) { this.surum = a.surum ?? new Surum(); this.kok = a.kok ?? KOK; this.sistem = a.sistem ?? process.platform; }
  private get yer() { return join(this.kok, 'parcalar', 'guncelleme'); }
  async durum(): Promise<SurumDurumu> {
    const yeni = await this.surum.bak(); if (this.hal === 'bos') this.paket = this.surum.paket;
    return { calisan: this.surum.calisan, yeni: this.paket?.surum ?? yeni, kurar: this.sistem === 'win32' && !!this.paket && existsSync(join(this.kok, 'icerik.json')), hal: this.hal, inen: this.inen, toplam: this.paket?.boyut ?? 0, hata: this.hata };
  }
  /** İndirmeyi başlatır ve hemen döner; ilerlemeyi durum() verir. */
  async indir(): Promise<SurumDurumu> {
    const d = await this.durum(); if (!d.kurar || this.hal !== 'bos') return d; this.hal = 'iniyor'; this.inen = 0; this.hata = null;
    void this.hazirla(this.paket!).catch((h: Error): IndirmeSonucu => { console.error(`Yeni sürüm hazırlanamadı: ${h.message}`); return 'acilmadi'; }).then((s) => { this.hal = s === 'tamam' ? 'hazir' : 'bos'; this.hata = s === 'tamam' || s === 'durdu' ? null : NEDEN[s]; if (this.hata) console.error(`${this.hata}: yeni sürüm hazırlanamadı`); });
    return this.durum();
  }
  private async hazirla(p: Parca): Promise<IndirmeSonucu> {
    const { kok, yer } = this, bos = statfsSync(kok); if (bos.bavail * bos.bsize < YER) return 'yer'; const s = await parcaIndir(p, { kok, ilerle: (n) => { this.inen = n; } }); if (s !== 'tamam') return s;
    const paket = join(yer, 'paket'), zip = `${p.ad}-${p.surum}.zip`; rmSync(yer, { recursive: true, force: true }); mkdirSync(paket, { recursive: true });
    const kod = await new Promise<number>((r) => { const t = spawn(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', `../../indirme/${zip}`], { cwd: paket, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); t.stderr.on('data', (b: Buffer) => console.error(b.toString())); t.on('error', () => r(-1)); t.on('close', (k) => r(k ?? -1)); }); if (kod !== 0) return 'acilmadi';
    const yeni = join(paket, 'program', 'icerik.json'), { surum, node, dosyalar } = icerikOku(yeni), sorun = surum !== p.surum ? `sürüm ${surum}` : !existsSync(join(paket, 'program', 'parcalar', `node-${node}`, 'node.exe')) ? 'Node.js yok' : Object.entries(dosyalar).find(([y, o]) => !duzYol(y) || !existsSync(join(paket, y)) || ozet(join(paket, y)) !== o)?.[0]; if (sorun) throw new Error(`inen pakette sorun var: ${sorun}`);
    for (const [kaynak, ad] of [[yeni, 'yeni.json'], [join(kok, 'icerik.json'), 'eski.json']] as const) writeFileSync(join(yer, ad), readFileSync(kaynak), { flush: true }); rmSync(join(kok, 'parcalar', 'indirme', zip), { force: true }); return 'tamam';
  }
  /** Kurulumu başlatan dosyayı yerine koyar. Bundan sonra program kapanmalıdır: dosyaları o açılışta kur.mjs değiştirir. */
  kur(): void {
    if (this.hal !== 'hazir') throw new ArsHata('ARS-903'); const kur = join(this.yer, 'kur.mjs'); writeFileSync(`${kur}.yarim`, readFileSync(join(this.yer, 'paket', 'program', 'acilis', 'kur.mjs')), { flush: true }); renameSync(`${kur}.yarim`, kur);
  }
}
