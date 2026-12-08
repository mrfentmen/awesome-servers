export declare class Cs2ItemsError extends Error {
}
export interface Skin {
    id: string;
    name: string;
    weapon: string;
    category: string;
    rarity: string;
    wears: number;
}
export declare function skins(query: string | undefined, rarity: string | undefined, limit: number): Promise<Skin[]>;
export declare function formatSkins(query: string | undefined, rarity: string | undefined, list: Skin[]): string;
