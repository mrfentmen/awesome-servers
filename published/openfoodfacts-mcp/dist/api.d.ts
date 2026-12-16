export declare class OpenFoodFactsError extends Error {
}
export declare function getProduct(barcode: string): Promise<string>;
export declare function searchProducts(query: string, limit?: number): Promise<string>;
