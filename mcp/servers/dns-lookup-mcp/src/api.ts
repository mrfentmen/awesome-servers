const BASE = "https://dns.google/resolve"
const UA = "mrfentmen-dns-lookup-mcp/1.0 (https://github.com/mrfentmen)"
export class DnsError extends Error {}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(20000) })
  if (res.status === 429) throw new DnsError("DNS resolver rate limit hit, wait and retry")
  if (!res.ok) throw new DnsError(`DNS resolver error ${res.status}`)
  return (await res.json()) as T
}

function fmtAnswer(d: any, type: string): string {
  const ans = d?.Answer ?? []
  if (d?.Status === 3) return "Domain does not exist (NXDOMAIN)"
  if (!ans.length) return `No ${type} records found`
  return ans
    .map((a: any) => {
      const v = a?.data ?? ""
      const ttl = a?.TTL ?? "?"
      return `  ${v}  (ttl ${ttl})`
    })
    .join("\n")
}

export async function lookup(args: { domain?: string; type?: string }): Promise<string> {
  const domain = (args.domain ?? "").trim().toLowerCase()
  if (!domain) throw new DnsError("Provide a domain name")
  const type = (args.type ?? "A").trim().toUpperCase()
  const d = await get<any>(`${BASE}?name=${encodeURIComponent(domain)}&type=${type}`)
  return `${domain} ${type} records:\n${fmtAnswer(d, type)}`
}

export async function lookupAll(args: { domain?: string }): Promise<string> {
  const domain = (args.domain ?? "").trim().toLowerCase()
  if (!domain) throw new DnsError("Provide a domain name")
  const types = ["A", "AAAA", "MX", "NS", "TXT", "CNAME"]
  const out: string[] = []
  for (const t of types) {
    try {
      const d = await get<any>(`${BASE}?name=${encodeURIComponent(domain)}&type=${t}`)
      out.push(`${t}:\n${fmtAnswer(d, t)}`)
    } catch (e) {
      out.push(`${t}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  return out.join("\n\n")
}

// ---- muxA tools:
// The existing tools answer one record type and the six common types together.
// These add a reverse lookup for an address, the DNSSEC posture of a name, and
// the CNAME chain a name actually resolves through.
const STATUS_TEXT: Record<number, string> = {
  0: "NOERROR",
  1: "FORMERR",
  2: "SERVFAIL",
  3: "NXDOMAIN",
  5: "REFUSED",
}

function statusText(status: unknown): string {
  if (typeof status !== "number") return "not reported"
  return STATUS_TEXT[status] ?? `status ${status}`
}

export async function cnameChain(args: { domain?: string }): Promise<string> {
  const domain = (args.domain ?? "").trim().toLowerCase()
  if (!domain) throw new DnsError("Provide a domain name")
  const d = await get<any>(`${BASE}?name=${encodeURIComponent(domain)}&type=A`)
  const status = statusText(d?.Status)
  const answers = (d?.Answer ?? []) as Array<{ name?: string; type?: number; data?: string; TTL?: number }>
  const cnames = answers.filter((a) => a?.type === 5)
  const addresses = answers.filter((a) => a?.type === 1)
  const lines = [`${domain} A lookup — ${status}`]
  if (cnames.length) {
    lines.push(`  follows ${cnames.length} CNAME hop(s):`)
    for (const c of cnames) lines.push(`    ${c.name ?? "?"} -> ${c.data ?? "?"}  (ttl ${c.TTL ?? "?"})`)
  } else {
    lines.push("  no CNAME: the name is answered directly")
  }
  if (addresses.length) {
    lines.push("  final addresses:")
    for (const a of addresses) lines.push(`    ${a.data ?? "?"}  (ttl ${a.TTL ?? "?"})`)
  } else {
    lines.push("  no A record in the answer")
  }
  return lines.join("\n")
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

export async function reverseLookup(args: { ip?: string }): Promise<string> {
  const ip = (args.ip ?? "").trim()
  const m = IPV4.exec(ip)
  if (!m) throw new DnsError("Provide a dotted IPv4 address like 8.8.8.8.")
  const octets = m.slice(1).map(Number)
  if (octets.some((n) => n > 255)) throw new DnsError(`${ip} has an octet above 255, so it is not an IPv4 address.`)
  const arpa = `${octets.slice().reverse().join(".")}.in-addr.arpa`
  const d = await get<any>(`${BASE}?name=${encodeURIComponent(arpa)}&type=PTR`)
  const names = ((d?.Answer ?? []) as Array<{ type?: number; data?: string }>)
    .filter((a) => a?.type === 12)
    .map((a) => String(a.data ?? "").replace(/\.$/, ""))
    .filter(Boolean)
  if (!names.length) return `${ip} has no PTR record (${statusText(d?.Status)}), so the address has no reverse name.`
  return [`${ip} resolves back to ${names.length} name(s):`, ...names.map((n, i) => `${i + 1}. ${n}`)].join("\n")
}

export async function dnssecCheck(args: { domain?: string; type?: string }): Promise<string> {
  const domain = (args.domain ?? "").trim().toLowerCase()
  if (!domain) throw new DnsError("Provide a domain name")
  const type = (args.type ?? "A").trim().toUpperCase()
  const answer = await get<any>(`${BASE}?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}&do=1`)
  const rows = (answer?.Answer ?? []) as Array<{ type?: number }>
  const signatures = rows.filter((a) => a?.type === 46).length
  const keys = await get<any>(`${BASE}?name=${encodeURIComponent(domain)}&type=DNSKEY&do=1`)
  const keyRows = (keys?.Answer ?? []) as Array<{ type?: number }>
  const dnskey = keyRows.filter((a) => a?.type === 48).length
  const validated = answer?.AD === true
  const verdict = validated
    ? "the resolver validated this answer with DNSSEC"
    : signatures || dnskey
      ? "the zone publishes DNSSEC records, but the resolver did not mark this answer validated"
      : "the zone publishes no DNSSEC records, so nothing here can be validated"
  return [
    `${domain} ${type} — ${statusText(answer?.Status)}`,
    `Authenticated data (AD) flag: ${validated ? "set" : "clear"}`,
    `RRSIG records in the answer: ${signatures}`,
    `DNSKEY records for the zone: ${dnskey}`,
    `Verdict: ${verdict}.`,
  ].join("\n")
}
