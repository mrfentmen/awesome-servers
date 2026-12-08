export declare class SinaoError extends Error {
}
export interface SinaoApp {
    id?: string;
    name?: string;
    description?: string;
    createdAt?: string;
}
export interface AccessProfile {
    id?: string;
    name?: string;
    label?: string;
}
export interface Invitation {
    id?: string;
    email?: string;
    status?: string;
    createdAt?: string;
}
export interface UserAccess {
    userId?: string;
    role?: string;
    profileId?: string;
    profileName?: string;
}
export interface AccountCategory {
    id?: string;
    name?: string;
    code?: string;
    type?: string;
}
export declare function listApps(): Promise<SinaoApp[]>;
export declare function getApp(appId: string): Promise<SinaoApp>;
export declare function createApp(name: string, description?: string): Promise<SinaoApp>;
export declare function getAppAccess(appId: string): Promise<UserAccess[]>;
export declare function listAccessProfiles(appId: string): Promise<AccessProfile[]>;
export declare function listInvitations(appId: string): Promise<Invitation[]>;
export declare function inviteUser(appId: string, email: string, profileId?: string): Promise<Invitation>;
export declare function deleteInvitation(appId: string, invitationId: string): Promise<void>;
export declare function getUserAccess(appId: string, userId: string): Promise<UserAccess>;
export declare function setUserAccess(appId: string, userId: string, profileId: string, role?: string): Promise<UserAccess>;
export declare function deleteUserAccess(appId: string, userId: string): Promise<void>;
export declare function listAccountCategories(appId: string): Promise<AccountCategory[]>;
export declare function getAccountCategory(appId: string, categoryId: string): Promise<AccountCategory>;
export declare function createAccountCategory(appId: string, name: string, code?: string, type?: string): Promise<AccountCategory>;
export declare function updateAccountCategory(appId: string, categoryId: string, patch: {
    name?: string;
    code?: string;
    type?: string;
}): Promise<AccountCategory>;
export declare function formatApp(a: SinaoApp, index?: number): string;
export declare function formatApps(rows: SinaoApp[]): string;
export declare function formatProfile(p: AccessProfile, index?: number): string;
export declare function formatProfiles(rows: AccessProfile[]): string;
export declare function formatInvitation(inv: Invitation, index?: number): string;
export declare function formatInvitations(rows: Invitation[]): string;
export declare function formatUserAccess(a: UserAccess, index?: number): string;
export declare function formatAccessList(rows: UserAccess[]): string;
export declare function formatCategory(c: AccountCategory, index?: number): string;
export declare function formatCategories(rows: AccountCategory[]): string;
export declare function errorMessage(e: unknown): string;
