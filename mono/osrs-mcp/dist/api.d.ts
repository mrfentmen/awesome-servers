export declare class OsrsError extends Error {
}
export interface Price {
    id: string;
    high: string;
    low: string;
    highTime: string;
    lowTime: string;
}
export declare function prices(ids: string[]): Promise<Price[]>;
export declare function formatPrices(list: Price[]): string;
export interface Hiscore {
    player: string;
    rank: string;
    level: string;
    xp: string;
}
export declare function hiscore(player: string): Promise<Hiscore>;
export declare function formatHiscore(find: Hiscore): string;
