export function tarayiciBul(o?: { platform?: string; env?: Record<string, string | undefined>; ev?: () => string; varMi?: (yol: string) => boolean }): { ad: 'Chrome' | 'Edge' | 'Chromium'; yol: string; uygulama?: string } | null;
export function edgeOnce(o?: { platform?: string; env?: Record<string, string | undefined>; ev?: () => string; varMi?: (yol: string) => boolean }): { ad: 'Chrome' | 'Edge' | 'Chromium'; yol: string }[];
export function kalaniKapat(tarayici: number, program: number, profil: string, o?: { platform?: string; calistir?: (komut: string, args: string[], secenek: object) => { stdout?: string | null }; oldur?: (no: number, sinyal?: number) => unknown }): boolean;
export function surumu(yol: string): string;
export function sayfaAc(adres: string, o?: { bul?: () => { ad: string; yol: string; uygulama?: string } | null; baslat?: (komut: string, args: string[], secenek: object) => { on(olay: string, dinleyen: (...a: unknown[]) => void): unknown; unref(): void } }): void;
export function klasorAc(yol: string): void;
export function dosyaGoster(yol: string): void;
