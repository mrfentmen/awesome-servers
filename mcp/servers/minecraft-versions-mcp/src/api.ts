const API = "https://launchermeta.mojang.com/mc/game/version_manifest_v2.json"

export class MinecraftVersionsError extends Error {}

interface RawVersion {
  id?: string
  type?: string
  releaseTime?: string
}

interface RawManifest {
  latest?: { release?: string; snapshot?: string }
  versions?: RawVersion[]
}

export interface Versions {
  latest: string
  snapshot: string
  list: string[]
}

export async function versions(limit: number, includeSnapshots: boolean): Promise<Versions> {
  let json: RawManifest
  try {
    const response = await fetch(API, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new MinecraftVersionsError(`Mojang answered ${response.status}`)
    json = (await response.json()) as RawManifest
  } catch (error) {
    if (error instanceof MinecraftVersionsError) throw error
    throw new MinecraftVersionsError(`Mojang unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  const all = json.versions ?? []
  if (all.length === 0) throw new MinecraftVersionsError("Mojang returned no versions")
  const list = all
    .filter((version) => version.id && (includeSnapshots || version.type === "release"))
    .slice(0, limit)
    .map((version) => {
      const date = (version.releaseTime ?? "").slice(0, 10) || "unknown date"
      return `${version.id} — ${version.type ?? "unknown"} — ${date}`
    })
  return {
    latest: json.latest?.release ?? "unknown",
    snapshot: json.latest?.snapshot ?? "unknown",
    list,
  }
}

export function formatVersions(find: Versions): string {
  return [
    "# Minecraft versions",
    "",
    `- Latest release: ${find.latest}`,
    `- Latest snapshot: ${find.snapshot}`,
    "",
    ...find.list.map((line, index) => `${index + 1}. ${line}`),
  ].join("\n")
}
