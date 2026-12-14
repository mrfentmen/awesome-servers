const BASE = 'https://unpkg.com';

export interface PackageArgs {
  name: string;
  version?: string;
}

export async function info(args: PackageArgs): Promise<string> {
  const name = (args.name ?? '').trim();
  if (!name) return 'Provide a package name.';
  const version = (args.version ?? '').trim();
  const url = version ? `${BASE}/${encodeURIComponent(name)}@${encodeURIComponent(version)}/package.json` : `${BASE}/${encodeURIComponent(name)}/package.json`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'mrfentmen-unpkg-mcp/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`unpkg returned ${res.status}`);
  const d = (await res.json()) as Record<string, unknown>;
  const s = (k: string) => (d[k] != null ? String(d[k]) : '');
  const deps = (d.dependencies && typeof d.dependencies === 'object' ? Object.keys(d.dependencies as Record<string, unknown>).slice(0, 10).join(', ') : '');
  return [
    `${s('name')}${s('version') ? ` ${s('version')}` : ''}`,
    s('description') ? `Desc: ${s('description').slice(0, 120)}` : '',
    s('license') ? `License: ${s('license')}` : '',
    deps ? `Deps: ${deps}` : '',
    s('repository') ? `Repo: ${s('repository').slice(0, 100)}` : '',
  ].filter(Boolean).join('\n') || `No data for ${name}.`;
}

// ---- muxB tools:

interface UnpkgFile {
  path?: string;
  size?: number;
  type?: string;
  integrity?: string;
}

interface UnpkgMeta {
  package?: string;
  version?: string;
  prefix?: string;
  files?: UnpkgFile[];
}

export interface FilesArgs {
  name: string;
  version?: string;
  path?: string;
  limit?: number;
}

export interface ReadFileArgs {
  name: string;
  path: string;
  version?: string;
  max_bytes?: number;
}

async function unpkgJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'mrfentmen-unpkg-mcp/1.0', Accept: 'application/json' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  })
  if (res.status === 404) throw new Error(`${url} was not found on unpkg.`)
  if (!res.ok) throw new Error(`unpkg returned ${res.status}`)
  return await res.json()
}

function versionSuffix(args: { version?: string }): string {
  const version = (args.version ?? '').trim()
  return version ? `@${encodeURIComponent(version)}` : ''
}

function cleanPath(path: string | undefined): string {
  return (path ?? '').trim().replace(/^\/+|\/+$/g, '')
}

export async function files(args: FilesArgs): Promise<string> {
  const name = (args.name ?? '').trim()
  if (!name) throw new Error('Provide a package name.')
  const dir = cleanPath(args.path)
  const root = `https://unpkg.com/${encodeURIComponent(name)}${versionSuffix(args)}`
  const meta = await unpkgJson(`${root}/${dir ? `${dir}/` : ''}?meta`) as UnpkgMeta
  const entries = meta?.files ?? []
  const limit = Math.max(1, Math.min(args.limit ?? 20, 200))
  const shown = entries.slice(0, limit)
  const total = entries.reduce((n, f) => n + (f.size ?? 0), 0)
  return [
    `${meta?.package ?? name} ${meta?.version ?? 'latest'} — ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} in ${meta?.prefix || '/'}`,
    `Total size here: ${(total / 1024).toFixed(1)} KiB`,
    ...shown.map((f, i) => `${i + 1}. ${f.path ?? '?'} | ${f.size != null ? `${f.size} B` : 'size not reported'} | ${f.type ?? 'type not reported'}`),
    entries.length > shown.length ? `...and ${entries.length - shown.length} more.` : '',
  ].filter(Boolean).join('\n')
}

export async function readFile(args: ReadFileArgs): Promise<string> {
  const name = (args.name ?? '').trim()
  const path = cleanPath(args.path)
  if (!name) throw new Error('Provide a package name.')
  if (!path) throw new Error('Provide a file path inside the package, for example package.json.')
  const max = Math.max(200, Math.min(args.max_bytes ?? 2000, 20000))
  const url = `https://unpkg.com/${encodeURIComponent(name)}${versionSuffix(args)}/${path.split('/').map(encodeURIComponent).join('/')}`
  const res = await fetch(url, {
    headers: { 'User-Agent': 'mrfentmen-unpkg-mcp/1.0', Accept: '*/*' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  })
  if (res.status === 404) throw new Error(`${name}${versionSuffix(args)} has no file ${path} on unpkg.`)
  if (!res.ok) throw new Error(`unpkg returned ${res.status}`)
  const body = await res.text()
  const slice = body.slice(0, max)
  return [
    `${url}`,
    `Content type: ${res.headers.get('content-type') ?? 'not reported'} | ${body.length} byte(s)${body.length > max ? `, first ${max} shown` : ''}`,
    '',
    slice,
  ].join('\n')
}
