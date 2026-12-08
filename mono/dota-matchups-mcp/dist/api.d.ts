export declare class DotaMatchupError extends Error {
}
export interface Matchup {
    hero: string;
    opponents: string[];
}
export declare function matchups(heroId: string): Promise<Matchup>;
export declare function formatMatchups(find: Matchup): string;
