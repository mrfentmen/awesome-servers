export declare class ShipEngineError extends Error {
    constructor(message: string);
}
export declare function request<T>(path: string, init?: {
    method?: string;
    body?: unknown;
    query?: Record<string, string | number | undefined>;
}): Promise<T>;
export interface Carrier {
    carrierId?: string;
    friendlyName?: string;
    nickname?: string;
    accountNumber?: string;
    requiresFundedAccount?: boolean;
    balance?: number;
    primary?: boolean;
}
export interface CarrierService {
    serviceCode?: string;
    name?: string;
    domestic?: boolean;
    international?: boolean;
    isMultiPackageSupported?: boolean;
}
export interface PackageType {
    packageCode?: string;
    name?: string;
    description?: string;
}
export interface AddressRecord {
    address?: {
        name?: string;
        companyName?: string;
        addressLine1?: string;
        addressLine2?: string;
        cityLocality?: string;
        stateProvince?: string;
        postalCode?: string;
        countryCode?: string;
    };
    status?: string;
    originalAddress?: Record<string, unknown>;
    messages?: unknown[];
}
export interface Rate {
    rateId?: string;
    rateType?: string;
    carrierId?: string;
    carrierFriendlyName?: string;
    serviceCode?: string;
    serviceType?: string;
    shippingAmount?: {
        currency?: string;
        amount?: number;
    };
    deliveryDays?: number;
    estimatedDeliveryDate?: string;
    carrierDeliveryDays?: string;
}
export interface Shipment {
    shipmentId?: string;
    carrierId?: string;
    serviceCode?: string;
    shipmentStatus?: string;
    createdAt?: string;
    modifiedAt?: string;
    tags?: unknown[];
    shipTo?: Record<string, unknown>;
    packages?: unknown[];
}
export interface Label {
    labelId?: string;
    status?: string;
    shipmentId?: string;
    carrierId?: string;
    serviceCode?: string;
    trackingNumber?: string;
    shipDate?: string;
    voided?: boolean;
    voidedAt?: string;
    labelDownload?: {
        href?: string;
        pdf?: string;
        png?: string;
        zpl?: string;
    };
}
export interface TrackingEvent {
    occurredAt?: string;
    carrierOccurredAt?: string;
    description?: string;
    cityLocality?: string;
    stateProvince?: string;
    postalCode?: string;
    countryCode?: string;
    statusCode?: string;
    carrierStatusCode?: string;
}
export interface TrackingInfo {
    trackingNumber?: string;
    statusCode?: string;
    statusDescription?: string;
    carrierStatusCode?: string;
    carrierStatusDescription?: string;
    estimatedDeliveryDate?: string;
    actualDeliveryDate?: string;
    exceptionDescription?: string;
    events?: TrackingEvent[];
}
export interface Warehouse {
    warehouseId?: string;
    name?: string;
    originAddress?: Record<string, unknown>;
    returnAddress?: Record<string, unknown>;
    isDefault?: boolean;
    createdAt?: string;
}
export interface Batch {
    batchId?: string;
    batchNumber?: string;
    labelLayout?: string;
    status?: string;
    createdAt?: string;
    processedAt?: string;
    errors?: unknown[];
    batchShipmentCount?: number;
}
export declare function listCarriers(): Promise<Carrier[]>;
export declare function getCarrier(carrierId: string): Promise<Carrier>;
export declare function listCarrierServices(carrierId: string): Promise<CarrierService[]>;
export declare function listCarrierPackages(carrierId: string): Promise<PackageType[]>;
export declare function validateAddress(body: unknown): Promise<AddressRecord[]>;
export declare function recognizeAddress(body: unknown): Promise<AddressRecord>;
export declare function getRates(body: unknown): Promise<Rate[]>;
export declare function estimateRates(body: unknown): Promise<Rate[]>;
export declare function getRate(rateId: string): Promise<Rate>;
export declare function listShipments(page?: number, pageSize?: number): Promise<Shipment[]>;
export declare function createShipment(body: unknown): Promise<Shipment>;
export declare function getShipment(shipmentId: string): Promise<Shipment>;
export declare function cancelShipment(shipmentId: string): Promise<Shipment>;
export declare function getShipmentRates(shipmentId: string): Promise<Rate[]>;
export declare function listLabels(page?: number, pageSize?: number): Promise<Label[]>;
export declare function createLabel(body: unknown): Promise<Label>;
export declare function trackLabel(labelId: string): Promise<TrackingInfo>;
export declare function voidLabel(labelId: string): Promise<Label>;
export declare function trackPackage(carrierCode: string, trackingNumber: string): Promise<TrackingInfo>;
export declare function listWarehouses(): Promise<Warehouse[]>;
export declare function listBatches(page?: number, pageSize?: number): Promise<Batch[]>;
export declare function getBatch(batchId: string): Promise<Batch>;
export declare function formatCarrier(c: Carrier): string;
export declare function formatCarrierService(s: CarrierService): string;
export declare function formatPackageType(p: PackageType): string;
export declare function formatAddress(a: AddressRecord): string;
export declare function formatRate(r: Rate): string;
export declare function formatShipment(s: Shipment): string;
export declare function formatLabel(l: Label): string;
export declare function formatTracking(t: TrackingInfo): string;
export declare function formatWarehouse(w: Warehouse): string;
export declare function formatBatch(b: Batch): string;
