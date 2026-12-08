export declare class TraccarError extends Error {
}
/** Server root, with any trailing slash or stray `/api` suffix removed. */
export declare function baseUrl(): string;
export interface ServerInfo {
    id?: number;
    version?: string;
    attributes?: Record<string, unknown>;
}
export interface Device {
    id?: number;
    name: string;
    uniqueId?: string;
    status?: string;
    lastUpdate?: string;
    groupId?: number;
    phone?: string;
    model?: string;
    category?: string;
    disabled?: boolean;
}
export interface Position {
    id?: number;
    deviceId?: number;
    fixTime?: string;
    deviceTime?: string;
    serverTime?: string;
    latitude?: number;
    longitude?: number;
    altitude?: number;
    speed?: number;
    course?: number;
    address?: string;
    accuracy?: number;
    valid?: boolean;
    outdated?: boolean;
    protocol?: string;
}
export interface Group {
    id?: number;
    name: string;
    groupId?: number;
}
export interface Geofence {
    id?: number;
    name: string;
    description?: string;
    area?: string;
    calendarId?: number;
}
export interface Driver {
    id?: number;
    name: string;
    uniqueId?: string;
}
export interface Maintenance {
    id?: number;
    name: string;
    type?: string;
    start?: string;
    period?: number;
}
export interface User {
    id?: number;
    name?: string;
    email?: string;
    administrator?: boolean;
    readOnly?: boolean;
    deviceLimit?: number;
    userLimit?: number;
    expirationTime?: string;
}
export interface CommandType {
    type: string;
}
export interface ReportSummary {
    deviceId?: number;
    deviceName?: string;
    startTime?: string;
    endTime?: string;
    distance?: number;
    averageSpeed?: number;
    maxSpeed?: number;
    spentFuel?: number;
    engineHours?: number;
}
export interface ReportTrip {
    deviceId?: number;
    deviceName?: string;
    startTime?: string;
    endTime?: string;
    startOdometer?: number;
    endOdometer?: number;
    distance?: number;
    averageSpeed?: number;
    maxSpeed?: number;
    duration?: number;
}
export interface ReportStop {
    deviceId?: number;
    deviceName?: string;
    startTime?: string;
    endTime?: string;
    address?: string;
    duration?: number;
    latitude?: number;
    longitude?: number;
}
export interface DeviceEvent {
    id?: number;
    deviceId?: number;
    type?: string;
    eventTime?: string;
    positionId?: number;
    geofenceId?: number;
    maintenanceId?: number;
}
export declare function parseDevice(v: unknown): Device;
export declare function parsePosition(v: unknown): Position;
/** Shared report window: `deviceId` or `groupId`, plus an ISO 8601 range. */
export interface ReportWindow {
    deviceId?: number;
    groupId?: number;
    from?: string;
    to?: string;
}
export declare function getServer(): Promise<ServerInfo>;
export declare function getStatistics(): Promise<Record<string, unknown>>;
export declare function getSession(): Promise<User>;
export declare function listDevices(): Promise<Device[]>;
export declare function createDevice(body: Record<string, unknown>): Promise<Device>;
export declare function updateDevice(id: number, body: Record<string, unknown>): Promise<Device>;
export declare function deleteDevice(id: number): Promise<void>;
export declare function listPositions(query: {
    deviceId?: number;
    from?: string;
    to?: string;
}): Promise<Position[]>;
export declare function listGroups(): Promise<Group[]>;
export declare function createGroup(body: Record<string, unknown>): Promise<Group>;
export declare function updateGroup(id: number, body: Record<string, unknown>): Promise<Group>;
export declare function deleteGroup(id: number): Promise<void>;
export declare function listGeofences(): Promise<Geofence[]>;
export declare function createGeofence(body: Record<string, unknown>): Promise<Geofence>;
export declare function updateGeofence(id: number, body: Record<string, unknown>): Promise<Geofence>;
export declare function deleteGeofence(id: number): Promise<void>;
export declare function listDrivers(): Promise<Driver[]>;
export declare function createDriver(body: Record<string, unknown>): Promise<Driver>;
export declare function updateDriver(id: number, body: Record<string, unknown>): Promise<Driver>;
export declare function deleteDriver(id: number): Promise<void>;
export declare function listMaintenance(): Promise<Maintenance[]>;
export declare function createMaintenance(body: Record<string, unknown>): Promise<Maintenance>;
export declare function updateMaintenance(id: number, body: Record<string, unknown>): Promise<Maintenance>;
export declare function deleteMaintenance(id: number): Promise<void>;
export declare function getReportSummary(w: ReportWindow): Promise<ReportSummary[]>;
export declare function getReportTrips(w: ReportWindow): Promise<ReportTrip[]>;
export declare function getReportStops(w: ReportWindow): Promise<ReportStop[]>;
export declare function getReportEvents(w: ReportWindow): Promise<DeviceEvent[]>;
export declare function getReportRoute(w: ReportWindow): Promise<Position[]>;
export declare function listCommandTypes(deviceId?: number): Promise<CommandType[]>;
export declare function sendCommand(body: Record<string, unknown>): Promise<void>;
export declare function listUsers(): Promise<User[]>;
export declare function createUser(body: Record<string, unknown>): Promise<User>;
export declare function updateUser(id: number, body: Record<string, unknown>): Promise<User>;
export declare function deleteUser(id: number): Promise<void>;
export declare function formatServer(s: ServerInfo): string;
export declare function formatStatistics(stats: Record<string, unknown>): string;
export declare function formatUser(u: User, index?: number): string;
export declare function formatDevice(d: Device, index?: number): string;
export declare function formatPosition(p: Position, index?: number): string;
export declare function formatGroup(g: Group, index?: number): string;
export declare function formatGeofence(g: Geofence, index?: number): string;
export declare function formatDriver(d: Driver, index?: number): string;
export declare function formatMaintenance(m: Maintenance, index?: number): string;
export declare function formatCommandType(c: CommandType, index?: number): string;
export declare function formatSummary(s: ReportSummary, index?: number): string;
export declare function formatTrip(t: ReportTrip, index?: number): string;
export declare function formatStop(s: ReportStop, index?: number): string;
export declare function formatEvent(e: DeviceEvent, index?: number): string;
