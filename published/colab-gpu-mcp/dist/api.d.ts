export declare class ColabError extends Error {
    constructor(message: string);
}
export declare function errorMessage(e: unknown): string;
export declare function listRuntimes(): Promise<string>;
export declare function listRuntimeSpecs(): Promise<string>;
export declare function createRuntime(spec?: string): Promise<string>;
export declare function executeCode(code: string, session?: string, runtime?: string, executionId?: string): Promise<string>;
export declare function createSession(runtime: string, session?: string): Promise<string>;
export declare function getSubscription(): Promise<string>;
