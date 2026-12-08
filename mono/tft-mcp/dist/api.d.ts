export declare class TftError extends Error {
}
export interface TftChampion {
    id: string;
    name: string;
    cost: string;
    traits: string;
}
export declare function champions(setNumber: string | undefined, limit: number): Promise<{
    set: string;
    list: TftChampion[];
}>;
export declare function formatChampions(set: string, list: TftChampion[]): string;
