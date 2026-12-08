export declare class EdrvError extends Error {
    constructor(message: string);
}
export interface ChargeStation {
    id: string;
    name?: string;
    status?: string;
    serialNumber?: string;
    locationId?: string;
    connectorCount?: number;
    lastSeen?: string;
}
export interface Connector {
    id: string;
    chargeStationId?: string;
    name?: string;
    status?: string;
    connectorType?: string;
    power?: number;
    maxCurrent?: number;
    voltage?: number;
}
export interface Command {
    id: string;
    type?: string;
    status?: string;
    chargeStationId?: string;
    connectorId?: string;
    createdAt?: string;
    result?: string;
}
export interface Transaction {
    id: string;
    chargeStationId?: string;
    connectorId?: string;
    driverId?: string;
    status?: string;
    startedAt?: string;
    stoppedAt?: string;
    energy?: number;
    cost?: number;
    currency?: string;
}
export interface Reservation {
    id: string;
    chargeStationId?: string;
    connectorId?: string;
    driverId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
}
export interface Location {
    id: string;
    name?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    timeZone?: string;
}
export interface Driver {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    status?: string;
}
export interface Vehicle {
    id: string;
    make?: string;
    model?: string;
    vin?: string;
    batteryLevel?: number;
    range?: number;
    odometer?: number;
    chargeStatus?: string;
}
export interface Organization {
    id: string;
    name?: string;
    status?: string;
}
export interface Token {
    id: string;
    name?: string;
    tokenType?: string;
    status?: string;
    expiresAt?: string;
}
export declare function listChargeStations(): Promise<ChargeStation[]>;
export declare function createChargeStation(body: Record<string, unknown>): Promise<ChargeStation>;
export declare function getChargeStation(id: string): Promise<ChargeStation>;
export declare function updateChargeStation(id: string, body: Record<string, unknown>): Promise<ChargeStation>;
export declare function deleteChargeStation(id: string): Promise<void>;
export declare function listChargeStationConnectors(id: string): Promise<Connector[]>;
export declare function listConnectors(): Promise<Connector[]>;
export declare function getConnector(id: string): Promise<Connector>;
export declare function updateConnector(id: string, body: Record<string, unknown>): Promise<Connector>;
export declare function sendRemoteStart(id: string, payload?: Record<string, unknown>): Promise<Command>;
export declare function sendRemoteStop(id: string, payload?: Record<string, unknown>): Promise<Command>;
export declare function resetCharger(id: string, payload?: Record<string, unknown>): Promise<Command>;
export declare function unlockConnector(id: string, payload?: Record<string, unknown>): Promise<Command>;
export declare function reserveConnector(id: string, payload?: Record<string, unknown>): Promise<Command>;
export declare function cancelReservation(id: string, payload?: Record<string, unknown>): Promise<Command>;
export declare function listCommands(): Promise<Command[]>;
export declare function listTransactions(): Promise<Transaction[]>;
export declare function getTransaction(id: string): Promise<Transaction>;
export declare function getTransactionCost(id: string): Promise<unknown>;
export declare function listReservations(): Promise<Reservation[]>;
export declare function listLocations(): Promise<Location[]>;
export declare function getLocation(id: string): Promise<Location>;
export declare function createLocation(body: Record<string, unknown>): Promise<Location>;
export declare function deleteLocation(id: string): Promise<void>;
export declare function listDrivers(): Promise<Driver[]>;
export declare function listVehicles(): Promise<Vehicle[]>;
export declare function getVehicleBattery(id: string): Promise<unknown>;
export declare function startVehicleCharge(id: string): Promise<unknown>;
export declare function getVehicleLocation(id: string): Promise<unknown>;
export declare function listOrganizations(): Promise<Organization[]>;
export declare function listTokens(): Promise<Token[]>;
export declare function getRealtime(): Promise<unknown>;
export declare function formatChargeStation(station: ChargeStation, index?: number): string;
export declare function formatConnector(connector: Connector, index?: number): string;
export declare function formatCommand(command: Command, index?: number): string;
export declare function formatTransaction(tx: Transaction, index?: number): string;
export declare function formatReservation(reservation: Reservation, index?: number): string;
export declare function formatLocation(location: Location, index?: number): string;
export declare function formatDriver(driver: Driver, index?: number): string;
export declare function formatVehicle(vehicle: Vehicle, index?: number): string;
export declare function formatOrganization(org: Organization, index?: number): string;
export declare function formatToken(token: Token, index?: number): string;
/** Render an untyped payload (costs, battery, location, realtime) as key/value lines. */
export declare function formatFlat(title: string, payload: unknown): string;
