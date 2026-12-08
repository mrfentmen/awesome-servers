export declare class Cs2StickersError extends Error {
}
export interface Sticker {
    id: string;
    name: string;
    rarity: string;
    type: string;
    effect: string;
}
export declare function stickers(limit: number): Promise<Sticker[]>;
export declare function formatStickers(list: Sticker[]): string;
