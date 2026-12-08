import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
function load(file) {
    return JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"));
}
let keywordCache;
let operatorCache;
let sampleCache;
let metaCache;
export function keywords() {
    keywordCache ??= load("keywords.json");
    return keywordCache;
}
export function operatorRows() {
    operatorCache ??= load("operators.json");
    return operatorCache;
}
export function samples() {
    sampleCache ??= load("samples.json");
    return sampleCache;
}
export function meta() {
    metaCache ??= load("meta.json");
    return metaCache;
}
export function findSample(name) {
    const wanted = name.trim().toLowerCase();
    const withExt = wanted.endsWith(".rb") ? wanted : `${wanted}.rb`;
    return samples().find((s) => s.name.toLowerCase() === withExt || s.name.toLowerCase().startsWith(withExt));
}
export function formatOperatorTable() {
    const rows = operatorRows();
    const width = rows.length.toString().length;
    const lines = rows.map((row) => {
        const level = row.level.toString().padStart(width);
        const name = row.name.padEnd(46);
        return `  ${level}. ${name} ${row.operators.join("  ")}`;
    });
    return [
        "Ruby operator precedence, tightest binding first (level 1 binds hardest):",
        "",
        ...lines,
        "",
        "Notes:",
        "  - `**` and assignment are right associative; the arithmetic and comparison operators are left associative.",
        "  - Unary minus binds looser than `**`, so -2 ** 2 is -4 while (-2) ** 2 is 4.",
        "  - `&&` binds tighter than `||`; both bind tighter than `and` / `or`.",
        "  - Modifier forms (expr if cond, expr rescue expr) bind loosest of all.",
    ].join("\n");
}
