export declare class SvixError extends Error {
    constructor(message: string);
}
export interface Application {
    id: string;
    name: string;
    uid?: string;
    rateLimit?: number;
    createdAt: string;
    updatedAt: string;
}
export interface Endpoint {
    id: string;
    url: string;
    description?: string;
    uid?: string;
    rateLimit?: number;
    disabled?: boolean;
    filterTypes: string[];
    channels: string[];
    createdAt: string;
    updatedAt: string;
}
export interface EndpointSecret {
    key: string;
    keyId?: string;
}
export interface Message {
    id: string;
    eventType: string;
    eventId?: string;
    channels: string[];
    payload: unknown;
    timestamp: string;
}
export interface Attempt {
    id: string;
    msgId: string;
    endpointId: string;
    url?: string;
    responseStatusCode?: number;
    response: string;
    responseDurationMs?: number;
    status: string;
    timestamp: string;
}
export interface EndpointStats {
    success: number;
    pending: number;
    fail: number;
}
export interface Integration {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
}
export interface Paged<T> {
    items: T[];
    iterator: string | null;
    done: boolean;
}
export declare function listApplications(limit?: number, iterator?: string): Promise<Paged<Application>>;
export declare function createApplication(body: Record<string, unknown>): Promise<Application>;
export declare function getApplication(appId: string): Promise<Application>;
export declare function updateApplication(appId: string, body: Record<string, unknown>): Promise<Application>;
export declare function deleteApplication(appId: string): Promise<void>;
export declare function listEndpoints(appId: string, limit?: number, iterator?: string): Promise<Paged<Endpoint>>;
export declare function createEndpoint(appId: string, body: Record<string, unknown>): Promise<Endpoint>;
export declare function getEndpoint(appId: string, endpointId: string): Promise<Endpoint>;
export declare function updateEndpoint(appId: string, endpointId: string, body: Record<string, unknown>): Promise<Endpoint>;
export declare function deleteEndpoint(appId: string, endpointId: string): Promise<void>;
export declare function getEndpointSecret(appId: string, endpointId: string): Promise<EndpointSecret>;
export declare function rotateEndpointSecret(appId: string, endpointId: string, body?: Record<string, unknown>): Promise<EndpointSecret>;
export declare function getEndpointStats(appId: string, endpointId: string, since?: string, until?: string): Promise<EndpointStats>;
export declare function listMessages(appId: string, limit?: number, iterator?: string): Promise<Paged<Message>>;
export declare function createMessage(appId: string, body: Record<string, unknown>): Promise<Message>;
export declare function getMessage(appId: string, msgId: string): Promise<Message>;
export declare function listMessageAttempts(appId: string, msgId: string, limit?: number, iterator?: string): Promise<Paged<Attempt>>;
export declare function getAttempt(appId: string, msgId: string, attemptId: string): Promise<Attempt>;
export declare function listEndpointAttempts(appId: string, endpointId: string, limit?: number, iterator?: string): Promise<Paged<Attempt>>;
export declare function listIntegrations(appId: string, limit?: number, iterator?: string): Promise<Paged<Integration>>;
export declare function createIntegration(appId: string, body: Record<string, unknown>): Promise<Integration>;
export declare function getIntegration(appId: string, integId: string): Promise<Integration>;
export declare function updateIntegration(appId: string, integId: string, body: Record<string, unknown>): Promise<Integration>;
export declare function deleteIntegration(appId: string, integId: string): Promise<void>;
export declare function getIntegrationKey(appId: string, integId: string): Promise<EndpointSecret>;
export declare function rotateIntegrationKey(appId: string, integId: string): Promise<EndpointSecret>;
export declare function formatApplication(item: Application, index?: number): string;
export declare function formatEndpoint(item: Endpoint, index?: number): string;
export declare function formatSecret(item: EndpointSecret): string;
export declare function formatMessage(item: Message, index?: number): string;
export declare function formatAttempt(item: Attempt, index?: number): string;
export declare function formatStats(item: EndpointStats): string;
export declare function formatIntegration(item: Integration, index?: number): string;
export declare function formatPage<T>(page: Paged<T>, format: (item: T, index: number) => string, what: string): string;
