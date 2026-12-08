export declare class ApactaError extends Error {
}
export interface Activity {
    id?: number | string;
    name?: string;
    description?: string;
    company_id?: number | string;
    project_id?: number | string;
}
export interface ClockingRecord {
    id?: number | string;
    user_id?: number | string;
    activity_id?: number | string;
    start_time?: string;
    end_time?: string;
    duration?: number;
    comment?: string;
}
export interface Company {
    id?: number | string;
    name?: string;
    city?: string;
    email?: string;
}
export interface City {
    id?: number | string;
    name?: string;
    zip_code?: string;
    country?: string;
}
export declare function listActivities(limit?: number, offset?: number): Promise<Activity[]>;
export declare function createActivity(body: Record<string, unknown>): Promise<Activity>;
export declare function updateActivity(activityId: string, body: Record<string, unknown>): Promise<Activity>;
export declare function deleteActivity(activityId: string): Promise<void>;
export declare function listClockingRecords(limit?: number, offset?: number): Promise<ClockingRecord[]>;
export declare function getClockingRecord(clockingRecordId: string): Promise<ClockingRecord>;
export declare function createClockingRecord(body: Record<string, unknown>): Promise<ClockingRecord>;
export declare function updateClockingRecord(clockingRecordId: string, body: Record<string, unknown>): Promise<ClockingRecord>;
export declare function deleteClockingRecord(clockingRecordId: string): Promise<void>;
export declare function clockOut(): Promise<ClockingRecord>;
export declare function listCompanies(): Promise<Company[]>;
export declare function getCompany(companyId: string): Promise<Company>;
export declare function listCities(): Promise<City[]>;
export declare function getCity(cityId: string): Promise<City>;
export declare function formatDuration(ms?: number): string;
export declare function formatActivity(a: Activity, index?: number): string;
export declare function formatClockingRecord(r: ClockingRecord, index?: number): string;
export declare function formatCompany(c: Company, index?: number): string;
export declare function formatCity(c: City, index?: number): string;
export declare function formatRows(lines: string[], empty: string): string;
