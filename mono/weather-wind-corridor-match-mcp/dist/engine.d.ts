import { z } from "zod";
export declare const CONDITIONS: readonly ["new", "good", "fair", "worn"];
export type Condition = (typeof CONDITIONS)[number];
export interface CategoryConfig {
    id: string;
    label: string;
    baseline: number;
}
export interface MetricConfig {
    id: string;
    label: string;
    unit: string;
    target: number;
    direction: "lower" | "higher";
}
export interface DependencyGroup {
    id: string;
    label: string;
    categories: string[];
}
export interface ServerConfig {
    name: string;
    title: string;
    description: string;
    prefix: string;
    entity: string;
    categories: CategoryConfig[];
    metric: MetricConfig;
    target: {
        maxItems: number;
        budget: number | null;
        coverage: number;
        expiryDays: number;
    };
    dependencies: DependencyGroup[];
    sample: RawItem[];
}
export declare const itemSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    name: z.ZodString;
    category: z.ZodString;
    tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    cost: z.ZodOptional<z.ZodNumber>;
    quantity: z.ZodOptional<z.ZodNumber>;
    acquired: z.ZodOptional<z.ZodString>;
    expires: z.ZodOptional<z.ZodString>;
    lastUsed: z.ZodOptional<z.ZodString>;
    condition: z.ZodOptional<z.ZodEnum<["new", "good", "fair", "worn"]>>;
    notes: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    category: string;
    id?: string | undefined;
    tags?: string[] | undefined;
    cost?: number | undefined;
    quantity?: number | undefined;
    acquired?: string | undefined;
    expires?: string | undefined;
    lastUsed?: string | undefined;
    condition?: "new" | "good" | "fair" | "worn" | undefined;
    notes?: string | undefined;
}, {
    name: string;
    category: string;
    id?: string | undefined;
    tags?: string[] | undefined;
    cost?: number | undefined;
    quantity?: number | undefined;
    acquired?: string | undefined;
    expires?: string | undefined;
    lastUsed?: string | undefined;
    condition?: "new" | "good" | "fair" | "worn" | undefined;
    notes?: string | undefined;
}>;
export type RawItem = z.infer<typeof itemSchema>;
export declare const targetSchema: z.ZodObject<{
    maxItems: z.ZodOptional<z.ZodNumber>;
    budget: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    coverage: z.ZodOptional<z.ZodNumber>;
    expiryDays: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    maxItems?: number | undefined;
    budget?: number | null | undefined;
    coverage?: number | undefined;
    expiryDays?: number | undefined;
}, {
    maxItems?: number | undefined;
    budget?: number | null | undefined;
    coverage?: number | undefined;
    expiryDays?: number | undefined;
}>;
export type TargetInput = z.infer<typeof targetSchema>;
export interface TargetProfile {
    maxItems: number;
    budget: number | null;
    coverage: number;
    expiryDays: number;
}
export interface DataIssue {
    code: string;
    severity: "error" | "warning";
    message: string;
    itemId?: string;
}
export interface CollectionItem {
    id: string;
    name: string;
    category: string;
    tags: string[];
    cost: number | null;
    quantity: number | null;
    acquired: string | null;
    expires: string | null;
    lastUsed: string | null;
    condition: Condition;
    notes: string | null;
    dataFields: number;
}
export interface LoadedCollection {
    items: CollectionItem[];
    issues: DataIssue[];
    source: string;
    rawCount: number;
}
export interface Gap {
    type: "category" | "expiry" | "dependency";
    key: string;
    missing: number;
    severity: "high" | "medium" | "low";
    message: string;
}
export interface Risk {
    code: string;
    severity: "critical" | "high" | "medium" | "low";
    message: string;
    impact: number;
}
export interface Constraint {
    key: string;
    label: string;
    pass: boolean;
    actual: unknown;
    target: unknown;
    message: string;
}
export interface DuplicateGroup {
    key: string;
    count: number;
    ids: string[];
    names: string[];
}
export interface Fix {
    action: string;
    impact: number;
    effort: number;
    score: number;
    source: string;
}
export interface Analysis {
    target: TargetProfile;
    itemCount: number;
    items: CollectionItem[];
    categoryCounts: Record<string, number>;
    unknownCategories: string[];
    totalCost: number;
    knownCostCount: number;
    totalQuantity: number;
    knownQuantityCount: number;
    expired: CollectionItem[];
    expiring: CollectionItem[];
    metricRows: Array<{
        id: string;
        name: string;
        value: number | null;
    }>;
    metricMean: number;
    metricPassCount: number;
    metricKnownCount: number;
    categoryCoverage: Record<string, number>;
    coverageScore: number;
    conditionScore: number;
    dataCompleteness: number;
    readiness: number;
    confidence: number;
    gaps: Gap[];
    risks: Risk[];
    constraints: Constraint[];
    duplicates: DuplicateGroup[];
    variance: {
        metric: {
            count: number;
            mean: number;
            variance: number;
            stddev: number;
            min: number;
            max: number;
        };
        categories: {
            mean: number;
            variance: number;
        };
        tagDiversity: number;
    };
    benchmark: {
        rows: Array<{
            metric: string;
            value: number;
            target: string;
            pass: boolean;
        }>;
        passed: number;
        total: number;
        verdict: "strong" | "mixed" | "thin";
    };
    options: Array<{
        name: string;
        maxItems: number;
        expected: Record<string, number>;
        fit: number;
    }>;
    tradeoffs: Array<{
        title: string;
        current: string;
        note: string;
    }>;
    checklist: Array<{
        item: string;
        done: boolean;
    }>;
    quickWins: Fix[];
    fixes: Fix[];
    nextSteps: Fix[];
    questions: string[];
    edgeCases: string[];
    dataIssues: DataIssue[];
    summary: {
        items: number;
        readiness: number;
        confidence: number;
        totalCost: number;
        metricMean: number;
        gaps: number;
        risks: number;
        duplicates: number;
        dataIssues: number;
    };
}
export declare function loadCollection(input: {
    items?: unknown[];
    content?: string;
    path?: string;
    cwd?: string;
}): Promise<LoadedCollection>;
export declare function normalizeTarget(input?: TargetInput): TargetProfile;
export declare function analyze(loaded: LoadedCollection, targetInput?: TargetProfile): Analysis;
export declare function changeSet(before: LoadedCollection, after: LoadedCollection): {
    counts: {
        before: number;
        after: number;
        added: number;
        removed: number;
        changed: number;
    };
    added: CollectionItem[];
    removed: CollectionItem[];
    changed: {
        before: CollectionItem | undefined;
        after: CollectionItem;
    }[];
};
