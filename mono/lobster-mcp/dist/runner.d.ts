/** Everything that differs between the Lobster and the Goose runner. */
export interface RunnerConfig {
    language: string;
    /** Env var that overrides the binary path, e.g. LOBSTER_BIN. */
    binEnv: string;
    /** Binary looked up on PATH when the env var is unset. */
    defaultBin: string;
    /** Source file extension including the dot. */
    extension: string;
    /** How the toolchain separates program args from compiler args. */
    argSeparator: string | null;
    /** Where to get the toolchain. */
    installHint: string;
}
export declare const LOBSTER: RunnerConfig;
export declare class ToolchainMissingError extends Error {
    readonly config: RunnerConfig;
    readonly bin: string;
    constructor(config: RunnerConfig, bin: string);
}
export interface RunResult {
    bin: string;
    exitCode: number | null;
    signal: NodeJS.Signals | null;
    timedOut: boolean;
    durationMs: number;
    stdout: string;
    stderr: string;
    truncated: boolean;
}
export interface RunOptions {
    code: string;
    args?: string[];
    timeoutMs?: number;
}
/** Run a program from source. Throws ToolchainMissingError when the binary is absent. */
export declare function runProgram(config: RunnerConfig, options: RunOptions): Promise<RunResult>;
export interface ToolchainStatus {
    bin: string;
    found: boolean;
    origin: "env" | "path";
    detail: string;
}
/**
 * Probe the toolchain without compiling anything. `--help` exits fast on both
 * compilers; the point is only to tell "missing" apart from "present".
 */
export declare function checkToolchain(config: RunnerConfig): ToolchainStatus;
export declare function formatStatus(config: RunnerConfig, status: ToolchainStatus): string;
export declare function formatResult(result: RunResult): string;
