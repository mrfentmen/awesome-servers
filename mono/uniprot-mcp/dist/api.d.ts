export declare class UniProtError extends Error {
}
export declare function searchProteins(query: string, limit?: number): Promise<string>;
export declare function getEntry(accession: string): Promise<string>;
