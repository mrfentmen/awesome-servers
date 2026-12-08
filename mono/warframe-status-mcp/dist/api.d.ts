export declare class WarframeError extends Error {
}
export interface Fissure {
    tier: string;
    node: string;
    mission: string;
    enemy: string;
    ends: string;
    hard: boolean;
}
export declare function fissures(tier: string | undefined): Promise<Fissure[]>;
export declare function formatFissures(tier: string | undefined, list: Fissure[]): string;
