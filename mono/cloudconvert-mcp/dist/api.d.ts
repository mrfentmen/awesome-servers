export declare class CcError extends Error {
}
export interface Account {
    id: number;
    username: string;
    email: string;
    credits: number;
    created_at: string;
}
export interface Task {
    id: string;
    name: string;
    status: string;
    operation: string;
    message?: string | null;
    percent?: number;
    result?: {
        files?: Array<{
            filename?: string;
            url?: string;
            size?: number;
        }>;
        [key: string]: unknown;
    };
}
export interface Job {
    id: string;
    status: string;
    tag?: string | null;
    created_at: string;
    started_at?: string | null;
    ended_at?: string | null;
    tasks?: Task[];
}
export interface Format {
    input_format: string;
    output_format: string;
    engine?: string;
    engine_version?: string;
}
export declare function getAccount(): Promise<Account>;
export declare function listFormats(inputFormat?: string): Promise<Format[]>;
export declare function listJobs(status?: string, perPage?: number): Promise<Job[]>;
export interface CreateJobInput {
    tasks: Array<Record<string, unknown>>;
    tag?: string;
    redirectUrl?: string;
}
export declare function createJob(input: CreateJobInput): Promise<Job>;
export declare function getJob(jobId: string): Promise<Job>;
export declare function cancelJob(jobId: string): Promise<Job>;
export declare function listJobTasks(jobId: string): Promise<Task[]>;
export declare function getTask(taskId: string): Promise<Task>;
export declare function waitTask(taskId: string): Promise<Task>;
export declare function cancelTask(taskId: string): Promise<Task>;
export interface ConvertInput {
    inputFormat: string;
    outputFormat: string;
    input: string;
    filename?: string;
    options?: Record<string, unknown>;
}
export declare function convertFile(input: ConvertInput): Promise<Job>;
export declare function formatAccount(a: Account): string;
export declare function formatJob(job: Job, index?: number): string;
export declare function formatTask(task: Task): string;
export declare function formatFormatList(formats: Format[], limit?: number): string;
