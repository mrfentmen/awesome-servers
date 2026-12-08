export declare class SteamScreenshotsError extends Error {
}
export interface Screenshot {
    id: string;
    full: string;
    thumbnail: string;
}
export interface ScreenshotList {
    app: string;
    name: string;
    shots: Screenshot[];
}
export declare function screenshots(appId: string): Promise<ScreenshotList>;
export declare function formatScreenshots(find: ScreenshotList): string;
