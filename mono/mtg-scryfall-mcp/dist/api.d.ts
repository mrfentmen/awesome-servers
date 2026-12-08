export declare class MtgCardsError extends Error {
}
export interface MtgCard {
    name: string;
    set: string;
    type: string;
    mana: string;
    rarity: string;
    price: string;
}
export declare function cards(query: string, limit: number): Promise<MtgCard[]>;
export declare function formatCards(query: string, list: MtgCard[]): string;
