/** Kaydın mikrofonu: takma adlar listeye girmez, takılı olmayan seçim söylenir. */
import { describe, expect, it } from 'vitest';
import { mikrofonlar, secili } from '../src/ses/mikrofon.ts';

const ses = (deviceId: string, label: string) => ({ kind: 'audioinput' as const, deviceId, label }), KAMERA = ses('k', 'Microphone (2.0 Camera) (1bcf:28c4)'), USB = ses('u', 'Mikrofon (USB Microphone)');
describe('mikrofon', () => {
  it('her aygıtı bir kez yazar, varsayılanı başa alır, donanım numarasını atar', () => {
    const l = mikrofonlar([ses('default', 'Varsayılan - Mikrofon (USB Microphone)'), ses('communications', 'İletişim - Microphone (2.0 Camera) (1bcf:28c4)'), KAMERA, USB, { kind: 'audiooutput', deviceId: 'h', label: 'Hoparlör' }]);
    expect(l).toEqual([{ id: 'u', ad: 'Mikrofon (USB Microphone)' }, { id: 'k', ad: 'Microphone (2.0 Camera)' }]);
  });
  it('izin verilmeden ad bilinmez, liste boştur', () => { const l = mikrofonlar([ses('', ''), ses('x', '')]); expect(l).toEqual([]); expect(secili(l, { id: 'u', ad: 'USB' })).toEqual({ mikrofon: null, yok: false }); });
  it('seçilen mikrofon takılı değilse varsayılana döner ve bunu söyler', () => {
    const l = mikrofonlar([KAMERA]), [usb] = mikrofonlar([USB]); expect(secili(l, usb!)).toEqual({ mikrofon: l[0], yok: true }); expect(secili(l, null)).toEqual({ mikrofon: l[0], yok: false });
  });
  it('kimliği değişen mikrofonu adından tanır', () => { const l = mikrofonlar([KAMERA, USB]); expect(secili(l, { id: 'eski', ad: 'Mikrofon (USB Microphone)' })).toEqual({ mikrofon: l[1], yok: false }); });
});
