export declare class TcgError extends Error {
}
interface RawCard {
    id?: string;
    name?: string;
    supertype?: string;
    subtypes?: string[];
    hp?: string;
    types?: string[];
    rarity?: string;
    number?: string;
    set?: {
        name?: string;
        releaseDate?: string;
    };
    images?: {
        small?: string;
        large?: string;
    };
}
export declare function formatCard(card: RawCard): string;
export declare function search(query: string, limit: number): Promise<string>;
export declare function card(id: string): Promise<string>;
export {};
