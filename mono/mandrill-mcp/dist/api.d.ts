export declare class MandrillError extends Error {
}
export interface SendResult {
    email: string;
    status: string;
    rejectReason?: string;
    id?: string;
}
export interface MessageInfo {
    id: string;
    email?: string;
    subject?: string;
    sender?: string;
    template?: string;
    state?: string;
    ts?: number;
    opens: number;
    clicks: number;
}
export declare function sendEmail(message: Record<string, unknown>): Promise<SendResult[]>;
export declare function sendTemplateEmail(templateName: string, templateContent: Record<string, unknown>[], message: Record<string, unknown>): Promise<SendResult[]>;
export declare function sendRawEmail(args: {
    rawMessage: string;
    to: string[];
    fromEmail: string;
    fromName?: string;
    subject?: string;
}): Promise<SendResult[]>;
export declare function searchMessages(query: string, options?: {
    limit?: number;
    dateFrom?: string;
    dateTo?: string;
    senders?: string[];
}): Promise<MessageInfo[]>;
export declare function getMessageInfo(id: string): Promise<MessageInfo | null>;
/** Mandrill returns the stored HTML as a bare JSON string. */
export declare function getMessageContent(id: string): Promise<string>;
export declare function listScheduledMessages(to?: string): Promise<MessageInfo[]>;
export declare function cancelScheduledMessage(id: string): Promise<string>;
export declare function rescheduleMessage(id: string, sendAt: string): Promise<string>;
export declare function parseEmail(rawMessage: string): Promise<Record<string, unknown>>;
export interface Template {
    slug: string;
    name?: string;
    subject?: string;
    publishName?: string;
    publishedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}
export declare function addTemplate(args: {
    name: string;
    code: string;
    fromEmail?: string;
    fromName?: string;
    subject?: string;
    text?: string;
}): Promise<Template>;
export declare function listTemplates(): Promise<Template[]>;
export declare function getTemplate(name: string): Promise<Template | null>;
export declare function updateTemplate(name: string, fields: {
    code?: string;
    fromEmail?: string;
    fromName?: string;
    subject?: string;
    text?: string;
}): Promise<Template>;
export declare function deleteTemplate(name: string): Promise<string>;
export declare function renderTemplate(templateName: string, templateContent: Record<string, unknown>[], mergeVars?: Record<string, unknown>[]): Promise<string>;
export declare function publishTemplate(name: string, code?: string): Promise<Template>;
export declare function ping(): Promise<string>;
export interface UserInfo {
    username?: string;
    email?: string;
    reputation?: number;
    hourlyQuota?: number;
    backlog?: number;
}
export declare function getUserInfo(): Promise<UserInfo>;
export declare function listSenders(): Promise<Record<string, unknown>[]>;
export interface Tag {
    tag: string;
    sent?: number;
    hardBounces?: number;
    softBounces?: number;
    rejects?: number;
    opens?: number;
    clicks?: number;
    uniqueOpens?: number;
    uniqueClicks?: number;
}
export declare function listTags(): Promise<Tag[]>;
export declare function deleteTag(tag: string): Promise<string>;
export interface Reject {
    email: string;
    reason?: string;
    detail?: string;
    createdAt?: string;
    expired?: boolean;
}
export declare function listRejects(includeExpired?: boolean): Promise<Reject[]>;
export declare function deleteReject(email: string): Promise<string>;
export interface Webhook {
    id: number;
    url: string;
    description?: string;
    createdAt?: string;
    lastSentAt?: string;
    batchesSent?: number;
    batchesFailed?: number;
}
export declare function listWebhooks(): Promise<Webhook[]>;
export declare function addWebhook(url: string, description?: string, events?: string[]): Promise<Webhook>;
export declare function deleteWebhook(id: number): Promise<string>;
export interface InboundDomain {
    domain: string;
    created_at?: string;
    valid_mx?: boolean;
}
export declare function listInboundDomains(): Promise<InboundDomain[]>;
export declare function listInboundRoutes(domain?: string): Promise<Record<string, unknown>[]>;
export declare function addInboundDomain(domain: string): Promise<InboundDomain>;
export interface Subaccount {
    id: string;
    name?: string;
    reputation?: number;
    status?: string;
    createdAt?: string;
}
export declare function listSubaccounts(): Promise<Subaccount[]>;
export declare function addSubaccount(id: string, name?: string, notes?: string): Promise<Subaccount>;
export declare function listUrls(): Promise<Record<string, unknown>[]>;
export declare function listExports(): Promise<Record<string, unknown>[]>;
export declare function listMetadata(): Promise<Record<string, unknown>[]>;
export declare function listAllowlist(): Promise<Record<string, unknown>[]>;
export declare function formatSendResults(results: SendResult[]): string;
export declare function formatMessage(m: MessageInfo, index?: number): string;
export declare function formatTemplate(t: Template, index?: number): string;
export declare function formatTag(t: Tag, index?: number): string;
export declare function formatReject(r: Reject, index?: number): string;
export declare function formatWebhook(w: Webhook, index?: number): string;
export declare function formatSubaccount(s: Subaccount, index?: number): string;
/** Compact rendering for endpoints whose payload shape Mandrill does not pin down. */
export declare function formatRows(rows: Record<string, unknown>[], emptyMessage: string): string;
