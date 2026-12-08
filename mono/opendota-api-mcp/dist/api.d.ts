export declare class OpenDotaError extends Error {
}
export interface Hero {
    id: number;
    name: string;
    attribute: string;
    attack: string;
    roles: string[];
}
export declare function heroes(): Promise<Hero[]>;
export declare function formatHeroes(list: Hero[]): string;
