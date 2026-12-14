const BASE = "https://api.cdnjs.com/libraries";
const UA = "mrfentmen-cdnjs-mcp/1.0 (https://github.com/mrfentmen)";
export class CdnjsError extends Error {
}
async function get(url) {
    const res = await fetch(url, {
        headers: { "User-Agent": UA, Accept: "application/json" },
        signal: AbortSignal.timeout(30000),
    });
    if (!res.ok)
        throw new CdnjsError(`cdnjs returned HTTP ${res.status}`);
    return (await res.json());
}
export async function search(args) {
    const q = (args.query ?? "").trim();
    if (!q)
        throw new CdnjsError("Provide a search query");
    const limit = Math.min(args.limit ?? 10, 20);
    const d = await get(`${BASE}?search=${encodeURIComponent(q)}&fields=name,latest,description&limit=${limit}`);
    const list = (d?.results ?? []);
    if (!list.length)
        return `No libraries found for \"${q}\"`;
    return `cdnjs libraries for \"${q}\" (${d?.total ?? list.length} total):\n` + list.map((l, i) => {
        const latest = l?.latest ? ` v${l.latest}` : "";
        return `${i + 1}. ${l?.name ?? "n/a"}${latest}\n   ${(l?.description ?? "no description").slice(0, 140)}`;
    }).join("\n");
}
export async function library(args) {
    const name = (args.name ?? "").trim();
    if (!name)
        throw new CdnjsError("Provide a library name like react");
    const l = await get(`${BASE}/${encodeURIComponent(name)}`);
    if (!l?.name)
        throw new CdnjsError(`Library not found: ${name}`);
    const lines = [
        `Library: ${l?.name ?? name}`,
        `Latest: ${l?.latest ?? "n/a"}`,
        `Description: ${(l?.description ?? "n/a").slice(0, 300)}`,
        `Versions: ${(l?.versions ?? []).length}`,
    ];
    if (l?.homepage)
        lines.push(`Homepage: ${l.homepage}`);
    if (l?.filename)
        lines.push(`Main file: ${l.filename}`);
    return lines.join("\n");
}
async function fetchLibrary(name) {
    const key = (name ?? "").trim();
    if (!key)
        throw new CdnjsError("Provide a cdnjs library name, e.g. bootstrap.");
    return get(`${BASE}/${encodeURIComponent(key)}`);
}
function bound(value, fallback, max) {
    return Math.max(1, Math.min(Math.round(value ?? fallback), max));
}
export async function libraryVersions(args) {
    const lib = await fetchLibrary(args.name);
    const versions = lib.versions ?? [];
    if (!versions.length)
        return `cdnjs lists no versions for ${lib.name ?? args.name}.`;
    const limit = bound(args.limit, 20, 200);
    const shown = versions.slice(0, limit);
    return [
        `${lib.name} is on version ${lib.version} with ${versions.length} version(s) on cdnjs, newest first, showing ${shown.length}.`,
        `Description: ${lib.description ?? "not reported"}`,
        ...shown.map((v, i) => `${i + 1}. ${v}${v === lib.version ? " [current]" : ""}`),
        versions.length > shown.length ? `...and ${versions.length - shown.length} older version(s).` : "",
    ]
        .filter(Boolean)
        .join("\n");
}
export async function libraryKeywords(args) {
    const lib = await fetchLibrary(args.name);
    const keywords = lib.keywords ?? [];
    return [
        `Metadata for ${lib.name} ${lib.version}`,
        `Keywords: ${keywords.length ? keywords.join(", ") : "none listed"}`,
        `Author: ${lib.author ?? "not reported"}`,
        `Homepage: ${lib.homepage ?? "not reported"}`,
        `Licence: ${lib.license ?? "not reported"}`,
        `Repository: ${lib.repository?.url ?? "not reported"}${lib.repository?.type ? ` (${lib.repository.type})` : ""}`,
        `Version source: ${lib.autoupdate?.source ?? "not reported"}${lib.autoupdate?.target ? `, published to ${lib.autoupdate.target}` : ""}`,
    ].join("\n");
}
export async function versionAssets(args) {
    const lib = await fetchLibrary(args.name);
    const name = lib.name ?? args.name;
    const version = (args.version ?? "").trim() || lib.version || "";
    if (!version)
        throw new CdnjsError(`cdnjs reports no current version for ${name}.`);
    const d = await get(`${BASE}/${encodeURIComponent(name)}/${encodeURIComponent(version)}?fields=files,version`);
    const files = d.files ?? [];
    const limit = bound(args.limit, 20, 200);
    const shown = files.slice(0, limit);
    const at = d.version ?? version;
    return [
        `${name} ${at} hosts ${files.length} file(s) on cdnjs, showing ${shown.length}.`,
        ...shown.map((f, i) => `${i + 1}. https://cdnjs.cloudflare.com/ajax/libs/${name}/${at}/${f}  (${f})`),
        files.length > shown.length ? `...and ${files.length - shown.length} more file(s).` : "",
    ].filter(Boolean).join("\n");
}
export async function libraryIntegrity(args) {
    const lib = await fetchLibrary(args.name);
    const name = lib.name ?? args.name;
    const d = await get(`${BASE}/${encodeURIComponent(name)}?fields=sri,version`);
    if (!d.sri)
        throw new CdnjsError(`cdnjs reports no SRI hash for ${name}.`);
    const at = d.version ?? lib.version ?? "";
    const file = (lib.filename ?? "").replace(/^ajax\/libs\/[^/]+\/[^/]+\//, "") || `${name}.min.js`;
    const url = `https://cdnjs.cloudflare.com/ajax/libs/${name}/${at}/${file}`;
    return [
        `${name} ${at} Subresource Integrity`,
        `File: ${file}`,
        `Integrity: ${d.sri}`,
        `Script tag: <script src="${url}" integrity="${d.sri}" crossorigin="anonymous" referrerpolicy="no-referrer"></script>`,
    ].join("\n");
}
