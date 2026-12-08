export declare class Cs2CratesError extends Error {
}
export interface Crate {
    id: string;
    name: string;
    type: string;
    items: string;
}
export declare function crates(limit: number): Promise<Crate[]>;
export declare function formatCrates(list: Crate[]): string;
