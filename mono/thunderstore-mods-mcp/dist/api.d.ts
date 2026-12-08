export declare class ThunderstoreError extends Error {
}
export interface ModPackage {
    name: string;
    owner: string;
    version: string;
    downloads: string;
    url: string;
    description: string;
}
export declare function mod(namespace: string, name: string): Promise<ModPackage>;
export declare function formatMod(find: ModPackage): string;
