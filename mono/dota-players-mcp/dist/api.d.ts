export declare class DotaPlayerError extends Error {
}
export interface Player {
    account: string;
    name: string;
    rank: string;
    mmr: string;
    country: string;
    heroes: string[];
}
export declare function player(accountId: string): Promise<Player>;
export declare function formatPlayer(find: Player): string;
