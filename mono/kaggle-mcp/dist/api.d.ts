export declare class KaggleError extends Error {
    constructor(message: string);
}
export declare function errorMessage(e: unknown): string;
export declare function kernelStatus(id: string): Promise<string>;
export declare function kernelList(search?: string): Promise<string>;
export declare function kernelLog(id: string, tailLines?: number): Promise<string>;
export declare function datasetList(search?: string, mine?: boolean): Promise<string>;
export declare function datasetStatus(ref: string): Promise<string>;
export declare function kernelPush(dir: string): Promise<string>;
