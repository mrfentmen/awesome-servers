const DEFAULT_BASE_URL = "https://api.edrv.io";
export class EdrvError extends Error {
    constructor(message) {
        super(message);
        this.name = "EdrvError";
    }
}
function baseUrl() {
    const raw = process.env.EDRV_BASE_URL?.trim() || DEFAULT_BASE_URL;
    return raw.replace(/\/+$/, "");
}
function accessToken() {
    const token = process.env.EDRV_ACCESS_TOKEN?.trim();
    if (!token) {
        throw new EdrvError("EDRV_ACCESS_TOKEN is not set. eDRV issues a bearer token from its OAuth2 client-credentials flow — create an API client in the eDRV dashboard and export the token.");
    }
    return token;
}
/* ---------------------------------------------------------------- narrowing */
function asObj(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value))
        return null;
    return value;
}
function asArr(value) {
    return Array.isArray(value) ? value : [];
}
function str(value) {
    return typeof value === "string" && value.trim() !== "" ? value : undefined;
}
function num(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
function field(value, key) {
    const obj = asObj(value);
    return obj ? obj[key] : undefined;
}
function pickStr(value, ...keys) {
    for (const key of keys) {
        const found = str(field(value, key));
        if (found !== undefined)
            return found;
    }
    return undefined;
}
function pickNum(value, ...keys) {
    for (const key of keys) {
        const found = num(field(value, key));
        if (found !== undefined)
            return found;
    }
    return undefined;
}
/** eDRV may answer with a bare array or wrap it in an envelope. */
function asList(payload) {
    if (Array.isArray(payload))
        return payload;
    for (const key of ["data", "results", "items", "records", "list"]) {
        const inner = field(payload, key);
        if (Array.isArray(inner))
            return inner;
        const innerObj = asObj(inner);
        if (innerObj) {
            for (const value of Object.values(innerObj)) {
                if (Array.isArray(value))
                    return value;
            }
        }
    }
    return [];
}
/** A single resource may be wrapped in `{ data: {...} }`. */
function unwrap(payload) {
    const inner = field(payload, "data");
    return asObj(inner) ? inner : payload;
}
function parseChargeStation(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        name: pickStr(value, "name", "label"),
        status: pickStr(value, "status", "state"),
        serialNumber: pickStr(value, "serialNumber", "serial"),
        locationId: pickStr(value, "locationId", "location"),
        connectorCount: pickNum(value, "connectorCount", "connectorsCount"),
        lastSeen: pickStr(value, "lastSeen", "lastSeenAt", "updatedAt"),
    };
}
function parseConnector(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        chargeStationId: pickStr(value, "chargeStationId", "chargestationId", "stationId"),
        name: pickStr(value, "name", "label"),
        status: pickStr(value, "status", "state"),
        connectorType: pickStr(value, "connectorType", "type", "standard"),
        power: pickNum(value, "power", "powerKw", "maxPower"),
        maxCurrent: pickNum(value, "maxCurrent", "amperage"),
        voltage: pickNum(value, "voltage"),
    };
}
function parseCommand(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        type: pickStr(value, "type", "command", "name"),
        status: pickStr(value, "status", "state"),
        chargeStationId: pickStr(value, "chargeStationId", "chargestationId", "stationId"),
        connectorId: pickStr(value, "connectorId"),
        createdAt: pickStr(value, "createdAt", "created"),
        result: pickStr(value, "result", "message"),
    };
}
function parseTransaction(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        chargeStationId: pickStr(value, "chargeStationId", "chargestationId", "stationId"),
        connectorId: pickStr(value, "connectorId"),
        driverId: pickStr(value, "driverId"),
        status: pickStr(value, "status", "state"),
        startedAt: pickStr(value, "startedAt", "startDate", "start"),
        stoppedAt: pickStr(value, "stoppedAt", "stopDate", "end"),
        energy: pickNum(value, "energy", "energyKwh", "consumedKwh"),
        cost: pickNum(value, "cost", "totalCost", "amount"),
        currency: pickStr(value, "currency"),
    };
}
function parseReservation(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        chargeStationId: pickStr(value, "chargeStationId", "chargestationId", "stationId"),
        connectorId: pickStr(value, "connectorId"),
        driverId: pickStr(value, "driverId"),
        status: pickStr(value, "status", "state"),
        startDate: pickStr(value, "startDate", "start", "startsAt"),
        endDate: pickStr(value, "endDate", "end", "expiresAt"),
    };
}
function parseLocation(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        name: pickStr(value, "name", "label"),
        address: pickStr(value, "address", "street"),
        city: pickStr(value, "city", "town"),
        postalCode: pickStr(value, "postalCode", "zip"),
        country: pickStr(value, "country", "countryCode"),
        latitude: pickNum(value, "latitude", "lat"),
        longitude: pickNum(value, "longitude", "lng", "lon"),
        timeZone: pickStr(value, "timeZone", "timezone"),
    };
}
function parseDriver(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        firstName: pickStr(value, "firstName", "firstname"),
        lastName: pickStr(value, "lastName", "lastname"),
        email: pickStr(value, "email"),
        phone: pickStr(value, "phone", "phoneNumber"),
        status: pickStr(value, "status", "state"),
    };
}
function parseVehicle(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        make: pickStr(value, "make", "brand"),
        model: pickStr(value, "model"),
        vin: pickStr(value, "vin"),
        batteryLevel: pickNum(value, "batteryLevel", "soc"),
        range: pickNum(value, "range", "rangeKm"),
        odometer: pickNum(value, "odometer", "mileage"),
        chargeStatus: pickStr(value, "chargeStatus", "chargingState", "status"),
    };
}
function parseOrganization(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        name: pickStr(value, "name", "label"),
        status: pickStr(value, "status", "state"),
    };
}
function parseToken(value) {
    return {
        id: pickStr(value, "id", "_id") ?? "",
        name: pickStr(value, "name", "label"),
        tokenType: pickStr(value, "tokenType", "type"),
        status: pickStr(value, "status", "state"),
        expiresAt: pickStr(value, "expiresAt", "expires"),
    };
}
/* ------------------------------------------------------------------- client */
function errorDetail(raw, statusText) {
    const trimmed = raw.trim();
    if (trimmed === "")
        return statusText;
    try {
        const body = asObj(JSON.parse(trimmed));
        if (body) {
            const message = str(body.message) ?? str(body.error) ?? str(body.detail);
            if (message)
                return firstLine(message);
        }
    }
    catch {
        // Not JSON — fall through and use the raw text.
    }
    return firstLine(trimmed);
}
function firstLine(value) {
    const line = value.split("\n")[0].trim();
    return line.length > 200 ? `${line.slice(0, 200)}…` : line;
}
async function request(method, path, opts = {}) {
    const url = new URL(`${baseUrl()}${path}`);
    const headers = {
        Authorization: `Bearer ${accessToken()}`,
        Accept: "application/json",
    };
    if (opts.body !== undefined)
        headers["Content-Type"] = "application/json";
    let res;
    try {
        res = await fetch(url, {
            method,
            headers,
            body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
            signal: AbortSignal.timeout(25000),
        });
    }
    catch (e) {
        const detail = e instanceof Error ? e.message : String(e);
        throw new EdrvError(`Cannot reach eDRV at ${baseUrl()}: ${detail}`);
    }
    const raw = await res.text();
    if (!res.ok) {
        throw new EdrvError(`eDRV ${res.status} on ${method} ${path}: ${errorDetail(raw, res.statusText)}`);
    }
    if (raw.trim() === "")
        return null;
    try {
        return JSON.parse(raw);
    }
    catch {
        throw new EdrvError(`eDRV returned a non-JSON body for ${method} ${path}`);
    }
}
function requireId(id) {
    const trimmed = id.trim();
    if (trimmed === "")
        throw new EdrvError("An id is required.");
    return encodeURIComponent(trimmed);
}
function commandBody(id, payload) {
    // The spec does not pin the command body shape: the target id and any
    // protocol-specific fields are forwarded unchanged.
    return { ...(payload ?? {}), id };
}
/* ----------------------------------------------------------------- chargers */
export async function listChargeStations() {
    const payload = await request("GET", "/v1/chargestations");
    return asList(payload).map(parseChargeStation).filter((s) => s.id !== "");
}
export async function createChargeStation(body) {
    return parseChargeStation(unwrap(await request("POST", "/v1/chargestations", { body })));
}
export async function getChargeStation(id) {
    return parseChargeStation(unwrap(await request("GET", `/v1/chargestations/${requireId(id)}`)));
}
export async function updateChargeStation(id, body) {
    return parseChargeStation(unwrap(await request("PATCH", `/v1/chargestations/${requireId(id)}`, { body })));
}
export async function deleteChargeStation(id) {
    await request("DELETE", `/v1/chargestations/${requireId(id)}`);
}
export async function listChargeStationConnectors(id) {
    const payload = await request("GET", `/v1/chargestations/${requireId(id)}/connectors`);
    return asList(payload).map(parseConnector).filter((c) => c.id !== "");
}
/* ---------------------------------------------------------------- connectors */
export async function listConnectors() {
    const payload = await request("GET", "/v1/connectors");
    return asList(payload).map(parseConnector).filter((c) => c.id !== "");
}
export async function getConnector(id) {
    return parseConnector(unwrap(await request("GET", `/v1/connectors/${requireId(id)}`)));
}
export async function updateConnector(id, body) {
    return parseConnector(unwrap(await request("PATCH", `/v1/connectors/${requireId(id)}`, { body })));
}
/* ------------------------------------------------------------------ commands */
export async function sendRemoteStart(id, payload) {
    return parseCommand(unwrap(await request("POST", "/v1/commands/remotestart", { body: commandBody(id, payload) })));
}
export async function sendRemoteStop(id, payload) {
    return parseCommand(unwrap(await request("POST", "/v1/commands/remotestop", { body: commandBody(id, payload) })));
}
export async function resetCharger(id, payload) {
    return parseCommand(unwrap(await request("POST", "/v1/commands/reset", { body: commandBody(id, payload) })));
}
export async function unlockConnector(id, payload) {
    return parseCommand(unwrap(await request("POST", "/v1/commands/unlockconnector", { body: commandBody(id, payload) })));
}
export async function reserveConnector(id, payload) {
    return parseCommand(unwrap(await request("POST", "/v1/commands/reserve", { body: commandBody(id, payload) })));
}
export async function cancelReservation(id, payload) {
    return parseCommand(unwrap(await request("POST", "/v1/commands/cancelreservation", { body: commandBody(id, payload) })));
}
export async function listCommands() {
    const payload = await request("GET", "/v1/commands");
    return asList(payload).map(parseCommand).filter((c) => c.id !== "");
}
/* -------------------------------------------------------------- transactions */
export async function listTransactions() {
    const payload = await request("GET", "/v1/transactions");
    return asList(payload).map(parseTransaction).filter((t) => t.id !== "");
}
export async function getTransaction(id) {
    return parseTransaction(unwrap(await request("GET", `/v1/transactions/${requireId(id)}`)));
}
export async function getTransactionCost(id) {
    return unwrap(await request("GET", `/v1/transactions/${requireId(id)}/cost`));
}
/* -------------------------------------------------------------- reservations */
export async function listReservations() {
    const payload = await request("GET", "/v1/reservations");
    return asList(payload).map(parseReservation).filter((r) => r.id !== "");
}
/* ----------------------------------------------------------------- locations */
export async function listLocations() {
    const payload = await request("GET", "/v1/locations");
    return asList(payload).map(parseLocation).filter((l) => l.id !== "");
}
export async function getLocation(id) {
    // The spec exposes this resource as the singular `/location/{id}`.
    return parseLocation(unwrap(await request("GET", `/v1/location/${requireId(id)}`)));
}
export async function createLocation(body) {
    return parseLocation(unwrap(await request("POST", "/v1/locations", { body })));
}
export async function deleteLocation(id) {
    await request("DELETE", `/v1/location/${requireId(id)}`);
}
/* ------------------------------------------------------------------- drivers */
export async function listDrivers() {
    const payload = await request("GET", "/v1/drivers");
    return asList(payload).map(parseDriver).filter((d) => d.id !== "");
}
/* ------------------------------------------------------------------ vehicles */
export async function listVehicles() {
    const payload = await request("GET", "/v1/vehicles");
    return asList(payload).map(parseVehicle).filter((v) => v.id !== "");
}
export async function getVehicleBattery(id) {
    return unwrap(await request("GET", `/v1/vehicles/${requireId(id)}/battery`));
}
export async function startVehicleCharge(id) {
    return unwrap(await request("POST", `/v1/vehicles/${requireId(id)}/charge`));
}
export async function getVehicleLocation(id) {
    return unwrap(await request("GET", `/v1/vehicles/${requireId(id)}/location`));
}
/* ------------------------------------------------------------ organizations */
export async function listOrganizations() {
    const payload = await request("GET", "/v1/organizations");
    return asList(payload).map(parseOrganization).filter((o) => o.id !== "");
}
export async function listTokens() {
    const payload = await request("GET", "/v1/tokens");
    return asList(payload).map(parseToken).filter((t) => t.id !== "");
}
export async function getRealtime() {
    return unwrap(await request("GET", "/v1/realtime"));
}
/* ---------------------------------------------------------------- formatters */
function head(label, id, index) {
    const name = label ?? id;
    return index === undefined ? name : `${index + 1}. ${name}`;
}
export function formatChargeStation(station, index) {
    const parts = [head(station.name, station.id, index)];
    if (station.status)
        parts.push(`status ${station.status}`);
    if (station.connectorCount !== undefined)
        parts.push(`${station.connectorCount} connector(s)`);
    if (station.serialNumber)
        parts.push(`serial ${station.serialNumber}`);
    if (station.locationId)
        parts.push(`location ${station.locationId}`);
    if (station.lastSeen)
        parts.push(`last seen ${station.lastSeen}`);
    parts.push(`id ${station.id}`);
    return parts.join(" · ");
}
export function formatConnector(connector, index) {
    const parts = [head(connector.name, connector.id, index)];
    if (connector.status)
        parts.push(`status ${connector.status}`);
    if (connector.connectorType)
        parts.push(connector.connectorType);
    if (connector.power !== undefined)
        parts.push(`${connector.power} kW`);
    if (connector.maxCurrent !== undefined)
        parts.push(`${connector.maxCurrent} A`);
    if (connector.voltage !== undefined)
        parts.push(`${connector.voltage} V`);
    if (connector.chargeStationId)
        parts.push(`station ${connector.chargeStationId}`);
    parts.push(`id ${connector.id}`);
    return parts.join(" · ");
}
export function formatCommand(command, index) {
    const parts = [head(command.type, command.id, index)];
    if (command.status)
        parts.push(`status ${command.status}`);
    if (command.chargeStationId)
        parts.push(`station ${command.chargeStationId}`);
    if (command.connectorId)
        parts.push(`connector ${command.connectorId}`);
    if (command.createdAt)
        parts.push(`created ${command.createdAt}`);
    if (command.result)
        parts.push(command.result);
    parts.push(`id ${command.id}`);
    return parts.join(" · ");
}
export function formatTransaction(tx, index) {
    const parts = [head(undefined, tx.id, index)];
    if (tx.status)
        parts.push(`status ${tx.status}`);
    if (tx.energy !== undefined)
        parts.push(`${tx.energy} kWh`);
    if (tx.cost !== undefined)
        parts.push(`${tx.cost} ${tx.currency ?? ""}`.trim());
    if (tx.startedAt)
        parts.push(`started ${tx.startedAt}`);
    if (tx.stoppedAt)
        parts.push(`stopped ${tx.stoppedAt}`);
    if (tx.chargeStationId)
        parts.push(`station ${tx.chargeStationId}`);
    if (tx.connectorId)
        parts.push(`connector ${tx.connectorId}`);
    if (tx.driverId)
        parts.push(`driver ${tx.driverId}`);
    return parts.join(" · ");
}
export function formatReservation(reservation, index) {
    const parts = [head(undefined, reservation.id, index)];
    if (reservation.status)
        parts.push(`status ${reservation.status}`);
    if (reservation.startDate)
        parts.push(`from ${reservation.startDate}`);
    if (reservation.endDate)
        parts.push(`to ${reservation.endDate}`);
    if (reservation.chargeStationId)
        parts.push(`station ${reservation.chargeStationId}`);
    if (reservation.connectorId)
        parts.push(`connector ${reservation.connectorId}`);
    if (reservation.driverId)
        parts.push(`driver ${reservation.driverId}`);
    return parts.join(" · ");
}
export function formatLocation(location, index) {
    const parts = [head(location.name, location.id, index)];
    const address = [location.address, location.city, location.postalCode, location.country]
        .filter((part) => part !== undefined)
        .join(", ");
    if (address !== "")
        parts.push(address);
    if (location.latitude !== undefined && location.longitude !== undefined) {
        parts.push(`${location.latitude}, ${location.longitude}`);
    }
    if (location.timeZone)
        parts.push(location.timeZone);
    parts.push(`id ${location.id}`);
    return parts.join(" · ");
}
export function formatDriver(driver, index) {
    const name = [driver.firstName, driver.lastName]
        .filter((part) => part !== undefined)
        .join(" ");
    const parts = [head(name === "" ? undefined : name, driver.id, index)];
    if (driver.email)
        parts.push(driver.email);
    if (driver.phone)
        parts.push(driver.phone);
    if (driver.status)
        parts.push(`status ${driver.status}`);
    parts.push(`id ${driver.id}`);
    return parts.join(" · ");
}
export function formatVehicle(vehicle, index) {
    const model = [vehicle.make, vehicle.model]
        .filter((part) => part !== undefined)
        .join(" ");
    const parts = [head(model === "" ? undefined : model, vehicle.id, index)];
    if (vehicle.batteryLevel !== undefined)
        parts.push(`battery ${vehicle.batteryLevel}%`);
    if (vehicle.range !== undefined)
        parts.push(`range ${vehicle.range} km`);
    if (vehicle.odometer !== undefined)
        parts.push(`${vehicle.odometer} km`);
    if (vehicle.chargeStatus)
        parts.push(`charging ${vehicle.chargeStatus}`);
    if (vehicle.vin)
        parts.push(`VIN ${vehicle.vin}`);
    parts.push(`id ${vehicle.id}`);
    return parts.join(" · ");
}
export function formatOrganization(org, index) {
    const parts = [head(org.name, org.id, index)];
    if (org.status)
        parts.push(`status ${org.status}`);
    parts.push(`id ${org.id}`);
    return parts.join(" · ");
}
export function formatToken(token, index) {
    const parts = [head(token.name, token.id, index)];
    if (token.tokenType)
        parts.push(token.tokenType);
    if (token.status)
        parts.push(`status ${token.status}`);
    if (token.expiresAt)
        parts.push(`expires ${token.expiresAt}`);
    parts.push(`id ${token.id}`);
    return parts.join(" · ");
}
/** Render an untyped payload (costs, battery, location, realtime) as key/value lines. */
export function formatFlat(title, payload) {
    const obj = asObj(payload);
    if (!obj) {
        const list = asArr(payload);
        if (list.length > 0)
            return [title, ...list.map((item, i) => `${i + 1}. ${String(item)}`)].join("\n");
        return `${title}: ${String(payload)}`;
    }
    const lines = [title];
    for (const [key, value] of Object.entries(obj)) {
        if (value === null || value === undefined)
            continue;
        if (typeof value === "object") {
            lines.push(`  ${key}: ${JSON.stringify(value)}`);
        }
        else {
            lines.push(`  ${key}: ${String(value)}`);
        }
    }
    return lines.length === 1 ? `${title}: (empty)` : lines.join("\n");
}
