/** Everything below is extracted from the Motoko repos at build time and shipped in `data/`. */
export interface Meta {
    language: string;
    repo: string;
    site: string;
    commit: string;
    docs: number;
    symbols: number;
    samples: number;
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
export interface Sample {
    name: string;
    path: string;
    bytes: number;
    code: string;
}
export declare const meta: Meta;
export declare const sections: Section[];
export declare const symbols: Symbol[];
export declare const samples: Sample[];
export declare const TRUNCATE_AT = 60000;
export declare function truncate(text: string, max?: number): string;
export declare const sectionsById: Map<string, Section>;
export interface DocGroup {
    doc: string;
    title: string;
    count: number;
}
export declare function docGroups(): DocGroup[];
export declare function sectionsOfDoc(doc: string): Section[];
export declare function findSection(id: string): Section | undefined;
export declare function snippet(text: string, query: string, radius?: number): string;
export declare function searchDocs(query: string, limit: number): Section[];
export declare function formatOverview(): string;
export declare function formatDocs(): string;
export declare function formatSections(list: Section[]): string;
export declare function formatSection(section: Section): string;
export declare function formatDocSearch(query: string, results: Section[]): string;
/** The compiler repo's own index page, used by `quickstart`. */
export declare function quickstartSections(): Section[];
/** `public func f` → `func`; motoko-base only exposes public declarations. */
export declare function declKind(symbol: Symbol): string;
export declare const symbolByName: Map<string, Symbol[]>;
export interface ModuleSummary {
    module: string;
    count: number;
    names: string[];
}
export declare function moduleSummaries(): ModuleSummary[];
export declare function symbolsOfModule(module: string): Symbol[];
export declare function lookupSymbol(name: string): Symbol[];
export declare function searchSymbols(query: string, module: string | undefined, limit: number): Symbol[];
export declare function kinds(): {
    kind: string;
    count: number;
}[];
export declare function symbolsOfKind(kind: string): Symbol[];
export declare function formatSymbolLookup(query: string, results: Symbol[]): string;
export declare function formatSymbolSearch(query: string, results: Symbol[]): string;
export declare function formatModules(): string;
export declare function formatModuleSymbols(module: string, list: Symbol[]): string;
export declare function formatKinds(): string;
export declare function formatSymbolsByKind(kind: string, list: Symbol[]): string;
export declare function formatBaseModules(): string;
export declare function findSample(name: string): Sample | undefined;
export declare function searchSamples(query: string, limit: number): Sample[];
export declare function formatSampleList(): string;
export declare function formatSample(sample: Sample): string;
export declare function formatSampleSearch(query: string, results: Sample[]): string;
export declare function formatSearchAll(query: string, limit: number): string;
