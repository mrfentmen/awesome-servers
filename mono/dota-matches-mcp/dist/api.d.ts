export declare class DotaMatchError extends Error {
}
export interface Match {
    id: string;
    winner: string;
    score: string;
    duration: string;
    started: string;
    mode: string;
    lobby: string;
    players: string[];
}
export declare function match(id: string): Promise<Match>;
export declare function formatMatch(find: Match): string;
