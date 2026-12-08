export interface Meta {
    language: string;
    repo: string;
    site: string;
    commit: string;
    docs: number;
    builtins: number;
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
export interface Builtin {
    name: string;
    signature: string;
    returns: string | null;
    description: string;
    category: string;
}
export interface Keyword {
    word: string;
    kind: string;
}
export interface Sample {
    name: string;
    path: string;
    bytes: number;
    code: string;
}
export declare const meta: Meta;
export declare const docs: Section[];
export declare const builtins: Builtin[];
export declare const keywords: Keyword[];
export declare const samples: Sample[];
export declare const sectionsById: Map<string, Section>;
export interface DocGroup {
    doc: string;
    docTitle: string;
    count: number;
}
export declare function docGroups(): DocGroup[];
export declare function sectionsOf(doc?: string): Section[];
export interface CategoryCount {
    category: string;
    count: number;
}
export declare function categoryCounts(): CategoryCount[];
export declare function builtinsInCategory(category: string): Builtin[];
export declare function clip(text: string): string;
export interface DocHit {
    section: Section;
    inTitle: boolean;
    snippet: string;
}
export declare function searchDocs(query: string, limit: number): DocHit[];
export interface BuiltinHit {
    builtin: Builtin;
    inName: boolean;
}
export declare function searchBuiltins(query: string, category: string | undefined, limit: number): BuiltinHit[];
export interface BuiltinLookup {
    exact: Builtin[];
    prefixed: Builtin[];
}
export declare function lookupBuiltin(name: string): BuiltinLookup;
export declare function keywordsByKind(kind?: string): Map<string, Keyword[]>;
export declare function findSample(name: string): Sample | null;
export interface SampleHit {
    sample: Sample;
    snippet: string;
}
export declare function searchSamples(query: string, limit: number): SampleHit[];
export declare function formatOverview(): string;
export declare function formatDocs(): string;
export declare function formatSections(doc?: string): string;
export declare function formatSection(id: string): string;
export declare function formatDocSearch(query: string, limit: number): string;
export declare function formatBuiltinLookup(name: string): string;
export declare function formatBuiltinSearch(query: string, category: string | undefined, limit: number): string;
export declare function formatCategories(): string;
export declare function formatCategory(category: string): string;
export declare function formatKeywords(kind?: string): string;
export declare function formatCheatsheet(): string;
export declare function formatSampleList(): string;
export declare function formatSample(name: string): string;
export declare function formatSampleSearch(query: string, limit: number): string;
