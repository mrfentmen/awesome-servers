export declare class YugiohCardsError extends Error {
}
export interface YugiohCard {
    id: string;
    name: string;
    type: string;
    race: string;
    stats: string;
}
export declare function cards(query: string | undefined, limit: number): Promise<YugiohCard[]>;
export declare function formatCards(query: string | undefined, list: YugiohCard[]): string;
