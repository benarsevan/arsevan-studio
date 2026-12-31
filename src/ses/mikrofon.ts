/** Kaydın hangi mikrofondan alınacağı. Seçim bu tarayıcıda saklanır; seçilmemişse bilgisayarın varsayılanı kullanılır. */
export interface Mikrofon { id: string; ad: string }
type Aygit = Pick<MediaDeviceInfo, 'kind' | 'deviceId' | 'label'>;
/** Tarayıcının gerçek aygıtların yanına koyduğu takma adlar. */
const TAKMA = ['default', 'communications'];
/** Adın sonundaki donanım numarası kişiye bir şey söylemez: "fifine Microphone (3142:0c88)". */
const sade = (ad: string): string => ad.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '').trim();
/** Takılı mikrofonlar. Varsayılan olan başa gelir. İzin verilmeden adlar boştur, o zaman liste de boştur. */
export function mikrofonlar(l: readonly Aygit[]): Mikrofon[] {
  const giris = l.filter((x) => x.kind === 'audioinput' && x.deviceId && x.label), varsayilan = giris.find((x) => x.deviceId === 'default')?.label ?? '', gercek = giris.filter((x) => !TAKMA.includes(x.deviceId)), ilk = gercek.find((x) => varsayilan.endsWith(x.label));
  return (ilk ? [ilk, ...gercek.filter((x) => x !== ilk)] : gercek).map((x) => ({ id: x.deviceId, ad: sade(x.label) }));
}
/** Kaydın alınacağı mikrofon. Tarayıcı kimliği değiştirmiş olabilir; aynı adlı mikrofon aynı sayılır. yok: seçilen mikrofon takılı değil. */
export function secili(l: readonly Mikrofon[], istenen: Mikrofon | null): { mikrofon: Mikrofon | null; yok: boolean } { const m = istenen && (l.find((x) => x.id === istenen.id) ?? l.find((x) => x.ad === istenen.ad)); return { mikrofon: m ?? l[0] ?? null, yok: !!istenen && !m && l.length > 0 }; }

const YERI = 'arsevan-mikrofon'; let istenen: Mikrofon | null = null; try { const x = JSON.parse(localStorage.getItem(YERI) ?? 'null') as Partial<Mikrofon> | null; if (typeof x?.id === 'string' && typeof x.ad === 'string') istenen = { id: x.id, ad: x.ad }; } catch { /* saklama kapalı */ }
export const istenenMikrofon = (): Mikrofon | null => istenen;
export function mikrofonSec(m: Mikrofon): void { istenen = m; try { localStorage.setItem(YERI, JSON.stringify(m)); } catch { /* saklama kapalı */ } }
export const takililar = async (): Promise<Mikrofon[]> => mikrofonlar(await navigator.mediaDevices.enumerateDevices());
const SES = { echoCancellation: false, noiseSuppression: true, autoGainControl: false };
/** Ekranda adı yazan mikrofonu açar; o açılmazsa bilgisayarın varsayılanını açar. İzin yeni verildiyse adlar ancak açıldıktan sonra görünür. */
export async function mikrofonAc(): Promise<MediaStream> {
  const m = secili(await takililar().catch(() => []), istenen).mikrofon ?? istenen, ac = (id?: string) => navigator.mediaDevices.getUserMedia({ audio: { ...SES, ...(id && { deviceId: { exact: id } }) } });
  return ac(m?.id).catch((x: unknown) => { if (m && ['OverconstrainedError', 'NotFoundError'].includes((x as Error).name)) return ac(); throw x; });
}
/** Açılan mikrofonun adı. */
export const acikMikrofon = (a: MediaStream): string => sade(a.getAudioTracks()[0]?.label ?? '').replace(/^[^-]+ - (?=.*\()/, '');
