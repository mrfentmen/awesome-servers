/**
 * Microcks REST client.
 *
 * Base URL and token come from the environment because Microcks is self-hosted:
 *   MICROCKS_BASE_URL  e.g. https://microcks.example.com/api
 *   MICROCKS_TOKEN     optional bearer token (Keycloak / service account)
 */
export declare class MicrocksError extends Error {
    constructor(message: string);
}
export interface MicrocksService {
    id?: string;
    name?: string;
    version?: string;
    type?: string;
    labels: Record<string, string>;
}
export interface MicrocksJob {
    id?: string;
    name?: string;
    repository?: string;
    branch?: string;
    frequency?: string;
    active?: boolean;
    lastExecution?: number;
    lastStatus?: string;
}
export interface MicrocksTestResult {
    id?: string;
    serviceId?: string;
    testNumber?: number;
    success?: boolean;
    inProgress?: boolean;
    elapsedTime?: number;
    createdDate?: number;
}
export interface MicrocksSecret {
    id?: string;
    name?: string;
    description?: string;
}
export interface MicrocksMetrics {
    title: string;
    rows: Array<{
        label: string;
        value: string;
    }>;
}
export declare function formatService(service: MicrocksService, index?: number): string;
export declare function formatServices(services: MicrocksService[]): string;
export declare function formatJob(job: MicrocksJob, index?: number): string;
export declare function formatJobs(jobs: MicrocksJob[]): string;
export declare function formatTestResult(result: MicrocksTestResult, index?: number): string;
export declare function formatTestResults(results: MicrocksTestResult[]): string;
export declare function formatSecret(secret: MicrocksSecret, index?: number): string;
export declare function formatSecrets(secrets: MicrocksSecret[]): string;
export declare function formatMetrics(metrics: MicrocksMetrics): string;
export declare function listServices(name?: string, labels?: string): Promise<MicrocksService[]>;
export declare function searchServices(name: string): Promise<MicrocksService[]>;
export declare function countServices(): Promise<number>;
export declare function listServiceLabels(): Promise<string[]>;
export declare function getService(id: string): Promise<MicrocksService | null>;
export declare function deleteService(id: string): Promise<void>;
export declare function updateServiceMetadata(id: string, metadata: Record<string, unknown>): Promise<MicrocksService | null>;
export declare function listJobs(): Promise<MicrocksJob[]>;
export declare function createJob(body: Record<string, unknown>): Promise<MicrocksJob | null>;
export declare function getJob(id: string): Promise<MicrocksJob | null>;
export declare function updateJob(id: string, body: Record<string, unknown>): Promise<MicrocksJob | null>;
export declare function deleteJob(id: string): Promise<void>;
export declare function setJobState(id: string, action: "activate" | "start" | "stop"): Promise<string>;
export declare function createTest(serviceId: string, testEndpoint: string, timeout?: number): Promise<MicrocksTestResult | null>;
export declare function listTestResults(serviceId: string): Promise<MicrocksTestResult[]>;
export declare function countTestResults(serviceId: string): Promise<number>;
export declare function latestTestResults(): Promise<MicrocksTestResult[]>;
export declare function listSecrets(): Promise<MicrocksSecret[]>;
export declare function createSecret(name: string, value: string, description?: string): Promise<MicrocksSecret | null>;
export declare function updateSecret(id: string, value: string, description?: string): Promise<MicrocksSecret | null>;
export declare function deleteSecret(id: string): Promise<void>;
export declare function getConformanceAggregate(): Promise<MicrocksMetrics>;
export declare function getServiceConformance(serviceId: string): Promise<MicrocksMetrics>;
export declare function getGlobalInvocations(day?: number): Promise<MicrocksMetrics>;
export declare function getLatestGlobalInvocations(): Promise<MicrocksMetrics>;
export declare function getTopInvocations(day?: number, limit?: number): Promise<MicrocksMetrics>;
export declare function getServiceInvocations(serviceName: string, serviceVersion: string): Promise<MicrocksMetrics>;
export declare function listResources(name: string): Promise<string>;
export declare function listServiceResources(serviceId: string): Promise<string>;
export declare function exportSnapshot(): Promise<string>;
export declare function importSnapshot(snapshot: string): Promise<string>;
export declare function getFeaturesConfig(): Promise<MicrocksMetrics>;
