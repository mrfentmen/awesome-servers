export declare class Cs2MusicKitsError extends Error {
}
export interface MusicKit {
    id: string;
    name: string;
    rarity: string;
    statTrak: string;
}
export declare function musicKits(limit: number): Promise<MusicKit[]>;
export declare function formatMusicKits(list: MusicKit[]): string;
