export declare class OpenDotaError extends Error {
}
export declare function heroes(role?: string, attr?: string, limit?: number): Promise<string>;
export declare function hero(name: string): Promise<string>;
