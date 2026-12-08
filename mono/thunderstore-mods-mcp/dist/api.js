const API = "https://thunderstore.io/api/experimental/package";
export class ThunderstoreError extends Error {
}
export async function mod(namespace, name) {
    const ns = namespace.trim();
    const pkg = name.trim();
    if (!/^[A-Za-z0-9_]+$/.test(ns) || !/^[A-Za-z0-9_]+$/.test(pkg)) {
        throw new ThunderstoreError(`not a package name: ${namespace}/${name}`);
    }
    let json;
    try {
        const response = await fetch(`${API}/${ns}/${pkg}/`, { signal: AbortSignal.timeout(25000) });
        if (response.status === 404)
            throw new ThunderstoreError(`Thunderstore has no ${ns}/${pkg}`);
        if (!response.ok)
            throw new ThunderstoreError(`Thunderstore answered ${response.status}`);
        json = (await response.json());
    }
    catch (error) {
        if (error instanceof ThunderstoreError)
            throw error;
        throw new ThunderstoreError(`Thunderstore unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    const versions = json.versions ?? [];
    const latest = versions[0];
    if (!latest?.version_number)
        throw new ThunderstoreError(`Thunderstore has no versions for ${ns}/${pkg}`);
    return {
        name: json.full_name ?? `${ns}-${pkg}`,
        owner: json.namespace ?? ns,
        version: latest.version_number,
        downloads: String(latest.downloads ?? versions[0]?.downloads ?? 0),
        url: json.package_url ?? `https://thunderstore.io/package/${ns}/${pkg}/`,
        description: (json.description ?? "").replace(/\s+/g, " ").trim(),
    };
}
export function formatMod(find) {
    return [
        `# ${find.name}`,
        "",
        `- Owner: ${find.owner}`,
        `- Latest version: ${find.version}`,
        `- Downloads: ${find.downloads}`,
        `- Page: ${find.url}`,
        find.description ? `- About: ${find.description}` : "",
    ]
        .filter((line) => line !== "")
        .join("\n");
}
