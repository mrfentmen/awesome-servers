export declare class CleverError extends Error {
}
export interface Organisation {
    id?: string;
    name?: string;
    description?: string;
    avatar?: string;
}
export interface AddonProvider {
    id?: string;
    name?: string;
    shortDesc?: string;
    providerId?: string;
}
export interface AddonPlan {
    id?: string;
    name?: string;
    slug?: string;
    price?: number;
}
export interface EnvVar {
    name: string;
    value: string;
}
export interface Drain {
    id?: string;
    url?: string;
    type?: string;
}
export declare function listOrganisations(): Promise<Organisation[]>;
export declare function getOrganisation(id: string): Promise<Organisation>;
export declare function createOrganisation(input: {
    name: string;
    description?: string;
}): Promise<Organisation>;
export declare function updateOrganisation(id: string, patch: {
    name?: string;
    description?: string;
}): Promise<Organisation>;
export declare function deleteOrganisation(id: string): Promise<void>;
export declare function listAddonProviders(orgId: string): Promise<AddonProvider[]>;
export declare function getAddonProvider(orgId: string, providerId: string): Promise<AddonProvider>;
export declare function updateAddonProvider(orgId: string, providerId: string, patch: Record<string, string | number | boolean>): Promise<AddonProvider>;
export declare function deleteAddonProvider(orgId: string, providerId: string): Promise<void>;
export declare function listAddonPlans(orgId: string, providerId: string): Promise<AddonPlan[]>;
export declare function getEnvironment(appId: string): Promise<EnvVar[]>;
export declare function setEnvironment(appId: string, vars: Record<string, string>): Promise<EnvVar[]>;
export declare function getLogs(appId: string, query?: {
    since?: string;
    until?: string;
    limit?: number;
}): Promise<string>;
export declare function listDrains(): Promise<Drain[]>;
export declare function listAppDrains(appId: string): Promise<Drain[]>;
export declare function createAppDrain(appId: string, url: string): Promise<Drain[]>;
export declare function deleteAppDrain(appId: string, idOrUrl: string): Promise<void>;
export declare function formatOrganisations(rows: Organisation[]): string;
export declare function formatOrganisation(o: Organisation): string;
export declare function formatProviders(rows: AddonProvider[]): string;
export declare function formatProvider(p: AddonProvider): string;
export declare function formatPlans(rows: AddonPlan[]): string;
export declare function formatEnv(rows: EnvVar[]): string;
export declare function formatDrains(rows: Drain[]): string;
