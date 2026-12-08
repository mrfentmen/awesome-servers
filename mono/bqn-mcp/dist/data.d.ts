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
export interface BqnSymbol {
    module: string;
    kind: string;
    name: string;
    signature: string;
    description: string;
}
export interface Sample {
    name: string;
    path: string;
    bytes: number;
    code: string;
}
export declare const meta: Meta;
export declare const sections: Section[];
export declare const symbols: BqnSymbol[];
export declare const samples: Sample[];
export declare const TRUNCATE_AT = 60000;
export declare function truncate(text: string): string;
export declare function snippet(text: string, query: string): string;
export interface DocGroup {
    doc: string;
    docTitle: string;
    sections: number;
}
export declare function docGroups(): DocGroup[];
export declare function sectionsOfDoc(doc?: string): Section[];
export declare function findSection(id: string): Section | undefined;
export interface SectionHit {
    section: Section;
    snippet: string;
}
export declare function searchSections(query: string, limit?: number): SectionHit[];
/** The closest thing BQN has to a getting-started page. */
export declare function quickstartSections(): Section[];
export declare function lookupSymbol(name: string): BqnSymbol[];
export declare function searchSymbols(query: string, module?: string, limit?: number): BqnSymbol[];
export interface Counted {
    key: string;
    count: number;
}
export declare function moduleCounts(): Counted[];
export declare function kindCounts(): Counted[];
export declare function symbolsInModule(module: string): BqnSymbol[];
export declare function symbolsByKind(kind: string): BqnSymbol[];
/** Every section whose text contains the glyph, plus the first matching line. */
export interface GlyphHit {
    section: Section;
    line: string;
}
export declare function glyphLookup(glyph: string, limit?: number): GlyphHit[];
export declare function findSample(name: string): Sample | undefined;
export interface SampleHit {
    sample: Sample;
    snippet: string;
}
export declare function searchSamples(query: string, limit?: number): SampleHit[];
export declare function formatOverview(): string;
export declare function formatDocs(): string;
export declare function formatSectionList(doc?: string): string;
export declare function formatSection(section: Section): string;
export declare function formatSectionHits(hits: SectionHit[], query: string): string;
export declare function formatQuickstart(): string;
export declare function formatSymbol(s: BqnSymbol): string;
export declare function formatSymbolLookup(found: BqnSymbol[], name: string): string;
export declare function formatSymbolList(list: BqnSymbol[], head: string): string;
export declare function formatCounts(counts: Counted[], label: string): string;
export declare function formatGlyphHits(hits: GlyphHit[], glyph: string): string;
export declare function formatSamples(): string;
export declare function formatSample(s: Sample): string;
export declare function formatSampleHits(hits: SampleHit[], query: string): string;
export declare function formatSearchAll(query: string, docLimit?: number, symbolLimit?: number, sampleLimit?: number): string;
