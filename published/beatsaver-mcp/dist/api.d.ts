export declare class BeatSaverError extends Error {
}
export interface BeatMap {
    id: string;
    song: string;
    artist: string;
    mapper: string;
    duration: string;
    score: string;
}
export declare function latestMaps(limit: number): Promise<BeatMap[]>;
export declare function formatMaps(list: BeatMap[]): string;
