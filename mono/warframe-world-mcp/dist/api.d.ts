export declare class WarframeError extends Error {
}
export interface WorldState {
    build: string;
    updated: string;
    cetus: string;
    vallis: string;
    cambion: string;
    trader: string;
    news: string[];
}
export declare function world(): Promise<WorldState>;
export declare function formatWorld(find: WorldState): string;
