/** Bağlantıların kaydı: kişinin girdiği hesapların giriş bilgisi burada durur. Dosya yalnız bu bilgisayardaki kullanıcının klasöründedir; içindekiler sayfaya, günlüğe ve yapay zekâya gitmez. */
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { nesne } from '../../src/ortak.ts';
import { yerineKoy } from '../taslak.ts';

export interface Jeton { erisim: string; yenileme: string; /** erişimin bittiği an (ms) */ bitis: number; kapsam: string[] }
export interface ChatgptKaydi { istemci: string; kisi: string; eposta: string; kimlik: string; jeton: Jeton | null; /** seçilen yapay zekâ sürümü; boşsa listedeki ilki */ surum: string; /** "planın kullanılıyor" bilgisi gösterildi */ bilgi: boolean }
export interface ServisKaydi { ad: string; adres: string; /** kişi adresini kendisi ekledi */ ozel: boolean; istemci: { id: string; gizli: string } | null; giris: { jeton: string; iptal: string; kaynak: string } | null; jeton: Jeton | null; /** giriş istemeyen servis bağlandı */ acik: boolean }
export interface KasaVerisi { /** bu bilgisayarın değişmeyen adı; kişiyi tanıtmaz */ bilgisayar: string; chatgpt: ChatgptKaydi | null; servisler: Record<string, ServisKaydi> }

export class Kasa {
  private yol: string; private veri: Promise<KasaVerisi> | null = null; private sira: Promise<unknown> = Promise.resolve();
  constructor(yol: string) { this.yol = yol; }
  oku(): Promise<KasaVerisi> {
    return (this.veri ??= readFile(this.yol, 'utf8').catch((h: NodeJS.ErrnoException) => { if (h.code === 'ENOENT') return '{}'; this.veri = null; throw h; /* dosya var ama şu an okunamıyor; boş sayılırsa sonraki yazış bütün girişleri siler */ }).then((m) => { try { return nesne(JSON.parse(m)); } catch { return {} as Record<string, unknown>; } }).then((v) => ({ bilgisayar: typeof v.bilgisayar === 'string' && v.bilgisayar.startsWith('urn:uuid:') ? v.bilgisayar : `urn:uuid:${randomUUID()}`, chatgpt: (v.chatgpt as ChatgptKaydi | undefined) ?? null, servisler: nesne(v.servisler) as Record<string, ServisKaydi> })));
  }
  /** Değiştirir ve diske yazar. Yazılar sırayla gider; yarım dosya kalmaz. */
  degistir(is: (v: KasaVerisi) => void): Promise<void> {
    const y = this.sira.then(async () => { const v = await this.oku(); is(v); await mkdir(dirname(this.yol), { recursive: true }); const g = `${this.yol}.${randomBytes(3).toString('hex')}`; try { await writeFile(g, JSON.stringify(v), { mode: 0o600 }); await yerineKoy(g, this.yol); } catch (h) { await rm(g, { force: true }); throw h; } }); this.sira = y.catch(() => undefined); return y;
  }
}
