export declare class SteamInventoryError extends Error {
}
export interface Inventory {
    total: string;
    items: string[];
}
export declare function inventory(steamId: string, appId: string, contextId: string, limit: number): Promise<Inventory>;
export declare function formatInventory(steamId: string, find: Inventory): string;
