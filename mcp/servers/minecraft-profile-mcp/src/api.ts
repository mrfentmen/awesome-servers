const API = "https://api.mojang.com/users/profiles/minecraft"

const H = {
  "User-Agent": "mrfentmen-minecraft-profile-mcp/1.0 (+https://github.com/mrfentmen/awesome-servers)",
  Accept: "application/json",
}

export class MinecraftProfileError extends Error {}

interface RawProfile {
  id?: string
  name?: string
}

export interface Profile {
  name: string
  uuid: string
  skin: string
  avatar: string
}

function dashed(uuid: string): string {
  const raw = uuid.replace(/-/g, "")
  if (!/^[0-9a-f]{32}$/i.test(raw)) return uuid
  return [raw.slice(0, 8), raw.slice(8, 12), raw.slice(12, 16), raw.slice(16, 20), raw.slice(20)].join("-")
}

export async function profile(name: string): Promise<Profile> {
  const wanted = name.trim()
  if (!/^[A-Za-z0-9_]{3,16}$/.test(wanted)) throw new MinecraftProfileError(`not a Minecraft name: ${name}`)
  let json: RawProfile | undefined
  try {
    const response = await fetch(`${API}/${encodeURIComponent(wanted)}`, {
      headers: H,
      signal: AbortSignal.timeout(20000),
    })
    if (response.status === 204 || response.status === 404) {
      throw new MinecraftProfileError(`Mojang has no player ${wanted}`)
    }
    if (!response.ok) throw new MinecraftProfileError(`Mojang answered ${response.status}`)
    json = (await response.json()) as RawProfile
  } catch (error) {
    if (error instanceof MinecraftProfileError) throw error
    throw new MinecraftProfileError(`Mojang unreachable: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!json?.id || !json.name) throw new MinecraftProfileError(`Mojang has no player ${wanted}`)
  const uuid = dashed(json.id)
  return {
    name: json.name,
    uuid,
    skin: `https://mc-heads.net/skin/${uuid}`,
    avatar: `https://mc-heads.net/avatar/${uuid}/64`,
  }
}

export function formatProfile(find: Profile): string {
  return [
    `# ${find.name}`,
    "",
    `- UUID: ${find.uuid}`,
    `- Skin: ${find.skin}`,
    `- Avatar: ${find.avatar}`,
    `- https://namemc.com/profile/${find.uuid}`,
  ].join("\n")
}
