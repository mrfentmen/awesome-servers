export declare class NwsWeatherError extends Error {
}
export declare function forecast(latitude?: number, longitude?: number, periods?: number): Promise<string>;
