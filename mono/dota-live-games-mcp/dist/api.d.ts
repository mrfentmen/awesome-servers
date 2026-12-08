export declare class DotaLiveError extends Error {
}
export interface LiveGame {
    id: string;
    radiant: string;
    dire: string;
    score: string;
    mmr: string;
    spectators: string;
    league: string;
}
export declare function liveGames(limit: number): Promise<LiveGame[]>;
export declare function formatLive(list: LiveGame[]): string;
