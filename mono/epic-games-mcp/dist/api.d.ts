export declare class EpicGamesError extends Error {
}
export interface Offer {
    title: string;
    description: string;
    url: string | null;
    start: string | null;
    end: string | null;
}
export declare function formatOffers(heading: string, offers: Offer[]): string;
export declare function freeNow(): Promise<string>;
export declare function freeUpcoming(): Promise<string>;
