export declare class MinecraftServerError extends Error {
}
export interface ServerStatus {
    host: string;
    online: boolean;
    version: string;
    software: string;
    players: string;
    names: string[];
    motd: string;
}
export declare function status(host: string): Promise<ServerStatus>;
export declare function formatStatus(find: ServerStatus): string;
