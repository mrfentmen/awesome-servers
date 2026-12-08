export declare class SteamStatsError extends Error {
}
export declare function normaliseAppId(value: string): string;
export declare function currentPlayers(appid: string): Promise<number>;
export declare function formatPlayers(appid: string, count: number): string;
export interface Achievement {
    name: string;
    percent: number;
}
export declare function globalAchievements(appid: string): Promise<Achievement[]>;
export declare function formatAchievements(appid: string, achievements: Achievement[], top: number): string;
