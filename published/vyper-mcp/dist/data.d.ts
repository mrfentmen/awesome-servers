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
export interface SymbolEntry {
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
export declare const symbols: SymbolEntry[];
export declare const samples: Sample[];
export declare const TRUNCATE_AT = 60000;
export interface DocGroup {
    doc: string;
    docTitle: string;
    count: number;
}
export declare function docGroups(): DocGroup[];
export declare function sectionsOfDoc(doc?: string): Section[];
export declare function findSection(id: string): Section | undefined;
export declare function truncate(text: string): string;
export declare function snippet(text: string, query: string, radius?: number): string;
export interface SectionHit {
    section: Section;
    where: "title" | "text";
    excerpt: string;
}
export declare function searchSections(query: string, limit: number): SectionHit[];
export declare function lookupSymbols(name: string, limit?: number): SymbolEntry[];
export declare function searchSymbols(query: string, module?: string, limit?: number): SymbolEntry[];
export interface ModuleSummary {
    module: string;
    count: number;
    kinds: string[];
}
export declare function moduleSummaries(): ModuleSummary[];
export interface KindSummary {
    kind: string;
    count: number;
}
export declare function kindSummaries(): KindSummary[];
export declare function symbolsInModule(module: string): SymbolEntry[];
export declare function symbolsByKind(kind: string): SymbolEntry[];
export declare function findSample(name: string): Sample | undefined;
export declare function searchSamples(query: string, limit?: number): {
    sample: Sample;
    excerpt: string;
}[];
export declare function builtinFunctions(): SymbolEntry[];
export declare function formatOverview(): string;
export declare function formatDocs(): string;
export declare function formatSectionsList(doc?: string): string;
export declare function formatSection(section: Section): string;
export declare function formatSectionHits(hits: SectionHit[]): string;
export declare function formatSymbols(items: SymbolEntry[], heading: string): string;
export declare function formatModules(): string;
export declare function formatKinds(): string;
export declare function formatSampleList(): string;
export declare function formatSample(sample: Sample): string;
export declare function formatSampleHits(hits: {
    sample: Sample;
    excerpt: string;
}[]): string;
export declare function formatSearchAll(query: string, limit: number): string;
export declare function formatBuiltins(): string;
