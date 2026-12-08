export declare class DeepAiError extends Error {
}
export interface DeepAiResult {
    id?: string;
    model: string;
    outputs: string[];
    raw: Record<string, unknown>;
}
export declare function callModel(model: string, params: Record<string, string | number | undefined>): Promise<DeepAiResult>;
export declare function formatResult(r: DeepAiResult): string;
