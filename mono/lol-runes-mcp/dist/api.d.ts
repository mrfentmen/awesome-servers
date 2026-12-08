export declare class LolRunesError extends Error {
}
export interface Rune {
    id: string;
    name: string;
    text: string;
}
export declare function runes(query: string | undefined, limit: number): Promise<Rune[]>;
export declare function formatRunes(query: string | undefined, list: Rune[]): string;
