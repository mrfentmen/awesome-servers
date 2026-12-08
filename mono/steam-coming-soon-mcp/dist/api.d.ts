export declare class SteamComingSoonError extends Error {
}
export interface ComingSoon {
    appId: string;
    name: string;
    price: string;
}
export declare function comingSoon(country: string, limit: number): Promise<ComingSoon[]>;
export declare function formatComingSoon(country: string, list: ComingSoon[]): string;
