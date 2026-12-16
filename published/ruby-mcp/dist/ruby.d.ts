export declare const RUBY: {
    language: string;
    binEnv: string;
    defaultBin: string;
    extension: string;
    installHint: string;
};
export declare class ToolchainMissingError extends Error {
    readonly config: typeof RUBY;
    readonly bin: string;
    constructor(config: typeof RUBY, bin: string);
}
/** The interpreter answered, but the request itself was invalid (unknown class, no such method, ...). */
export declare class LookupError extends Error {
    constructor(message: string);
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
export interface MethodRecord {
    name: string;
    signature: string;
    owner: string;
    kind: "instance" | "singleton";
    visibility: string;
    parameters: {
        kind: string;
        name: string | null;
    }[];
    arity: number;
    parameters_rendered: string;
    implementation: "C" | "Ruby";
    source_location: [string, number] | null;
    docs_url: string | null;
}
export interface VersionInfo {
    ruby_version: string;
    patchlevel: number;
    description: string;
    engine: string;
    engine_version: string;
    platform: string;
    default_encoding: string;
    internal_encoding: string;
    rubylibdir: string;
    archdir: string;
    bindir: string;
    gem_dir: string | null;
    load_path_entries: number;
    rubygems: string | null;
    stdlib_modules_visible: number;
}
export interface ClassMatch {
    name: string;
    kind: "class" | "module";
    superclass: string | null;
    instance_methods: number;
    docs_url: string;
}
export interface ClassSearch {
    query: string;
    total_matches: number;
    classes: ClassMatch[];
}
export interface ClassInfo {
    name: string;
    kind: "class" | "module";
    superclass: string | null;
    superclass_chain: string[];
    ancestors: string[];
    included_modules: string[];
    instance_method_counts: Record<string, number>;
    singleton_method_counts: Record<string, number>;
    instance_methods_total: number;
    constants: string[];
    stdlib: boolean;
    implementation: string;
    loaded_features: string[];
    docs_url: string;
}
export interface MethodList {
    name: string;
    kind: "instance" | "singleton";
    include_inherited: boolean;
    total: number;
    shown: number;
    limit_per_group: number;
    groups: Record<string, MethodRecord[]>;
}
export interface MethodSearch {
    query: string;
    class: string | null;
    searched_classes: number;
    matches: MethodRecord[];
}
export interface ConstantInfo {
    path: string;
    type: string;
    inspect: string;
    frozen: boolean | null;
    source_location: [string, number] | null;
    docs_url: string | null;
}
export interface VersionComparison {
    a: {
        input: string;
        normalized: string;
        segments: number[];
    };
    b: {
        input: string;
        normalized: string;
        segments: number[];
    };
    comparison: number;
    relation: string;
    prerelease: {
        a: boolean;
        b: boolean;
    };
}
/**
 * Ask the local interpreter to introspect itself. Everything the server reports
 * about classes and methods comes back through here, so the answers always match
 * the Ruby that is actually installed.
 */
export declare function introspect<T>(request: Record<string, unknown>): Promise<T>;
/** Write code to a temp directory and run it with the local interpreter. */
export declare function runRubyFile(options: {
    code: string;
    args?: string[];
    timeoutMs?: number;
    checkOnly?: boolean;
}): Promise<RunResult>;
/** Probe the interpreter without running user code. */
export declare function checkToolchain(): {
    bin: string;
    found: boolean;
    origin: "env" | "path";
    detail: string;
};
export declare function formatStatus(status: ReturnType<typeof checkToolchain>): string;
export declare function formatResult(result: RunResult): string;
export declare function formatSyntaxResult(result: RunResult): string;
