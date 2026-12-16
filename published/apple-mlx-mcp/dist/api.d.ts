export declare class MlxError extends Error {
    constructor(message: string);
}
export declare function errorMessage(e: unknown): string;
export declare function loraTrain(opts: {
    model: string;
    data: string;
    adapterPath: string;
    iters?: string;
    batchSize?: string;
    numLayers?: string;
    learningRate?: string;
}): Promise<string>;
export declare function generate(opts: {
    model: string;
    adapterPath?: string;
    prompt: string;
    maxTokens?: string;
    temp?: string;
}): Promise<string>;
export declare function trainLogTail(logPath: string, lines?: number): Promise<string>;
