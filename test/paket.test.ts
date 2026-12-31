/** Paketin içi: komutların istediği bir dosya pakete girmediyse paketleme durur. */
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { INDIRME_ADRESI, RAPOR_ADRESI, RAPOR_SOZU } from '../acilis/ekran.mjs';
import { IC_ADLAR, icAdlar, icSorunu, izle, kirikBaglar, klasorFarki } from '../araclar/paketIci.mjs';
import { kopyala } from '../sunucu/klasor.ts';

let kok: string; const yaz = (ad: string, ic: string) => writeFileSync(join(kok, ad), ic); beforeEach(() => { kok = mkdtempSync(join(tmpdir(), 'arsevan-paket-')); mkdirSync(join(kok, 'sunucu')); yaz('baslat.mjs', ''); yaz('sunucu/ana.ts', "import type { A } from './yok.ts';\n"); }); afterEach(() => rmSync(kok, { recursive: true, force: true }));
it('yalnız komutların istediği dosya eksikse adıyla bildirilir', () => { yaz('studio.mjs', "import { x } from './sunucu/komut.ts';\n"); expect(izle(kok).eksik.map((e) => e.replaceAll('\\', '/'))).toEqual(['sunucu/komut.ts (studio.mjs istiyor)']); yaz('sunucu/komut.ts', 'export const x = 1;'); expect(izle(kok).eksik).toEqual([]); });
it('kaynakta komut dosyası listeye girer ve eksik yoktur', () => { const k = join(import.meta.dirname, '..'), { dosyalar, eksik } = izle(k); expect(eksik).toEqual([]); expect(dosyalar.map((d) => relative(k, d).replaceAll('\\', '/'))).toEqual(expect.arrayContaining(['sunucu/komut.ts', 'sunucu/klasor.ts', 'acilis/kapi.mjs', 'studio.mjs', 'baslat.mjs'])); });
it('paketteki klasör kaynaktakiyle dosya dosya karşılaştırılır', () => {
  for (const k of ['a', 'a/ornek', 'b', 'b/ornek']) mkdirSync(join(kok, k)); for (const k of ['a', 'b']) { yaz(`${k}/takim.mjs`, '1'); yaz(`${k}/ornek/col.mjs`, '2'); } expect(klasorFarki(join(kok, 'a'), join(kok, 'b'))).toEqual([]);
  yaz('a/ornek/yan.mjs', '3'); yaz('b/buyuk.png', '4'); yaz('b/takim.mjs', '5'); expect(klasorFarki(join(kok, 'a'), join(kok, 'b'))).toEqual(['eksik: ornek/yan.mjs', 'fazla: buyuk.png', 'farklı: takim.mjs']);
});
it('kişisel yol, kullanıcı adı ve iç ad pakete girmez; kişiye önerilen klasör sorun değildir', () => {
  const bak = (x: string) => icSorunu(Buffer.from(x), ['ayşe'], ['mavikedi', 'depo.yerel']); for (const x of ['C:\\\\Users\\\\biri', 'c:/arsevan/a.png', 'Ayşe'.toLowerCase()]) expect(bak(x)).toBe('kişisel yol');
  for (const x of ['mavikedi', 'depo.yerel']) expect(bak(`a ${x.toUpperCase()} b`)).toBe(`iç ad (${x})`); expect(bak('C:\\ArsevanStudio klasörüne taşı')).toBe('');
});
it('iç adlar yerel dosyadan okunur; dosya yoksa null döner', () => { expect(icAdlar(kok)).toBeNull(); mkdirSync(join(kok, 'araclar')); yaz(IC_ADLAR, 'MaviKedi\r\n\r\ndepo.yerel\n'); expect(icAdlar(kok)).toEqual(['mavikedi', 'depo.yerel']); });
it('belgelerdeki göreli bağlantının dosyası pakette yoksa bildirilir', () => { mkdirSync(join(kok, 'belgeler')); yaz('README.md', '[a](belgeler/A.md) [b](LISANSLAR.md) [c](https://ornek.com) [d](#bas)'); yaz('belgeler/A.md', '[e](../README.md#bas)'); expect(kirikBaglar(kok, ['README.md', 'belgeler/A.md'])).toEqual(['README.md → LISANSLAR.md']); });
it('rapor sözü ve indirme adresi her yerde aynıdır; siyah pencerede bozulacak işaret taşımaz', () => {
  for (const ad of ['Arsevan-Studio.cmd', 'README.md', 'acilis/OKU.txt']) expect(readFileSync(ad, 'utf8')).toContain(RAPOR_SOZU); for (const ad of ['Arsevan-Studio.cmd', 'README.md']) expect(readFileSync(ad, 'utf8')).toContain(INDIRME_ADRESI);
  expect(RAPOR_SOZU).toContain(`${RAPOR_ADRESI} adresine`); expect(RAPOR_SOZU).toContain('herkes görür'); expect(RAPOR_SOZU + INDIRME_ADRESI).not.toMatch(/[%&^|<>"!]/);
});
it('çift tıklanan dosyalar internetten indirmez ve başka araç çalıştırmaz; Defender öyle dosyayı truva atı sanıyor', () => { for (const ad of ['Arsevan-Studio.cmd', 'studio.cmd']) expect(readFileSync(ad, 'utf8'), ad).not.toMatch(/curl|certutil|powershell|bitsadmin|tar\.exe|findstr|ping\.exe/i); });
it('aynı adlı başka ses eskisinin üstüne yazılmaz; aynı ses ikinci kez kopyalanmaz', () => {
  const k = join(kok, 'dosyalar'); yaz('Kayıt.m4a', 'bir'); expect(kopyala(join(kok, 'Kayıt.m4a'), k)).toBe('Kayıt.m4a'); expect(kopyala(join(kok, 'Kayıt.m4a'), k)).toBe('Kayıt.m4a'); yaz('Kayıt.m4a', 'iki'); for (let i = 0; i < 2; i++) expect(kopyala(join(kok, 'Kayıt.m4a'), k)).toBe('Kayıt-2.m4a');
  expect(readdirSync(k).sort()).toEqual(['Kayıt-2.m4a', 'Kayıt.m4a']); expect(readFileSync(join(k, 'Kayıt.m4a'), 'utf8')).toBe('bir'); expect(existsSync(join(k, 'Kayıt-3.m4a'))).toBe(false);
});
