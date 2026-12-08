export declare class UsgsEarthquakeError extends Error {
}
export declare function recentEarthquakes(minMagnitude?: number, limit?: number): Promise<string>;
