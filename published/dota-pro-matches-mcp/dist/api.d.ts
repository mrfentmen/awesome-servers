export declare class DotaProMatchesError extends Error {
}
export interface ProMatch {
    id: string;
    radiant: string;
    dire: string;
    score: string;
    winner: string;
    league: string;
    duration: string;
    started: string;
}
export declare function proMatches(limit: number): Promise<ProMatch[]>;
export declare function formatProMatches(list: ProMatch[]): string;
