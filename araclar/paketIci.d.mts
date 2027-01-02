export const GIRISLER: string[];
export function istekler(yol: string): string[];
export function izle(kok: string, girisler?: string[]): { dosyalar: string[]; eksik: string[] };
export const IC_ADLAR: string;
export function icAdlar(kok: string): string[] | null;
export function icSorunu(ic: Buffer, kisisel?: string[], adlar?: string[]): string;
export function kirikBaglar(kok: string, belgeler: string[]): string[];
export function klasorFarki(kaynak: string, kopya: string): string[];
export function icerikYaz(paket: string, surum: string, node: string): void;
