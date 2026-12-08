export declare class DotaBenchmarksError extends Error {
}
export interface Benchmarks {
    hero: string;
    rows: string[];
}
export declare function benchmarks(heroId: string): Promise<Benchmarks>;
export declare function formatBenchmarks(find: Benchmarks): string;
