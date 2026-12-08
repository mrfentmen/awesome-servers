export declare class FactorioError extends Error {
}
export interface Mod {
    name: string;
    title: string;
    owner: string;
    downloads: string;
    version: string;
    summary: string;
    url: string;
}
export declare function search(query: string, limit: number): Promise<Mod[]>;
export declare function formatSearch(query: string, list: Mod[]): string;
