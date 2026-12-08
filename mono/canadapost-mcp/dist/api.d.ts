export declare class CpError extends Error {
}
export interface RateQuote {
    serviceCode: string;
    serviceName: string;
    due: string;
    base?: string;
    gst?: string;
    pst?: string;
    hst?: string;
    guaranteed?: string;
}
export interface TrackingEvent {
    date: string;
    time: string;
    description: string;
    location?: string;
}
export interface TrackingResult {
    pin: string;
    events: TrackingEvent[];
}
export interface PostOffice {
    id?: string;
    name: string;
    line1?: string;
    city?: string;
    province?: string;
    postalCode?: string;
    distance?: string;
}
export interface ShipmentInfo {
    shipmentId?: string;
    trackingPin?: string;
    status?: string;
    serviceCode?: string;
    links: Array<{
        rel: string;
        href: string;
    }>;
}
export interface ManifestInfo {
    poNumber?: string;
    links: Array<{
        rel: string;
        href: string;
    }>;
}
export interface Address {
    name: string;
    company?: string;
    phone?: string;
    line1: string;
    city: string;
    province: string;
    postalCode: string;
}
export interface ShipmentRequest {
    serviceCode: string;
    sender: Address;
    destination: Address;
    weightKg: number;
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
    reference?: string;
}
export interface PickupRequest {
    pickupType: "Station" | "OnDemand" | "OnDemandPremium";
    name: string;
    company?: string;
    phone: string;
    line1: string;
    city: string;
    province: string;
    postalCode: string;
    pickupDate: string;
    readyTime: string;
    closeTime: string;
    instructions?: string;
}
export interface Artifact {
    contentType: string;
    bytes: number;
}
/** Collapse CDATA, entities and whitespace out of an XML fragment. */
export declare function cleanText(input: string): string;
/** First value of a tag, tags may carry attributes and namespaces. */
export declare function pick(xml: string, tag: string): string | undefined;
/** Every value of a repeated tag. */
export declare function pickAll(xml: string, tag: string): string[];
/** Self-closing `<link rel="..." href="..." />` elements. */
export declare function pickLinks(xml: string): Array<{
    rel: string;
    href: string;
}>;
export declare function getRates(input: {
    originPostalCode: string;
    destinationPostalCode: string;
    weightKg: number;
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
}): Promise<RateQuote[]>;
export declare function trackPackage(pin: string): Promise<TrackingResult>;
export declare function findPostOffices(input: {
    postalCode: string;
    maxResults?: number;
}): Promise<PostOffice[]>;
export declare function createShipment(input: ShipmentRequest): Promise<ShipmentInfo>;
export declare function getShipment(shipmentId: string): Promise<ShipmentInfo>;
export declare function getShipmentDetails(shipmentId: string): Promise<ShipmentInfo>;
export declare function getShipmentArtifact(shipmentId: string, artifactType: "label" | "manifest" | "receipt"): Promise<Artifact>;
export declare function getManifest(start: string, end: string): Promise<ManifestInfo>;
export declare function requestPickup(input: PickupRequest): Promise<{
    pickupId?: string;
}>;
export declare function getPickup(pickupId: string): Promise<{
    pickupId?: string;
    status?: string;
}>;
export declare function formatRates(quotes: RateQuote[], origin: string, destination: string): string;
export declare function formatTracking(result: TrackingResult): string;
export declare function formatPostOffices(offices: PostOffice[]): string;
export declare function formatShipment(shipment: ShipmentInfo): string;
