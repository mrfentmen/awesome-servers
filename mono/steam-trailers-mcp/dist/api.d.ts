export declare class SteamTrailersError extends Error {
}
export interface Trailer {
    id: string;
    name: string;
    link: string;
    highlight: string;
}
export interface TrailerList {
    app: string;
    name: string;
    trailers: Trailer[];
}
export declare function trailers(appId: string): Promise<TrailerList>;
export declare function formatTrailers(find: TrailerList): string;
