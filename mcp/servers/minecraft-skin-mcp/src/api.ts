const LOOKUP = "https://api.mojang.com/users/profiles/minecraft"
const SESSION = "https://sessionserver.mojang.com/session/minecraft/profile"

export class MinecraftSkinError extends Error {}

interface RawProfile {
  id?: string
  name?: string
  properties?: { name?: string; value?: string }[]
}

interface Textures {
  SKIN?: { url?: string }
  CAPE?: { url?: string }
}

export interface Skin {
  uuid: string
  name: string
  skin: string
  cape: string
}

async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (response.status === 404 || response.status === 204) return null as T
    if (!response.ok) throw new MinecraftSkinError(`Mojang answered ${response.status}`)
    const text = await response.text()
    if (!text.trim()) return null as T
    return JSON.parse(text) as T
  } catch (error) {
    if (error instanceof MinecraftSkinError) throw error
    throw new MinecraftSkinError(`Mojang unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function skin(who: string): Promise<Skin> {
  const wanted = who.trim()
  if (!wanted) throw new MinecraftSkinError("a player name or UUID is required")
  let uuid = wanted.replace(/-/g, "")
  let name = wanted
  if (!/^[0-9a-f]{32}$/i.test(uuid)) {
    if (!/^[A-Za-z0-9_]{3,16}$/.test(wanted)) throw new MinecraftSkinError(`not a player name: ${who}`)
    const profile = await get<RawProfile | null>(`${LOOKUP}/${encodeURIComponent(wanted)}`)
    if (!profile?.id) throw new MinecraftSkinError(`Mojang has no player ${wanted}`)
    uuid = profile.id
    name = profile.name ?? wanted
  }
  const session = await get<RawProfile | null>(`${SESSION}/${uuid}`)
  if (!session?.id) throw new MinecraftSkinError(`Mojang has no skin for ${wanted}`)
  const textures = (session.properties ?? []).find((property) => property.name === "textures")
  if (!textures?.value) throw new MinecraftSkinError(`${name} has no skin textures`)
  let decoded: { textures?: Textures } = {}
  try {
    decoded = JSON.parse(Buffer.from(textures.value, "base64").toString("utf8")) as { textures?: Textures }
  } catch {
    throw new MinecraftSkinError("Mojang sent unreadable skin textures")
  }
  // Mojang still hands the skin URL back over http.
  const secure = (url: string | undefined) => (url ? url.replace(/^http:/, "https:") : "")
  return {
    uuid: session.id,
    name: session.name ?? name,
    skin: secure(decoded.textures?.SKIN?.url) || "no skin",
    cape: secure(decoded.textures?.CAPE?.url) || "no cape",
  }
}

export function formatSkin(find: Skin): string {
  return [
    `# Minecraft skin for ${find.name}`,
    "",
    `- UUID: ${find.uuid}`,
    `- Skin: ${find.skin}`,
    `- Cape: ${find.cape}`,
  ].join("\n")
}
