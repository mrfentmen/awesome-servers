export declare class ToolError extends Error {
}
export interface RunResult {
    stdout: string;
    stderr: string;
    code: number;
}
export interface RunOptions {
    input?: string;
    timeoutMs?: number;
    cwd?: string;
}
/** Run a command without a shell and capture both streams. */
export declare function run(command: string, args: string[], options?: RunOptions): Promise<RunResult>;
export declare function runChecked(command: string, args: string[], options?: RunOptions): Promise<RunResult>;
export declare function requireCommand(command: string): Promise<void>;
export declare function text(value: string): {
    content: {
        type: "text";
        text: string;
    }[];
};
export declare function fail(value: string): {
    content: {
        type: "text";
        text: string;
    }[];
    isError: boolean;
};
export declare function errorMessage(error: unknown): string;
export declare function clean(value: string): string;
