export declare class Cs2AgentsError extends Error {
}
export interface Agent {
    id: string;
    name: string;
    rarity: string;
    team: string;
}
export declare function agents(limit: number): Promise<Agent[]>;
export declare function formatAgents(list: Agent[]): string;
