export declare function findSynonyms(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findAntonyms(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findRhymes(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findSimilarSounding(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findByPattern(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findRelatedWords(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findAdjectivesForNoun(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function findNounsForAdjective(args: unknown): Promise<import("./types.js").WordResult[]>;
export declare function getWordInfo(args: unknown): Promise<import("./types.js").WordInfo | {
    error: string;
}>;
export declare function autocomplete(args: unknown): Promise<{
    word: string;
    score: number;
}[]>;
export declare function handleToolCall(name: string, args: unknown): Promise<unknown>;
