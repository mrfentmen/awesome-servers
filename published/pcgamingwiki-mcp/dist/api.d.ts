export declare class PcgwError extends Error {
}
export declare function pageTitle(title: string): string;
export interface SearchHit {
    title: string;
    words: number;
    updated: string;
    snippet: string;
}
export declare function searchGames(query: string, limit: number): Promise<SearchHit[]>;
export interface Section {
    index: string;
    level: number;
    line: string;
    anchor: string;
}
export declare function sections(title: string): Promise<Section[]>;
export declare function wikitext(title: string, section?: string): Promise<{
    title: string;
    section: string | null;
    text: string;
}>;
export declare function links(title: string, limit: number): Promise<string[]>;
export declare function categories(title: string): Promise<string[]>;
export declare function formatSections(title: string, list: Section[]): string;
export declare function formatSearch(query: string, hits: SearchHit[]): string;
