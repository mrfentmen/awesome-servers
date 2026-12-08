export declare class SteamNewsError extends Error {
}
export declare function normaliseAppId(value: string): string;
export interface Post {
    title: string;
    url: string;
    date: string;
    author: string;
    feed: string;
    contents: string;
}
export declare function formatNews(appid: string, posts: Post[], body: boolean): string;
export declare function news(appid: string, count: number, maxlength: number, body: boolean): Promise<string>;
export declare function newsForApps(appids: string[], count: number): Promise<string>;
