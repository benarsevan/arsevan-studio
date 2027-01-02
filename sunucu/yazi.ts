/** Söylenen sözleri bu bilgisayarda yazıya döker. İki parça (whisper.cpp ve dil dosyası) kişi isteyince bir kez iner; ses hiçbir yere gönderilmez. */
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { availableParallelism, constants, setPriority } from 'node:os';
import { join } from 'node:path';
import { DIL_DOSYASI, type IndirmeSonucu, type Parca, WHISPER, yaziHazirla, yaziHazirMi, yaziKlasoru } from '../acilis/indir.mjs';
import { ArsHata, type HataKodu } from '../src/hatalar.ts';
import { HZ, nesne } from '../src/ortak.ts';
import type { Kelime } from '../src/ses/kelime.ts';
import { wavYaz } from '../src/ses/wav.ts';
import { ffmpegSes } from './ffmpeg.ts';
import { type Bolum, konusmaYerleri } from './ses/durak.ts';

/** Yazıya dökme parçalarının hâli. inen ve toplam: bayt. */
export interface YaziDurumu { hazir: boolean; iniyor: boolean; inen: number; toplam: number; hata: HataKodu | null }
const NEDEN: Record<Exclude<IndirmeSonucu, 'tamam' | 'durdu'>, HataKodu> = { internet: 'ARS-701', bozuk: 'ARS-702', yer: 'ARS-705', acilmadi: 'ARS-703' };
/** Eski bilgisayarda 60 saniyelik ses birkaç dakika alır; bundan uzunu takılmış sayılır. */
const SURE = 900_000;
/** Windows'un "gereken DLL bulunamadı" çıkış kodu. */
const DLL_YOK = 0xc0000135;

/** Programın yazdığı dosyadan sözleri ve söylendikleri anı (ms) çıkarır. Dosya latin1 okunur: bir Türkçe harfin iki baytı ayrı parçalara düşebilir, baytlar birleşince çözülür. */
export function sozleriCikar(json: string): { soz: string; an: number }[] {
  const l: { soz: string; an: number }[] = [];
  for (const b of (nesne(JSON.parse(json)).transcription ?? []) as { tokens?: { text: string; t_dtw: number; offsets: { from: number } }[] }[]) for (const t of b.tokens ?? []) {
    if (/^\[_/.test(t.text)) continue; const an = t.t_dtw >= 0 ? t.t_dtw * 10 : t.offsets.from; if (t.text.startsWith(' ') || !l.length) l.push({ soz: t.text, an }); else l.at(-1)!.soz += t.text;
  }
  const y = l.map((k) => ({ soz: Buffer.from(k.soz, 'latin1').toString('utf8').replace(/[♪\uFFFD]/g, '').trim(), an: k.an })), c: typeof y = []; let ayrac = false;
  for (const k of y) { if (/^[[(]/.test(k.soz)) ayrac = true; if (!ayrac && k.soz) { if (/[\p{L}\p{N}]/u.test(k.soz)) c.push(k); else if (c.length) c.at(-1)!.soz += k.soz; } if (/[\])]$/.test(k.soz)) ayrac = false; } return c;   // [Müzik] gibi notlar söz değildir
}
/** Programın verdiği an, sözün başından ortalama bu kadar sonradır (ms). Zamanı bilinen 35 Türkçe sözle ölçüldü: 101-247 ms. */
const GECIKME = 150;
/** Bir konuşma bölümünün ilk sözü bölümün başına oturur; aradaki fark bundan büyükse oturmaz (ms). */
const OTURMA = 250;
/** Sözlerin başını ve sonunu, seste konuşmanın bulunduğu yerlere göre düzeltir. Konuşma olmayan yerdeki söz uydurmadır, atılır. */
export function zamanla(sozler: readonly { soz: string; an: number }[], yerler: readonly Bolum[]): Kelime[] {
  const c: (Kelime & { yer: number })[] = []; let yer = 0;
  for (const { soz, an } of sozler) {
    const t = an - GECIKME, uzak = (b: Bolum) => (t < b.bas ? b.bas - t : t > b.son ? t - b.son : 0); let en = -1; for (let i = yer; i < yerler.length; i++) if (en < 0 || uzak(yerler[i]!) < uzak(yerler[en]!)) en = i; const b = yerler[en]; if (!b || uzak(b) > 500 || /^altyazı$/iu.test(soz)) continue;
    const ilk = c.at(-1)?.yer !== en, bas = Math.max((c.at(-1)?.bas ?? -40) + 40, ilk && t - b.bas < OTURMA ? b.bas : Math.min(Math.max(t, b.bas), b.son - 40)); c.push({ soz, bas: Math.round(bas), son: 0, yer: en }); yer = en;
  }
  return c.map((k, i) => { const s = c[i + 1], son = s?.yer === k.yer ? s.bas : Math.max(k.bas + 40, yerler[k.yer]!.son); return { soz: k.soz, bas: k.bas, son: Math.round(s ? Math.min(son, Math.max(s.bas, k.bas + 1)) : son) }; });
}

/** Windows'un kendi paketindeki Visual C++ parçalarının klasörü. Bilgisayara ayrıca kurulmamışsa program bunlarla açılır. */
const windowsParcasi = () => new Promise<string>((r) => { execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;(Get-AppxPackage Microsoft.VCLibs.140.00.UWPDesktop | Where-Object Architecture -eq X64 | Select-Object -Last 1).InstallLocation'], { windowsHide: true, timeout: 20_000, encoding: 'utf8' }, (h, y) => r(h ? '' : y.trim())); });
/** Dört ve daha az çekirdekte hepsi çalışır; 4 çekirdekte 2 yerine 4 iş parçacığı süreyi yarıya indirdi. */
const isParcacigi = (n: number) => Math.min(n, 8, Math.max(4, n >> 1));
interface YaziAyari { /** "parcalar" klasörünün durduğu yer */ kok?: string; parcalar?: [Parca, Parca]; ekKlasor?: () => Promise<string>; cekirdek?: number }
export class Yazici {
  private a: YaziAyari; private is: { dur: AbortController; inen: number } | null = null; private hata: HataKodu | null = null; private mesgul = false; private ek = ''; private toplam: number;
  constructor(a: YaziAyari = {}) { this.a = a; this.toplam = (a.parcalar ?? [WHISPER, DIL_DOSYASI]).reduce((t, p) => t + p.boyut, 0); }
  durum(): YaziDurumu { return { hazir: yaziHazirMi(this.a.kok), iniyor: !!this.is, inen: this.is?.inen ?? 0, toplam: this.toplam, hata: this.hata }; }
  /** İndirmeyi başlatır ve hemen döner; ilerlemeyi durum() verir. */
  indir(): YaziDurumu {
    if (process.platform !== 'win32') this.hata = 'ARS-703'; else if (!this.is && !yaziHazirMi(this.a.kok)) {
      const is = { dur: new AbortController(), inen: 0 }; this.is = is; this.hata = null;
      void yaziHazirla({ ...(this.a.kok && { kok: this.a.kok }), ...(this.a.parcalar && { parcalar: this.a.parcalar }), sinyal: is.dur.signal, ilerle: (n) => { is.inen = n; } }).catch((h: Error): IndirmeSonucu => { console.error(`Yazıya dökme parçası konamadı: ${h.message}`); return 'acilmadi'; }).then((s) => { this.is = null; this.hata = s === 'tamam' || s === 'durdu' ? null : NEDEN[s]; if (this.hata) console.error(`${this.hata}: yazıya dökme parçası inmedi`); });
    } return this.durum();
  }
  /** Ses yazıya dökülüyor veya bunun parçası iniyor. */
  get calisiyor(): boolean { return this.mesgul || !!this.is; }
  durdur(): void { this.is?.dur.abort(); }
  /** pcm: tek kanallı 48 kHz ses. Döner: sözler, zamanları bu sesin başından. */
  async dok(pcm: Float32Array, sinyal: AbortSignal): Promise<Kelime[]> {
    if (!yaziHazirMi(this.a.kok)) throw new ArsHata('ARS-703'); if (this.mesgul) throw new ArsHata('ARS-707'); this.mesgul = true;
    const klasor = yaziKlasoru(this.a.kok), ad = `sonuc-${randomUUID()}`; try {
      const { ses } = await ffmpegSes(pcm, 'aresample=16000', sinyal, 16_000), args = ['-m', 'dil.bin', '-l', 'tr', '-t', String(this.a.cekirdek ?? isParcacigi(availableParallelism())), '-np', '-sns', '-nfa', '-dtw', 'small', '-ojf', '-of', ad, '-f', '-'], wav = wavYaz(ses, 16_000);
      let kod = await this.calistir(klasor, args, wav, sinyal); if (kod === DLL_YOK && !this.ek && (this.ek = await (this.a.ekKlasor ?? windowsParcasi)())) kod = await this.calistir(klasor, args, wav, sinyal);
      sinyal.throwIfAborted(); if (kod !== 0) { console.error(`Yazıya dökme ${kod}`); throw new ArsHata(kod === DLL_YOK ? 'ARS-704' : 'ARS-703'); }
      const l = zamanla(sozleriCikar(await readFile(join(klasor, `${ad}.json`), 'latin1')), konusmaYerleri(pcm, HZ)); if (!l.length) throw new ArsHata('ARS-706'); return l;
    } catch (h) { if (h instanceof ArsHata || sinyal.aborted) throw h; console.error(`Yazıya dökme: ${(h as Error).message}`); throw new ArsHata('ARS-703'); } finally { this.mesgul = false; await rm(join(klasor, `${ad}.json`), { force: true, maxRetries: 5 }).catch(() => undefined); }
  }
  /** Göreli yolla ve borudan verilen sesle çalışır; klasör adındaki Türkçe harf böylece bozulmaz. Öncelik düşüktür, sayfa takılmaz. */
  private calistir(klasor: string, args: string[], wav: Uint8Array, sinyal: AbortSignal): Promise<number> {
    return new Promise((tamam, hata) => { const s = spawn(join(klasor, 'whisper-cli.exe'), args, { cwd: klasor, windowsHide: true, signal: sinyal, timeout: SURE, stdio: ['pipe', 'ignore', 'ignore'], ...(this.ek && { env: { ...process.env, PATH: `${this.ek};${process.env.PATH ?? ''}` } }) }); s.stdin.on('error', () => undefined); s.on('error', hata); s.on('close', (kod) => tamam(kod ?? -1)); try { if (s.pid) setPriority(s.pid, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* öncelik değişmezse de çalışır */ } s.stdin.end(wav); });
  }
}
