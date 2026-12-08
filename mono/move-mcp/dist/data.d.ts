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
export interface MoveSymbol {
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
export interface DocGroup {
    doc: string;
    title: string;
    count: number;
}
export interface CategoryCount {
    name: string;
    count: number;
}
export declare const TRUNCATE_AT = 60000;
export declare const meta: Meta;
export declare const sections: Section[];
export declare const symbols: MoveSymbol[];
export declare const samples: Sample[];
export declare function truncate(text: string, limit?: number): string;
export declare function snippet(text: string, query: string, radius?: number): string;
export declare function docGroups(): DocGroup[];
export declare function sectionsOfDoc(doc: string): Section[];
export declare function sectionByIdOrNull(id: string): Section | null;
export declare function searchSections(query: string, limit: number): Section[];
export declare function lookupSymbols(name: string): MoveSymbol[];
export declare function searchSymbols(query: string, module: string | undefined, limit: number): MoveSymbol[];
export declare function moduleList(): CategoryCount[];
export declare function kindList(): CategoryCount[];
export declare function symbolsInModule(module: string): MoveSymbol[];
export declare function symbolsOfKind(kind: string): MoveSymbol[];
export declare function findSample(name: string): Sample | null;
export declare function searchSamples(query: string, limit: number): Sample[];
export declare function quickstartSections(): Section[];
export declare function formatOverview(): string;
export declare function formatDocs(): string;
export declare function formatSections(doc?: string): string;
export declare function formatSection(id: string): string;
export declare function formatDocSearch(query: string, limit: number): string;
export declare function formatQuickstart(): string;
export declare function formatSymbolLookup(name: string): string;
export declare function formatSymbolSearch(query: string, module: string | undefined, limit: number): string;
export declare function formatModules(): string;
export declare function formatModule(module: string): string;
export declare function formatKinds(): string;
export declare function formatKind(kind: string): string;
export declare function formatSampleList(): string;
export declare function formatSample(name: string): string;
export declare function formatSampleSearch(query: string, limit: number): string;
export declare function formatSearchAll(query: string, limit: number): string;
export declare function formatAbilities(): string;
