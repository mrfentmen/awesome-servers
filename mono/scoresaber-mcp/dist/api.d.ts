export declare class ScoreSaberError extends Error {
}
export interface MapLeaderboard {
    id: number;
    song: string;
    artist: string;
    mapper: string;
    difficulty: string;
    plays: string;
    stars: string;
}
export declare function leaderboards(page: number): Promise<MapLeaderboard[]>;
export declare function formatLeaderboards(page: number, list: MapLeaderboard[]): string;
