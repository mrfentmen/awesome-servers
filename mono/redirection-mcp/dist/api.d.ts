export declare class RedirectionError extends Error {
    constructor(message: string);
}
export interface Project {
    id: string;
    name: string;
    description?: string;
    hostname?: string;
    createdAt?: string;
    updatedAt?: string;
}
export interface Rule {
    id: string;
    projectId?: string;
    action?: string;
    value?: string;
    note?: string;
    enabled?: boolean;
    position?: number;
}
export interface RuleChange {
    id: string;
    projectId?: string;
    ruleId?: string;
    action?: string;
    value?: string;
    note?: string;
    status?: string;
    createdAt?: string;
}
export interface RuleSetVersion {
    id: string;
    projectId?: string;
    number?: number;
    status?: string;
    publishedAt?: string;
    createdAt?: string;
}
export interface Crawl {
    id: string;
    projectId?: string;
    status?: string;
    startedAt?: string;
    finishedAt?: string;
    urlCount?: number;
}
export interface CrawlUrl {
    id: string;
    crawlId?: string;
    url?: string;
    statusCode?: number;
    redirectCount?: number;
}
export interface ImportJob {
    id: string;
    projectId?: string;
    status?: string;
    format?: string;
    createdAt?: string;
    importedCount?: number;
}
export interface UrlExplanation {
    id: string;
    url?: string;
    status?: string;
    matchedRules?: string[];
}
export interface ImpactAnalysis {
    id: string;
    status?: string;
    affectedRuleCount?: number;
    affectedUrlCount?: number;
}
export interface Instance {
    id: string;
    name?: string;
    type?: string;
    status?: string;
    version?: string;
    lastSeenAt?: string;
}
export interface AggregateLog {
    id: string;
    projectId?: string;
    periodStart?: string;
    periodEnd?: string;
    hits?: number;
    misses?: number;
}
export interface Invitation {
    id: string;
    email?: string;
    role?: string;
    status?: string;
    createdAt?: string;
}
export interface AgentRule {
    id: string;
    projectId?: string;
    action?: string;
    value?: string;
}
export declare function listProjects(limit?: number, page?: number): Promise<Project[]>;
export declare function createProject(body: Record<string, unknown>): Promise<Project>;
export declare function getProject(id: string): Promise<Project>;
export declare function updateProject(id: string, body: Record<string, unknown>): Promise<Project>;
export declare function deleteProject(id: string): Promise<void>;
export declare function listRules(limit?: number, page?: number): Promise<Rule[]>;
export declare function getRule(id: string): Promise<Rule>;
export declare function listRuleChanges(limit?: number, page?: number): Promise<RuleChange[]>;
export declare function createRuleChange(body: Record<string, unknown>): Promise<RuleChange>;
export declare function getRuleChange(id: string): Promise<RuleChange>;
export declare function deleteRuleChange(id: string): Promise<void>;
export declare function listRuleSetVersions(limit?: number, page?: number): Promise<RuleSetVersion[]>;
export declare function getRuleSetVersion(id: string): Promise<RuleSetVersion>;
export declare function publishRuleSetVersion(id: string): Promise<RuleSetVersion>;
export declare function clearRuleSetVersion(id: string): Promise<RuleSetVersion>;
export declare function exportRules(): Promise<unknown>;
export declare function getRuleStatistics(id?: string): Promise<unknown>;
export declare function listCrawls(limit?: number, page?: number): Promise<Crawl[]>;
export declare function createCrawl(body: Record<string, unknown>): Promise<Crawl>;
export declare function getCrawl(id: string): Promise<Crawl>;
export declare function cancelCrawl(id: string): Promise<Crawl>;
export declare function listCrawlUrls(limit?: number, page?: number): Promise<CrawlUrl[]>;
export declare function listImports(limit?: number, page?: number): Promise<ImportJob[]>;
export declare function createImport(body: Record<string, unknown>): Promise<ImportJob>;
export declare function getImport(id: string): Promise<ImportJob>;
export declare function explainUrls(body: Record<string, unknown>): Promise<UrlExplanation[]>;
export declare function getUrlExplanation(id: string): Promise<UrlExplanation>;
export declare function impactOfRuleChanges(body: Record<string, unknown>): Promise<ImpactAnalysis>;
export declare function getImpactAnalysis(id: string): Promise<ImpactAnalysis>;
export declare function listInstances(limit?: number, page?: number): Promise<Instance[]>;
export declare function getInstance(id: string): Promise<Instance>;
export declare function updateInstance(id: string, body: Record<string, unknown>): Promise<Instance>;
export declare function listAggregateLogs(limit?: number, page?: number): Promise<AggregateLog[]>;
export declare function getAggregateLog(id: string): Promise<AggregateLog>;
export declare function listInvitations(limit?: number, page?: number): Promise<Invitation[]>;
export declare function createInvitation(body: Record<string, unknown>): Promise<Invitation>;
export declare function listAgentRules(limit?: number, page?: number): Promise<AgentRule[]>;
export declare function listAgentRuleStraights(limit?: number, page?: number): Promise<AgentRule[]>;
export declare function listAgentRuleComplexes(limit?: number, page?: number): Promise<AgentRule[]>;
export declare function formatProject(project: Project): string;
export declare function formatProjects(projects: Project[]): string;
export declare function formatRule(rule: Rule): string;
export declare function formatRules(rules: Rule[]): string;
export declare function formatRuleChange(change: RuleChange): string;
export declare function formatRuleChanges(changes: RuleChange[]): string;
export declare function formatRuleSetVersion(version: RuleSetVersion): string;
export declare function formatRuleSetVersions(versions: RuleSetVersion[]): string;
export declare function formatCrawl(crawl: Crawl): string;
export declare function formatCrawls(crawls: Crawl[]): string;
export declare function formatCrawlUrls(urls: CrawlUrl[]): string;
export declare function formatImport(job: ImportJob): string;
export declare function formatImports(jobs: ImportJob[]): string;
export declare function formatExplanation(explanation: UrlExplanation): string;
export declare function formatExplanations(explanations: UrlExplanation[]): string;
export declare function formatImpact(impact: ImpactAnalysis): string;
export declare function formatInstance(instance: Instance): string;
export declare function formatInstances(instances: Instance[]): string;
export declare function formatAggregateLog(log: AggregateLog): string;
export declare function formatAggregateLogs(logs: AggregateLog[]): string;
export declare function formatInvitation(invitation: Invitation): string;
export declare function formatInvitations(invitations: Invitation[]): string;
export declare function formatAgentRules(rules: AgentRule[]): string;
export declare function formatUnknown(label: string, payload: unknown): string;
