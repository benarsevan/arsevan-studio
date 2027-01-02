/** Yeni sürüm haberi: yalnız gerçekten yeni sürümde çıkar, internet yoksa sessiz kalır. */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { kapaliMi, Surum, yeniMi } from '../sunucu/surum.ts';

let s: Server, istek = 0, kod = 200, govde = '', adres = '';
beforeEach(async () => { istek = 0; kod = 200; govde = '{"tag_name":"v0.3.0"}'; s = createServer((_, y) => { istek++; y.statusCode = kod; y.end(govde); }); await new Promise<void>((r) => { s.listen(0, '127.0.0.1', r); }); adres = `http://127.0.0.1:${(s.address() as AddressInfo).port}/`; });
afterEach(async () => { s.closeAllConnections(); await new Promise((r) => { s.close(r); }); });
const kur = (ek: object = {}) => new Surum({ adres, calisan: '0.2.3', ag: { yerel: true }, kapali: false, ...ek });

it.each([['v0.2.4', '0.2.4'], ['0.10.0', '0.10.0'], ['v1.0.0', '1.0.0'], ['v0.2.3', null], ['v0.2.2', null], ['v0.1.9', null], ['v0.3.0-beta', null], ['<b>9.9.9</b>', null], [undefined, null]])('%s etiketi 0.2.3 açıkken %s verir', (etiket, beklenen) => { expect(yeniMi(etiket, '0.2.3')).toBe(beklenen); });
it('aynı anda gelen iki soru tek istek yapar; sonuç altı saat saklanır', async () => { let an = 0; const v = kur({ saat: () => an }); expect(await Promise.all([v.bak(), v.bak()])).toEqual(['0.3.0', '0.3.0']); an = 5 * 3_600_000; await v.bak(); expect(istek).toBe(1); an = 7 * 3_600_000; await v.bak(); expect(istek).toBe(2); });
it('sunucu hata verirse veya cevap bozuksa sessiz kalır, sonraki soruda yeniden bakar', async () => { const v = kur(); kod = 403; expect(await v.bak()).toBeNull(); kod = 200; govde = 'bozuk'; expect(await v.bak()).toBeNull(); govde = 'null'; expect(await v.bak()).toBeNull(); govde = '{"tag_name":"v0.3.0"}'; expect(await v.bak()).toBe('0.3.0'); });
it('kapalıyken hiç istek yapmaz', async () => { expect(await kur({ kapali: true }).bak()).toBeNull(); expect(istek).toBe(0); });
it("Store'dan kurulan kopya ve haberi kapatan kişi için aranmaz", () => { expect([kapaliMi({}, {}), kapaliMi({}, { magaza: true }), kapaliMi({ ARSEVAN_GUNCELLEME: '0' }, {})]).toEqual([false, true, true]); });
