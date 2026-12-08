export declare class Cs2GraffitiError extends Error {
}
export interface Graffiti {
    id: string;
    name: string;
    rarity: string;
    type: string;
}
export declare function graffiti(limit: number): Promise<Graffiti[]>;
export declare function formatGraffiti(list: Graffiti[]): string;
