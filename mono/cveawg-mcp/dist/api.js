/**
 * CVE Services — the authoritative CVE record, published by MITRE. Keyless.
 *
 * Verified live: GET /api/cve/<CVE-ID> returns the CVE JSON 5.2 record; an
 * unknown id answers 404 `{"error":"CVE_RECORD_DNE"}`.
 */
const API = "https://cveawg.mitre.org/api/cve/";
export class CveError extends Error {
}
async function get(path, timeoutMs = 25000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(`${API}${path}`, {
            signal: ctrl.signal,
            headers: { "user-agent": "cveawg-mcp", accept: "application/json" },
        });
        if (res.status === 404)
            throw new CveError("CVE Services has no record with that id");
        if (!res.ok)
            throw new CveError(`CVE Services responded ${res.status}`);
        return (await res.json());
    }
    catch (e) {
        if (e instanceof CveError)
            throw e;
        if (e.name === "AbortError")
            throw new CveError("CVE Services request timed out");
        throw new CveError(`CVE Services request failed: ${e.message}`);
    }
    finally {
        clearTimeout(timer);
    }
}
function cleanId(input) {
    const v = input.trim().toUpperCase();
    if (!/^CVE-\d{4}-\d{4,}$/.test(v)) {
        throw new CveError(`"${input}" is not a CVE id — expected something like CVE-2024-3094`);
    }
    return v;
}
const day = (s) => (s ?? "").slice(0, 10) || "unknown";
export async function lookup(id) {
    const clean = cleanId(id);
    const rec = await get(encodeURIComponent(clean));
    const meta = rec.cveMetadata ?? {};
    const cna = rec.containers?.cna ?? {};
    const description = (cna.descriptions ?? []).find((d) => (d.lang ?? "en") === "en") ?? cna.descriptions?.[0];
    const severities = (cna.metrics ?? [])
        .map((m) => {
        const v3 = m.cvssV3_1 ?? m.cvssV4_0;
        if (v3)
            return `${v3.baseScore ?? "?"} ${v3.baseSeverity ?? ""} (${v3.vectorString ?? "no vector"})`.trim();
        if (m.cvssV2_0)
            return `${m.cvssV2_0.baseScore ?? "?"} (${m.cvssV2_0.vectorString ?? "no vector"})`;
        if (m.other?.content?.value)
            return `${m.other.type ?? "rating"}: ${m.other.content.value}`;
        return "";
    })
        .filter((s) => s !== "");
    const affected = (cna.affected ?? [])
        .map((a) => {
        const vendor = a.vendor ?? "";
        const product = a.product ?? "";
        const name = vendor && product
            ? product.toLowerCase().startsWith(vendor.toLowerCase())
                ? product
                : `${vendor} ${product}`
            : product || vendor || a.packageName || "unnamed product";
        const versions = (a.versions ?? [])
            .map((v) => v.version)
            .filter((v) => v !== undefined && v !== "")
            .slice(0, 6);
        return `   - ${name}${versions.length > 0 ? `: ${versions.join(", ")}` : ""}`;
    })
        .filter((s) => s !== "   - unnamed product");
    const weaknesses = (cna.problemTypes ?? [])
        .flatMap((p) => (p.descriptions ?? []).map((d) => d.description ?? ""))
        .filter((s) => s !== "");
    const refs = (cna.references ?? [])
        .filter((r) => r.url)
        .slice(0, 10)
        .map((r) => `   - ${r.url}`);
    return [
        `${clean} — ${cna.title ?? description?.value?.slice(0, 100) ?? "(no title)"}`,
        "",
        `State: ${meta.state ?? "unknown"}`,
        `Assigner: ${meta.assignerShortName ?? "unknown"}`,
        `Reserved: ${day(meta.dateReserved)}`,
        `Published: ${day(meta.datePublished)}`,
        `Updated: ${day(meta.dateUpdated)}`,
        severities.length > 0 ? `Severity: ${severities.join(" · ")}` : "",
        weaknesses.length > 0 ? `Weakness: ${weaknesses.join(", ")}` : "",
        affected.length > 0 ? `Affected:\n${affected.join("\n")}` : "Affected: not listed",
        refs.length > 0 ? `References:\n${refs.join("\n")}` : "",
        "",
        (description?.value ?? "(no description in the record)").replace(/\s+/g, " ").trim(),
    ]
        .filter((line) => line !== "")
        .join("\n");
}
