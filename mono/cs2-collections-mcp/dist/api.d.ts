export declare class Cs2CollectionsError extends Error {
}
export interface Collection {
    id: string;
    name: string;
    count: string;
    samples: string;
}
export declare function collections(limit: number): Promise<Collection[]>;
export declare function formatCollections(list: Collection[]): string;
