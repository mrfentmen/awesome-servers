export declare class GamerPowerError extends Error {
}
export interface Giveaway {
    id: number;
    title: string;
    worth: string;
    platforms: string;
    type: string;
    status: string;
    end: string;
    url: string;
    description: string;
}
export declare function giveaways(platform: string | undefined, limit: number): Promise<Giveaway[]>;
export declare function formatGiveaways(platform: string | undefined, list: Giveaway[]): string;
export declare function giveaway(id: string): Promise<Giveaway>;
export declare function formatGiveaway(item: Giveaway): string;
