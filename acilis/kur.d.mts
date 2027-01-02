/** is: "parcalar/guncelleme" klasörü. Döner: yeni sürüm kurulduysa true, eskisine dönüldüyse false. Yarıda kesildiyse yeniden çağrılınca sürer. */
export function kur(is: string, o?: { tasi?: (kaynak: string, hedef: string) => void; bekle?: (ms: number) => void; gunluk?: (x: string) => void }): boolean;
