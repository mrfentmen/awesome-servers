export interface Keyword {
    word: string;
    kind: "keyword" | "pseudo_variable";
}
export interface OperatorRow {
    level: number;
    name: string;
    operators: string[];
}
export interface Sample {
    name: string;
    path: string;
    bytes: number;
    code: string;
    exit_code: number;
    stdout: string;
    stderr: string;
}
export interface Meta {
    language: string;
    site: string;
    docs: string;
    generated_with: string;
    ruby_version: string;
    engine: string;
    generated_at: string;
    keywords: number;
    operators: number;
    precedence_levels: number;
    operator_checks: number;
    samples: number;
    notes: string[];
}
export declare function keywords(): Keyword[];
export declare function operatorRows(): OperatorRow[];
export declare function samples(): Sample[];
export declare function meta(): Meta;
export declare function findSample(name: string): Sample | undefined;
export declare function formatOperatorTable(): string;
