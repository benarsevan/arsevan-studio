/** Programın arka planı: çekim odası, üçayak üstünde dikey telefon ve duvara tutturulmuş kâğıt. */
import { RENK, daire, disari, doku, doldur, elips, hat, isima, kenar, kis, sabit, type Ctx, type Nokta } from './kalem';
import { duvarZemin, huzme, kayitLamba, raptiye, sehpa, softbox } from './esya';

export type Kutu = { x: number; y: number; en: number; boy: number };
interface Yerlesim { s: number; en: number; boy: number; ufuk: number; ekran: Kutu; kagit: Kutu; ic: Kutu; lamba: readonly [number, number, number]; isik: readonly [number, number, number]; dar: boolean }

/** Bütün ölçüler s çarpanlı birimdedir. Dar ekranda telefon üstte, kâğıt alttadır. */
function yerlestir(en: number, boy: number): Yerlesim {
  if (en < 700) {
    const s = en / 640, W = 640, H = boy / s, ky = H * 0.4, ekranB = Math.min(ky - 62, (W * 0.52 * 16) / 9), ekranE = (ekranB * 9) / 16, ex = (W - ekranE) / 2, bos = ex - 18;
    return { s, en: W, boy: H, ufuk: H * 0.333, dar: true, ekran: { x: ex, y: 28, en: ekranE, boy: ekranB }, kagit: { x: 16, y: ky, en: W - 32, boy: H - ky + 40 }, ic: { x: 46, y: ky + 30, en: W - 92, boy: Math.max(H * 0.502, H - ky - 46) }, lamba: [W - bos / 2 + 3, Math.min(110, ky * 0.2), kis((bos - 30) / 190, 0.4, 0.9)], isik: [bos / 2 - 2, ky * 0.36, kis((bos - 22) / 190, 0.35, 0.9)] };
  }
  const s = Math.min(boy / 900, en / 1180), W = en / s, H = boy / s, kagit: Kutu = { x: W * 0.02, y: H * 0.03, en: Math.min(W * 0.6, 1160), boy: H * 0.94 }, sag = kagit.x + kagit.en, bosluk = W - sag;
  const ekranB = Math.min(H * 0.68, (bosluk * 0.5 * 16) / 9), ekranE = (ekranB * 9) / 16, mx = sag + bosluk * 0.52, sagBos = W - mx - ekranE / 2 - 24, solBos = mx - ekranE / 2 - 24 - sag;
  return { s, en: W, boy: H, ufuk: H * 0.715, dar: false, ekran: { x: mx - ekranE / 2, y: H * 0.085, en: ekranE, boy: ekranB }, kagit, ic: { x: kagit.x + 34, y: kagit.y + 34, en: kagit.en - 68, boy: kagit.boy - 54 }, lamba: [W - sagBos / 2, H * 0.15, kis((sagBos - 36) / 190, 0.45, 1)], isik: [sag + solBos / 2 + 4, H * 0.33, kis((solBos - 34) / 180, 0.5, 1.1)] };
}
const yuvarlak = (x: number, y: number, en: number, boy: number, r: number): Nokta[] => {
  const c: Nokta[] = []; for (const [mx, my, a] of [[x + en - r, y + r, -90], [x + en - r, y + boy - r, 0], [x + r, y + boy - r, 90], [x + r, y + r, 180]] as const) for (let i = 0; i <= 5; i++) { const q = ((a + i * 18) * Math.PI) / 180; c.push([mx + Math.cos(q) * r, my + Math.sin(q) * r]); }
  return kenar(c, 41, 1.6);
};

function sahne(c: Ctx, o: Yerlesim): void {
  const { en: W, boy: H, ekran: e, kagit: k, ufuk } = o, mx = e.x + e.en / 2, yerY = o.dar ? k.y + 60 : H * 0.945;
  duvarZemin(c, { en: W, boy: H, ufuk, duvar: RENK.duvar, supurgelik: RENK.supurgelik, zemin: RENK.zemin, zeminHat: RENK.zeminHat, b: o.dar ? 0.85 : 1 });
  daire(c, mx, e.y + e.boy * 0.47, Math.min(e.en * 0.98, ufuk * 0.46), RENK.hardalAcik, { k: 0 });
  const [ix, iy, ib] = o.isik; huzme(c, [[ix + 40 * ib, iy - 90 * ib], [e.x + e.en + 60, iy - 200 * ib], [e.x + e.en + 60, iy + 260 * ib], [ix + 80 * ib, iy + 60 * ib]], ix, e.x + e.en + 40, 0.36);
  softbox(c, ix, iy, ib, o.dar ? k.y + 40 : H * 0.835);
  // telefon ve üçayak
  sehpa(c, mx, e.y + e.boy, yerY, o.dar ? 90 : 118, 1.25);
  doldur(c, disari(kenar([[mx - 46, e.y + e.boy + 14], [mx + 46, e.y + e.boy + 14], [mx + 30, e.y + e.boy + 52], [mx - 30, e.y + e.boy + 52]]), 6), RENK.murekkep); doldur(c, kenar([[mx - 46, e.y + e.boy + 14], [mx + 46, e.y + e.boy + 14], [mx + 30, e.y + e.boy + 52], [mx - 30, e.y + e.boy + 52]]), RENK.metalAcik);
  const p = 15, govde = yuvarlak(e.x - p, e.y - p, e.en + 2 * p, e.boy + 2 * p + 4, 30); doldur(c, disari(govde, 7), RENK.murekkep); doldur(c, govde, RENK.metal);
  for (const y of [0.24, 0.33]) hat(c, [[e.x + e.en + p + 5, e.y + e.boy * y], [e.x + e.en + p + 6, e.y + e.boy * (y + 0.03)], [e.x + e.en + p + 5, e.y + e.boy * (y + 0.06)]], 9, RENK.murekkep, true);
  c.fillStyle = '#15161C'; c.fillRect(e.x, e.y, e.en, e.boy);
  // kâğıt
  const kg = kenar([[k.x, k.y], [k.x + k.en, k.y + 3], [k.x + k.en - 2, k.y + k.boy - 46], [k.x + k.en - 48, k.y + k.boy], [k.x + 3, k.y + k.boy - 3]], 23, 4);
  c.save(); c.globalAlpha = 0.24; c.translate(11, 13); doldur(c, kg, RENK.murekkep); c.restore();
  doldur(c, disari(kg, 6), RENK.murekkep); doldur(c, kg, RENK.kagit); doku(c, kg, 0.5, 3.4, 0.6);
  if (!o.dar) { const q: Nokta[] = [[k.x + k.en - 2, k.y + k.boy - 46], [k.x + k.en - 40, k.y + k.boy - 40], [k.x + k.en - 48, k.y + k.boy]]; doldur(c, disari(q, 4.5), RENK.murekkep); doldur(c, q, '#DDC49C'); }
  for (const x of [k.x + 26, k.x + k.en - 26]) raptiye(c, x, k.y + 22, o.dar ? 0.95 : 1.1);
  doldur(c, elips(e.x + e.en / 2, e.y - 7, 4), '#5A5D74');
}

/** Odayı çizer, telefon ekranının ve kâğıtta yazılabilecek alanın yerini en ve boy ile aynı birimde döndürür. */
export function odaCiz(ctx: CanvasRenderingContext2D, en: number, boy: number, durum: { kayit: number; timeMs: number }): { ekran: Kutu; kagit: Kutu } {
  const o = yerlestir(en, boy), v = kis(durum.kayit), kirp = v * (0.93 + 0.07 * Math.sin(durum.timeMs / 420)), cevir = (k: Kutu): Kutu => ({ x: k.x * o.s, y: k.y * o.s, en: k.en * o.s, boy: k.boy * o.s });
  sabit(ctx, 'oda', en, boy, (c) => { c.scale(o.s, o.s); sahne(c, o); });
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, en, boy); ctx.clip(); ctx.scale(o.s, o.s);
  const [x, y, b] = o.lamba; ctx.save(); if (!v) ctx.globalAlpha = 0.5; kayitLamba(ctx, x, y, b, kirp, y / b); ctx.restore();   // kayıt yokken soluk durur, düğme sanılmasın
  if (v > 0) { const ux = o.ekran.x + o.ekran.en - 6, uy = o.ekran.y - 7; isima(ctx, ux, uy, 26, 26, '#FF4A33', kirp); doldur(ctx, elips(ux, uy, 5), '#FF4A33'); }
  ctx.restore();
  return { ekran: cevir(o.ekran), kagit: cevir(o.ic) };
}
