export declare class F1DataError extends Error {
}
export interface Race {
    round: string;
    name: string;
    circuit: string;
    place: string;
    date: string;
}
export declare function races(season: string): Promise<{
    season: string;
    list: Race[];
}>;
export declare function formatRaces(season: string, list: Race[]): string;
export declare function standings(season: string): Promise<{
    season: string;
    list: string[];
}>;
export declare function formatStandings(season: string, list: string[]): string;
