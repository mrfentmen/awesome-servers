export interface Meta {
    language: string;
    repo: string;
    site: string;
    commit: string;
    docs: number;
    symbols: number;
    keywords: number;
    samples: number;
    sources: string[];
}
export interface Section {
    id: string;
    doc: string;
    docTitle: string;
    title: string;
    level: number;
    text: string;
}
export interface Symbol {
    module: string;
    kind: string;
    name: string;
    signature: string;
}
export interface Keyword {
    word: string;
    kind: string;
}
export interface OperatorRow {
    level: string;
    operators: string[];
}
export interface Sample {
    name: string;
    path: string;
    bytes: number;
    code: string;
}
export declare const meta: Meta;
export declare const sections: Section[];
export declare const symbols: Symbol[];
export declare const keywords: Keyword[];
export declare const operatorRows: OperatorRow[];
export declare const samples: Sample[];
export interface DocGroup {
    doc: string;
    docTitle: string;
    count: number;
}
/** Doc groups in the order the source documents are registered. */
export declare const docGroups: DocGroup[];
export declare function findSection(id: string): Section | undefined;
export declare function sectionsOfDoc(doc: string): Section[];
export interface SectionMatch {
    section: Section;
    snippet: string;
    titleHit: boolean;
}
/** Case-insensitive search over section titles and bodies; title hits rank first. */
export declare function searchSections(query: string, limit: number): SectionMatch[];
/** A short window of `text` around the first case-insensitive hit of `query`. */
export declare function snippet(text: string, query: string, radius: number): string;
export declare function truncate(text: string, max: number): string;
export interface ModuleSummary {
    module: string;
    count: number;
    kinds: string[];
}
/** Stdlib modules sorted by symbol count, largest first. */
export declare function moduleSummaries(): ModuleSummary[];
export declare function lookupSymbol(name: string): Symbol[];
export declare function searchSymbols(query: string, module: string | undefined, limit: number): Symbol[];
export declare function symbolsInModule(module: string): Symbol[];
export declare function findSample(name: string): Sample | undefined;
export interface SampleMatch {
    sample: Sample;
    snippet: string;
}
export declare function searchSamples(query: string, limit: number): SampleMatch[];
export declare function formatOperatorTable(): string;
