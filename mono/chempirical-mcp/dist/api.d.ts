export declare class ChempiricalError extends Error {
}
export interface MoleculeSummary {
    cas?: string;
    name?: string;
    molarMass?: number;
    formula?: string;
    similarity?: number;
}
export interface SearchResult {
    results: MoleculeSummary[];
    total?: number;
    capped?: boolean;
}
export interface Molecule {
    cas?: string;
    name?: string;
    formula?: string;
    smiles?: string;
    inchi?: string;
    inchiKey?: string;
    molarMass?: number;
    exactMass?: number;
    density?: string;
    meltingPoint?: string;
    boilingPoint?: string;
    imageUrl?: string;
}
export interface IdentifyResult {
    name?: string;
    cas?: string;
    sameStereo?: boolean;
    structureKey?: string;
}
export interface ResolvedCompound {
    term?: string;
    name?: string;
    cas?: string;
    formula?: string;
    molarMass?: number;
    signalWord?: string;
    hazards?: string[];
}
export interface AntoineRow {
    cas?: string;
    name?: string;
    smiles?: string;
    a?: number;
    b?: number;
    c?: number;
    minTemp?: number;
    maxTemp?: number;
}
export interface AzeotropeRow {
    components?: string[];
    type?: string;
    temperatureC?: number;
    pressure?: string;
}
export interface ReactionSummary {
    slug?: string;
    name?: string;
    type?: string;
    source?: string;
}
export interface ReactionParticipant {
    name?: string;
    role?: string;
    equivalents?: number | null;
    massG?: number;
}
export declare function searchMolecules(q: string, limit?: number, offset?: number): Promise<SearchResult>;
export declare function getMolecule(cas: string): Promise<Molecule>;
export declare function substructureSearch(substructure: string, limit?: number, offset?: number): Promise<SearchResult>;
export declare function similaritySearch(smiles: string, limit?: number, offset?: number): Promise<SearchResult>;
export declare function identifyStructure(smiles: string): Promise<IdentifyResult>;
export declare function resolveTerms(terms: string[]): Promise<ResolvedCompound[]>;
export declare function suggestMolecules(q: string): Promise<MoleculeSummary[]>;
export declare function getStructureSvg(cas: string, theme?: "light" | "dark"): Promise<string>;
export declare function listReactions(opts?: {
    q?: string;
    reactionType?: string;
    source?: string;
    calcReady?: boolean;
    limit?: number;
    offset?: number;
}): Promise<ReactionSummary[]>;
export declare function getReaction(slug: string): Promise<{
    slug: string;
    participants: ReactionParticipant[];
}>;
export declare function scaleReaction(slug: string, anchorCas: string, anchorUnit: "g" | "mL" | "mmol" | "mol", anchorValue: number): Promise<ReactionParticipant[]>;
export declare function listAntoine(limit?: number, offset?: number): Promise<{
    rows: AntoineRow[];
    total: number;
}>;
export declare function listAzeotropes(limit?: number, offset?: number): Promise<{
    rows: AzeotropeRow[];
    total: number;
}>;
export declare function formatSummary(m: MoleculeSummary, index?: number): string;
export declare function formatSearch(r: SearchResult): string;
export declare function formatMolecule(m: Molecule): string;
export declare function formatIdentify(r: IdentifyResult): string;
export declare function formatResolved(rows: ResolvedCompound[]): string;
export declare function formatReactionList(rows: ReactionSummary[]): string;
export declare function formatParticipants(slug: string, rows: ReactionParticipant[]): string;
export declare function formatAntoine(rows: AntoineRow[], total: number): string;
export declare function formatAzeotropes(rows: AzeotropeRow[], total: number): string;
