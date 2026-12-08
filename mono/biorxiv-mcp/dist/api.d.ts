export declare class BiorxivError extends Error {
}
export declare function papers(start?: string, end?: string, cursor?: number): Promise<string>;
export declare function paper(input: string): Promise<string>;
