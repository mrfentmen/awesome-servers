import { z } from "zod";
export declare const FindSynonymsSchema: z.ZodObject<{
    word: z.ZodString;
    max: z.ZodDefault<z.ZodNumber>;
    topic: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    word: string;
    max: number;
    topic?: string | undefined;
}, {
    word: string;
    max?: number | undefined;
    topic?: string | undefined;
}>;
export declare const FindAntonymsSchema: z.ZodObject<{
    word: z.ZodString;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    word: string;
    max: number;
}, {
    word: string;
    max?: number | undefined;
}>;
export declare const FindRhymesSchema: z.ZodObject<{
    word: z.ZodString;
    type: z.ZodDefault<z.ZodEnum<["perfect", "near"]>>;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    word: string;
    max: number;
    type: "perfect" | "near";
}, {
    word: string;
    max?: number | undefined;
    type?: "perfect" | "near" | undefined;
}>;
export declare const FindSimilarSoundingSchema: z.ZodObject<{
    text: z.ZodString;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    max: number;
    text: string;
}, {
    text: string;
    max?: number | undefined;
}>;
export declare const FindByPatternSchema: z.ZodObject<{
    pattern: z.ZodString;
    meaning_hint: z.ZodOptional<z.ZodString>;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    max: number;
    pattern: string;
    meaning_hint?: string | undefined;
}, {
    pattern: string;
    max?: number | undefined;
    meaning_hint?: string | undefined;
}>;
export declare const FindRelatedWordsSchema: z.ZodObject<{
    word: z.ZodString;
    relation_type: z.ZodDefault<z.ZodEnum<["meaning", "triggers", "broader", "narrower"]>>;
    topic: z.ZodOptional<z.ZodString>;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    word: string;
    max: number;
    relation_type: "meaning" | "triggers" | "broader" | "narrower";
    topic?: string | undefined;
}, {
    word: string;
    max?: number | undefined;
    topic?: string | undefined;
    relation_type?: "meaning" | "triggers" | "broader" | "narrower" | undefined;
}>;
export declare const FindAdjectivesSchema: z.ZodObject<{
    noun: z.ZodString;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    noun: string;
    max: number;
}, {
    noun: string;
    max?: number | undefined;
}>;
export declare const FindNounsSchema: z.ZodObject<{
    adjective: z.ZodString;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    adjective: string;
    max: number;
}, {
    adjective: string;
    max?: number | undefined;
}>;
export declare const GetWordInfoSchema: z.ZodObject<{
    word: z.ZodString;
}, "strip", z.ZodTypeAny, {
    word: string;
}, {
    word: string;
}>;
export declare const AutocompleteSchema: z.ZodObject<{
    prefix: z.ZodString;
    max: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    max: number;
    prefix: string;
}, {
    prefix: string;
    max?: number | undefined;
}>;
export type FindSynonymsInput = z.infer<typeof FindSynonymsSchema>;
export type FindAntonymsInput = z.infer<typeof FindAntonymsSchema>;
export type FindRhymesInput = z.infer<typeof FindRhymesSchema>;
export type FindSimilarSoundingInput = z.infer<typeof FindSimilarSoundingSchema>;
export type FindByPatternInput = z.infer<typeof FindByPatternSchema>;
export type FindRelatedWordsInput = z.infer<typeof FindRelatedWordsSchema>;
export type FindAdjectivesInput = z.infer<typeof FindAdjectivesSchema>;
export type FindNounsInput = z.infer<typeof FindNounsSchema>;
export type GetWordInfoInput = z.infer<typeof GetWordInfoSchema>;
export type AutocompleteInput = z.infer<typeof AutocompleteSchema>;
