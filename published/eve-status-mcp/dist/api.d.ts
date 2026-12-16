export declare class EveStatusError extends Error {
}
export interface Status {
    players: number;
    version: string;
    since: string;
    vip: boolean;
}
export declare function status(): Promise<Status>;
export declare function formatStatus(find: Status): string;
