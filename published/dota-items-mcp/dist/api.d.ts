export declare class DotaItemsError extends Error {
}
export interface GameItem {
    slug: string;
    name: string;
    cost: string;
    quality: string;
    abilities: string;
}
export declare function items(query: string | undefined, limit: number): Promise<GameItem[]>;
export declare function formatItems(query: string | undefined, list: GameItem[]): string;
