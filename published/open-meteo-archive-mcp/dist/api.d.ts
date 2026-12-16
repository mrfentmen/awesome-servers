export declare class OpenMeteoArchiveError extends Error {
}
export declare function archiveWeather(latitude?: number, longitude?: number, startDate?: string, endDate?: string): Promise<string>;
