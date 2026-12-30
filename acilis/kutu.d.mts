export interface CizimPaketi { /** çizimin sırası */ ana: number; /** takim.mjs'nin sırası; istenmediyse -1 */ takim: number; dosyalar: { ad: string; metin: string }[]; yollar: string[] }
export function cizimPaketi(o: { dosya: string; klasor: string; takimli?: boolean }): CizimPaketi;
export function yazimYeri(yollar: string[]): string;
