import { DatamuseWord } from "./types.js";
type QueryParams = Record<string, string | number | undefined>;
declare class DatamuseClient {
    private cache;
    words(params: QueryParams): Promise<DatamuseWord[]>;
    suggest(params: QueryParams): Promise<DatamuseWord[]>;
    private request;
    private buildUrl;
    private delay;
}
export declare const client: DatamuseClient;
export {};
