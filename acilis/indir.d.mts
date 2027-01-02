/** Siyah pencerede ilk açılışta görünen iki satır. */
export const ILK_ACILIS: readonly string[];
export interface Parca { ad: string; surum: string; uzanti?: string; boyut: number; ozet: string; adres: string }
export type IndirmeSonucu = 'tamam' | 'internet' | 'bozuk' | 'yer' | 'durdu' | 'acilmadi';
export const WHISPER: Parca;
export const DIL_DOSYASI: Parca;
/** Döner: tamam, internet, bozuk, yer veya durdu. basla: her denemenin başında, diskte duran baytla çağrılır. */
export function parcaIndir(p: Parca, o?: { kok?: string; basla?: (once: number) => void; ilerle?: (inen: number) => void; sinyal?: AbortSignal }): Promise<IndirmeSonucu>;
export function yaziKlasoru(kok?: string): string;
export function yaziHazirMi(kok?: string): boolean;
export function yaziHazirla(o?: { kok?: string; ilerle?: (inen: number) => void; sinyal?: AbortSignal; parcalar?: [Parca, Parca] }): Promise<IndirmeSonucu>;
export function eskileriSil(klasor?: string): void;
