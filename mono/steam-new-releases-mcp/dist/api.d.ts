export declare class SteamNewReleasesError extends Error {
}
export interface NewRelease {
    appId: string;
    name: string;
    price: string;
    discount: string;
}
export declare function newReleases(country: string, limit: number): Promise<NewRelease[]>;
export declare function formatNewReleases(country: string, list: NewRelease[]): string;
