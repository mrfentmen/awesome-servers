export declare class LorCardsError extends Error {
}
export interface LorCard {
    id: string;
    name: string;
    cost: string;
    type: string;
    rarity: string;
}
export declare function cards(query: string | undefined, limit: number): Promise<{
    set: string;
    list: LorCard[];
}>;
export declare function formatCards(set: string, list: LorCard[]): string;
