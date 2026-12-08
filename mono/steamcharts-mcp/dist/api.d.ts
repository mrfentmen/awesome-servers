export declare class SteamChartsError extends Error {
}
export declare function normaliseAppId(value: string): string;
export interface MonthPoint {
    month: string;
    average: number | null;
    gain: number | null;
    gainPercent: number | null;
    peak: number | null;
}
export declare function history(appid: string): Promise<{
    title: string;
    points: MonthPoint[];
}>;
export interface RankedGame {
    rank: number | null;
    name: string;
    appid: string | null;
    current: number | null;
    peak: number | null;
    change: string | null;
}
export declare function topGames(limit: number): Promise<RankedGame[]>;
export declare function trending(limit: number): Promise<RankedGame[]>;
export interface PeakGame {
    name: string;
    appid: string | null;
    peak: number | null;
    peakDate: string | null;
}
export declare function allTimePeaks(limit: number): Promise<PeakGame[]>;
export declare function formatHistory(title: string, points: MonthPoint[]): string;
export declare function formatRanked(heading: string, games: RankedGame[]): string;
export declare function formatPeaks(games: PeakGame[]): string;
