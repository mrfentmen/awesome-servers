export declare class DigiKeyError extends Error {
}
export declare function getToken(): Promise<string>;
interface ProductDescription {
    ProductDescription?: string;
    DetailedDescription?: string;
}
interface Manufacturer {
    Name?: string;
}
interface StandardPrice {
    BreakQuantity?: number;
    UnitPrice?: number;
    TotalPrice?: number;
}
interface ProductVariation {
    DigiKeyProductNumber?: string;
    PackageType?: {
        Name?: string;
    };
    QuantityAvailableforPackageType?: number;
    MinimumOrderQuantity?: number;
    StandardPricing?: StandardPrice[];
}
interface Product {
    ManufacturerProductNumber?: string;
    Manufacturer?: Manufacturer;
    Description?: ProductDescription;
    Category?: {
        Name?: string;
    };
    ProductVariations?: ProductVariation[];
    DatasheetUrl?: string;
    ProductUrl?: string;
    Status?: {
        Status?: string;
    };
}
interface PricingProduct extends Product {
    QuantityAvailable?: number;
    ManufacturerPublicQuantity?: number;
    ManufacturerLeadWeeks?: string;
}
export interface KeywordSearchResponse {
    Products?: Product[];
    ProductsCount?: number;
    ExactManufacturerProductsCount?: number;
}
export interface ProductDetailsResponse {
    Product?: Product;
}
export interface PricingResponse {
    ProductPricings?: PricingProduct[];
}
export interface AssociatedProductsResponse {
    Products?: Product[];
    ProductCount?: number;
}
export interface MediaResponse {
    ProductMedia?: {
        Title?: string;
        MediaType?: string;
        Url?: string;
        ThumbnailUrl?: string;
    }[];
}
export interface CategoriesResponse {
    Categories?: {
        CategoryId?: number;
        Name?: string;
        ProductCount?: number;
        ChildCategories?: {
            CategoryId?: number;
            Name?: string;
        }[];
    }[];
}
export declare function searchKeywords(keywords: string, limit?: number, offset?: number): Promise<KeywordSearchResponse>;
export declare function getProductDetails(productNumber: string): Promise<ProductDetailsResponse>;
export declare function getPricing(productNumber: string, quantity?: number): Promise<PricingResponse>;
export declare function getAssociatedProducts(productNumber: string): Promise<AssociatedProductsResponse>;
export declare function getMedia(productNumber: string): Promise<MediaResponse>;
export declare function getCategories(): Promise<CategoriesResponse>;
export declare function formatProduct(p: Product, index?: number): string;
export declare function formatPricing(p: PricingProduct): string;
export declare function formatMedia(m: MediaResponse): string;
export declare function formatCategories(c: CategoriesResponse): string;
export {};
