export declare class ExaVaultError extends Error {
}
export interface Account {
    id?: number;
    company?: string;
    contactName?: string;
    email?: string;
    phone?: string;
    timezone?: string;
    plan?: string;
    quotaUsed?: number;
    quotaTotal?: number;
    users?: number;
}
export interface ResourceItem {
    id?: number;
    name?: string;
    path?: string;
    type?: string;
    size?: number;
    createdBy?: string;
    uploadedBy?: string;
    createdAt?: string;
    modifiedAt?: string;
    downloadUrl?: string;
    previewUrl?: string;
}
export interface EmailList {
    id?: number;
    name?: string;
    address?: string;
    createdBy?: string;
    createdAt?: string;
}
export interface Notification {
    id?: number;
    type?: string;
    email?: string;
    message?: string;
    createdAt?: string;
}
export interface ActivityRow {
    timestamp?: string;
    type?: string;
    user?: string;
    ipAddress?: string;
    path?: string;
    message?: string;
}
export interface Form {
    id?: number;
    name?: string;
    path?: string;
    submissions?: number;
}
export declare function getAccount(): Promise<Account>;
export declare function updateAccount(fields: {
    company?: string;
    contactName?: string;
    email?: string;
    phone?: string;
    timezone?: string;
}): Promise<Account>;
export declare function listResources(args: {
    path?: string;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
    offset?: number;
}): Promise<ResourceItem[]>;
export declare function listFolderContents(args: {
    id: number;
    sortBy?: string;
    sortOrder?: string;
}): Promise<ResourceItem[]>;
export declare function getResource(args: {
    path: string;
    type?: string;
}): Promise<ResourceItem>;
export declare function createFolder(args: {
    path: string;
    name: string;
}): Promise<ResourceItem>;
export declare function deleteResources(args: {
    path: string;
    recursive?: boolean;
}): Promise<string>;
export declare function copyResources(args: {
    resources: string[];
    destinationPath: string;
}): Promise<string>;
export declare function moveResources(args: {
    resources: string[];
    destinationPath: string;
}): Promise<string>;
export declare function compressResources(args: {
    resources: string[];
    destinationPath: string;
    name?: string;
}): Promise<string>;
export declare function extractResources(args: {
    resources: string[];
    destinationPath: string;
}): Promise<string>;
export declare function getDownloadUrl(args: {
    path: string;
}): Promise<string>;
export declare function getPreviewUrl(args: {
    path: string;
    size?: string;
}): Promise<string>;
export declare function listEmailLists(args: {
    limit?: number;
    offset?: number;
}): Promise<EmailList[]>;
export declare function createEmailList(args: {
    name: string;
    address: string;
}): Promise<EmailList>;
export declare function getEmailList(args: {
    id: number;
}): Promise<EmailList>;
export declare function deleteEmailList(args: {
    id: number;
}): Promise<string>;
export declare function listNotifications(args: {
    limit?: number;
    offset?: number;
}): Promise<Notification[]>;
export declare function createNotification(args: {
    type: string;
    email: string;
    message?: string;
}): Promise<Notification>;
export declare function deleteNotification(args: {
    id: number;
}): Promise<string>;
export declare function getSessionActivity(args: {
    startDate?: string;
    endDate?: string;
    type?: string;
    limit?: number;
}): Promise<ActivityRow[]>;
export declare function getWebhookActivity(args: {
    limit?: number;
}): Promise<ActivityRow[]>;
export declare function listForms(): Promise<Form[]>;
export declare function getForm(args: {
    id: number;
}): Promise<Form>;
export declare function formatAccount(account: Account): string;
export declare function formatResource(item: ResourceItem, index?: number): string;
export declare function formatResourceList(items: ResourceItem[], where: string): string;
export declare function formatEmailList(list: EmailList): string;
export declare function formatEmailLists(lists: EmailList[]): string;
export declare function formatNotification(item: Notification): string;
export declare function formatNotifications(items: Notification[]): string;
export declare function formatActivity(rows: ActivityRow[], label: string): string;
export declare function formatForm(form: Form): string;
export declare function formatForms(forms: Form[]): string;
