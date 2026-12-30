/** Sohbetin sayfaya giden hâli. */
export type Mesaj = { no: number } & ({ tur: 'kisi'; metin: string; ekler: string[] } | { tur: 'yardimci'; metin: string } | { tur: 'resim'; yol: string; an: number } | { tur: 'soru'; secenekler: string[]; cevap: string } | { tur: 'onay'; servis: string; is: string; ayrinti: [string, string][]; hal: 'bekliyor' | 'evet' | 'hayir' } | { tur: 'dosya'; yol: string; servis: string } | { tur: 'hata'; kod: string; ayrinti: string });
export interface SohbetDurumu { mesajlar: Mesaj[]; calisiyor: boolean; /** şu an yaptığı iş, kişinin anlayacağı sözle */ is: string }
/** Sayfaya giden haber: değişen mesaj veya yeni durum. */
export type SohbetHaberi = { mesaj?: Mesaj; calisiyor: boolean; is: string; /** sohbet baştan başladı */ sifir?: boolean };
