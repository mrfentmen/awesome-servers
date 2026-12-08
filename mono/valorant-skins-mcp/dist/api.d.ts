export declare class ValorantSkinsError extends Error {
}
export interface Skin {
    id: string;
    name: string;
    rarity: string;
}
export declare function skins(query: string | undefined, limit: number): Promise<Skin[]>;
export declare function formatSkins(query: string | undefined, list: Skin[]): string;
