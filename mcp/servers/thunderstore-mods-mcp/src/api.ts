const API = "https://thunderstore.io/api/experimental/package"

export class ThunderstoreError extends Error {}

interface RawVersion {
  version_number?: string
  downloads?: number
}

interface RawPackage {
  namespace?: string
  name?: string
  full_name?: string
  description?: string
  package_url?: string
  total_downloads?: number
  // The experimental API nests the newest version, it has no versions array.
  latest?: RawVersion
}

export interface ModPackage {
  name: string
  owner: string
  version: string
  downloads: string
  url: string
  description: string
}

export async function mod(namespace: string, name: string): Promise<ModPackage> {
  const ns = namespace.trim()
  const pkg = name.trim()
  if (!/^[A-Za-z0-9_]+$/.test(ns) || !/^[A-Za-z0-9_]+$/.test(pkg)) {
    throw new ThunderstoreError(`not a package name: ${namespace}/${name}`)
  }
  let json: RawPackage
  try {
    const response = await fetch(`${API}/${ns}/${pkg}/`, { signal: AbortSignal.timeout(25000) })
    if (response.status === 404) throw new ThunderstoreError(`Thunderstore has no ${ns}/${pkg}`)
    if (!response.ok) throw new ThunderstoreError(`Thunderstore answered ${response.status}`)
    json = (await response.json()) as RawPackage
  } catch (error) {
    if (error instanceof ThunderstoreError) throw error
    throw new ThunderstoreError(`Thunderstore unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const latest = json.latest
  if (!latest?.version_number) throw new ThunderstoreError(`Thunderstore has no versions for ${ns}/${pkg}`)
  return {
    name: json.full_name ?? `${ns}-${pkg}`,
    owner: json.namespace ?? ns,
    version: latest.version_number,
    // total_downloads comes back as -1 in this API; the version has the real count.
    downloads: String(latest.downloads ?? (typeof json.total_downloads === "number" && json.total_downloads > 0 ? json.total_downloads : 0)),
    url: json.package_url ?? `https://thunderstore.io/package/${ns}/${pkg}/`,
    description: (json.description ?? "").replace(/\s+/g, " ").trim(),
  }
}

export function formatMod(find: ModPackage): string {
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
    .join("\n")
}
