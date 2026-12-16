import { readFileSync } from "node:fs";
function load(file) {
    const raw = readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8");
    return JSON.parse(raw);
}
export const meta = load("meta.json");
export const sections = load("docs.json");
export const symbols = load("symbols.json");
export const samples = load("samples.json");
export const TRUNCATE_AT = 60000;
const sectionById = new Map();
for (const s of sections)
    sectionById.set(s.id, s);
const symbolsByName = new Map();
for (const s of symbols) {
    const key = s.name.toLowerCase();
    const list = symbolsByName.get(key);
    if (list)
        list.push(s);
    else
        symbolsByName.set(key, [s]);
}
export function docGroups() {
    const map = new Map();
    for (const s of sections) {
        const existing = map.get(s.doc);
        if (existing)
            existing.count += 1;
        else
            map.set(s.doc, { doc: s.doc, docTitle: s.docTitle, count: 1 });
    }
    return [...map.values()].sort((a, b) => a.docTitle.localeCompare(b.docTitle));
}
export function sectionsOfDoc(doc) {
    if (!doc)
        return sections;
    const key = doc.toLowerCase();
    return sections.filter((s) => s.doc.toLowerCase() === key || s.doc.toLowerCase().includes(key));
}
export function findSection(id) {
    return sectionById.get(id);
}
export function truncate(text) {
    if (text.length <= TRUNCATE_AT)
        return text;
    return `${text.slice(0, TRUNCATE_AT)}\n\n[truncated at ${TRUNCATE_AT} chars — section is ${text.length} chars]`;
}
export function snippet(text, query, radius = 160) {
    const flat = text.replace(/\s+/g, " ").trim();
    const at = flat.toLowerCase().indexOf(query.toLowerCase());
    if (at < 0)
        return flat.slice(0, radius * 2);
    const start = Math.max(0, at - radius);
    const end = Math.min(flat.length, at + query.length + radius);
    const prefix = start > 0 ? "…" : "";
    const suffix = end < flat.length ? "…" : "";
    return `${prefix}${flat.slice(start, end)}${suffix}`;
}
export function searchSections(query, limit) {
    const q = query.toLowerCase();
    const hits = [];
    for (const s of sections) {
        if (s.title.toLowerCase().includes(q)) {
            hits.push({ section: s, where: "title", excerpt: snippet(s.text, query) });
        }
        else if (s.text.toLowerCase().includes(q)) {
            hits.push({ section: s, where: "text", excerpt: snippet(s.text, query) });
        }
    }
    hits.sort((a, b) => (a.where === b.where ? 0 : a.where === "title" ? -1 : 1));
    return hits.slice(0, limit);
}
export function lookupSymbols(name, limit = 20) {
    const key = name.toLowerCase();
    const exact = symbolsByName.get(key) ?? [];
    if (exact.length > 0)
        return exact.slice(0, limit);
    const prefixed = symbols.filter((s) => s.name.toLowerCase().startsWith(key));
    return prefixed.slice(0, limit);
}
export function searchSymbols(query, module, limit = 10) {
    const q = query.toLowerCase();
    const moduleKey = module?.toLowerCase();
    return symbols
        .filter((s) => (moduleKey ? s.module.toLowerCase() === moduleKey : true))
        .filter((s) => s.name.toLowerCase().includes(q) || s.signature.toLowerCase().includes(q))
        .slice(0, limit);
}
export function moduleSummaries() {
    const map = new Map();
    for (const s of symbols) {
        const existing = map.get(s.module);
        if (existing) {
            existing.count += 1;
            if (!existing.kinds.includes(s.kind))
                existing.kinds.push(s.kind);
        }
        else {
            map.set(s.module, { module: s.module, count: 1, kinds: [s.kind] });
        }
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
}
export function kindSummaries() {
    const map = new Map();
    for (const s of symbols)
        map.set(s.kind, (map.get(s.kind) ?? 0) + 1);
    return [...map.entries()]
        .map(([kind, count]) => ({ kind, count }))
        .sort((a, b) => b.count - a.count);
}
export function symbolsInModule(module) {
    const key = module.toLowerCase();
    return symbols.filter((s) => s.module.toLowerCase() === key);
}
export function symbolsByKind(kind) {
    const key = kind.toLowerCase();
    return symbols.filter((s) => s.kind.toLowerCase() === key);
}
export function findSample(name) {
    const key = name.toLowerCase().replace(/\.vy$/, "");
    return samples.find((s) => s.name.toLowerCase().replace(/\.vy$/, "") === key)
        ?? samples.find((s) => s.name.toLowerCase().includes(key));
}
export function searchSamples(query, limit = 5) {
    const q = query.toLowerCase();
    const out = [];
    for (const s of samples) {
        if (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) {
            out.push({ sample: s, excerpt: snippet(s.code, query) });
        }
        if (out.length >= limit)
            break;
    }
    return out;
}
export function builtinFunctions() {
    return symbols.filter((s) => s.module.toLowerCase().includes("built-in-functions"));
}
/* ------------------------------------------------------------------ formatters */
export function formatOverview() {
    const docs = docGroups();
    return [
        `${meta.language} reference (offline)`,
        `Upstream: ${meta.repo}`,
        `Docs site: ${meta.site}`,
        `Source commit: ${meta.commit}`,
        "",
        `Bundled: ${meta.docs} doc sections across ${docs.length} pages, ${meta.symbols} symbols, ${meta.samples} example contract(s).`,
        "",
        "Pages:",
        ...docs.map((d) => `  ${d.docTitle} (${d.doc}) — ${d.count} sections`),
    ].join("\n");
}
export function formatDocs() {
    return [
        `${meta.docs} sections across ${docGroups().length} pages:`,
        ...docGroups().map((d) => `- ${d.docTitle} — ${d.count} sections — id \`${d.doc}\``),
    ].join("\n");
}
export function formatSectionsList(doc) {
    const list = sectionsOfDoc(doc);
    if (list.length === 0)
        return `No document matched "${doc ?? ""}". Use list_docs to see the page ids.`;
    return [
        `${list.length} section(s)${doc ? ` in ${doc}` : ""}:`,
        ...list.map((s) => `- ${s.title} — \`${s.id}\` (${s.docTitle})`),
    ].join("\n");
}
export function formatSection(section) {
    return [
        `# ${section.title}`,
        `${section.docTitle} · ${section.id}`,
        "",
        truncate(section.text),
    ].join("\n");
}
export function formatSectionHits(hits) {
    if (hits.length === 0)
        return "No section matched. Try a shorter query or search_symbols.";
    return hits
        .map((h) => `- ${h.section.title} (${h.section.docTitle}, \`${h.section.id}\`)\n  ${h.excerpt}`)
        .join("\n\n");
}
export function formatSymbols(items, heading) {
    if (items.length === 0)
        return `${heading}: nothing found. Try search_symbols with a shorter query.`;
    return [`${heading}:`, ...items.map((s) => `- ${s.signature}  [${s.kind} · ${s.module}]`)].join("\n");
}
export function formatModules() {
    return [
        `${symbols.length} symbols across ${moduleSummaries().length} pages:`,
        ...moduleSummaries().map((m) => `- ${m.module} — ${m.count} symbols (${m.kinds.join(", ")})`),
    ].join("\n");
}
export function formatKinds() {
    return kindSummaries().map((k) => `- ${k.kind}: ${k.count}`).join("\n");
}
export function formatSampleList() {
    if (samples.length === 0)
        return "No example contracts are bundled.";
    return [
        `${samples.length} example contract(s):`,
        ...samples.map((s) => `- ${s.name} — ${s.bytes} bytes — \`${s.path}\``),
    ].join("\n");
}
export function formatSample(sample) {
    return [`# ${sample.name}`, `Path: ${sample.path}`, "", "```vyper", sample.code.trimEnd(), "```"].join("\n");
}
export function formatSampleHits(hits) {
    if (hits.length === 0)
        return "No example contract contained that text.";
    return hits.map((h) => `- ${h.sample.name} (${h.sample.path})\n  ${h.excerpt}`).join("\n\n");
}
export function formatSearchAll(query, limit) {
    const docHits = searchSections(query, limit);
    const symbolHits = searchSymbols(query, undefined, limit);
    const sampleHits = searchSamples(query, limit);
    return [
        `Search: "${query}"`,
        "",
        `## Docs (${docHits.length})`,
        formatSectionHits(docHits),
        "",
        `## Symbols (${symbolHits.length})`,
        formatSymbols(symbolHits, "matches"),
        "",
        `## Examples (${sampleHits.length})`,
        formatSampleHits(sampleHits),
    ].join("\n");
}
export function formatBuiltins() {
    const items = builtinFunctions();
    if (items.length === 0)
        return "No builtin functions were extracted from the docs.";
    const byKind = new Map();
    for (const s of items) {
        const list = byKind.get(s.kind);
        if (list)
            list.push(s);
        else
            byKind.set(s.kind, [s]);
    }
    const blocks = [`${items.length} built-in symbols:`];
    for (const [kind, list] of byKind) {
        blocks.push("", `### ${kind} (${list.length})`);
        for (const s of list)
            blocks.push(`- ${s.signature}`);
    }
    return blocks.join("\n");
}
