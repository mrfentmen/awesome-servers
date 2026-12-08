#!/usr/bin/env python3
"""Pull every MCP package we publish on npm into mono/ and push it to GitHub.

One run mirrors --batch packages (default 50) that are missing from mono/ or
behind the registry, commits them, and pushes to origin. The next run picks up
where this one stopped, so a cron job finishes the mirror over time instead of
trying to push thousands of packages in one go.

Usage:
    python3 scripts/npm-to-mono.py                 # one batch of 50
    python3 scripts/npm-to-mono.py --max-batches 0 # keep going until done
    python3 scripts/npm-to-mono.py --dry-run       # list what would move
"""

import argparse
import io
import json
import pathlib
import subprocess
import tarfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "mono"
MANIFEST = OUT / "INDEX.json"
REGISTRY = "https://registry.npmjs.org/"
UA = {"User-Agent": "awesome-servers-mono"}


def candidates() -> list[str]:
    """Every slug we may publish: local trees plus the hand-written listing."""
    slugs: set[str] = set()
    for base in ("published", "servers", "mcp/servers"):
        tree = ROOT / base
        if tree.is_dir():
            slugs.update(p.name for p in tree.iterdir() if p.is_dir())
    listing = ROOT / "listings.json"
    if listing.is_file():
        try:
            for row in json.loads(listing.read_text()):
                name = row.get("npm") or ""
                if name:
                    slugs.add(name.rsplit("/", 1)[-1])
        except Exception:
            pass
    return sorted(slugs)


def meta(name: str) -> dict:
    url = REGISTRY + urllib.parse.quote(name, safe="")
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
        return json.load(r)


def resolve(slug: str) -> dict | None:
    """Latest npm record for a slug, scoped name first.

    A bare name must belong to this account: npm's `twilio-mcp` is not ours.
    """
    for name in (f"@mrfentmen/{slug}", slug):
        try:
            m = meta(name)
        except Exception:
            continue
        latest = (m.get("dist-tags") or {}).get("latest")
        if not latest or latest not in (m.get("versions") or {}):
            continue
        if not name.startswith("@mrfentmen/"):
            owners = {x.get("name") if isinstance(x, dict) else str(x) for x in m.get("maintainers") or []}
            if "mrfentmen" not in owners:
                continue
        return {
            "slug": slug,
            "package": name,
            "version": latest,
            "published": (m.get("time") or {}).get(latest, "")[:10],
            "tarball": m["versions"][latest]["dist"]["tarball"],
        }
    return None


def semver_gt(a: str, b: str) -> bool:
    def parts(v: str) -> list[int]:
        out = []
        for chunk in v.split("-")[0].split(".")[:3]:
            try:
                out.append(int(chunk))
            except ValueError:
                out.append(0)
        return (out + [0, 0, 0])[:3]

    return parts(a) > parts(b)


def local_version(slug: str) -> str:
    manifest = OUT / slug / "package.json"
    if not manifest.is_file():
        return ""
    try:
        return json.loads(manifest.read_text()).get("version", "")
    except Exception:
        return ""


def download(rec: dict) -> dict:
    with urllib.request.urlopen(urllib.request.Request(rec["tarball"], headers=UA), timeout=60) as r:
        blob = r.read()

    dest = OUT / rec["slug"]
    dest.mkdir(parents=True, exist_ok=True)
    files = 0
    with tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz") as tf:
        for member in tf.getmembers():
            if not member.isfile() or not member.name.startswith("package/"):
                continue
            rel = pathlib.PurePosixPath(member.name[len("package/"):])
            if rel.is_absolute() or ".." in rel.parts:
                continue
            handle = tf.extractfile(member)
            if handle is None:
                continue
            target = dest.joinpath(*rel.parts)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(handle.read())
            files += 1
    return {**rec, "files": files, "bytes": len(blob)}


def write_manifest(rows: list[dict]) -> None:
    data: dict = {}
    if MANIFEST.is_file():
        try:
            data = json.loads(MANIFEST.read_text())
        except Exception:
            data = {}
    for r in rows:
        data[r["slug"]] = {"package": r["package"], "version": r["version"]}
    OUT.mkdir(exist_ok=True)
    MANIFEST.write_text(json.dumps(dict(sorted(data.items())), indent=1) + "\n")


def git(*args: str) -> str:
    done = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    if done.returncode != 0:
        raise SystemExit(f"git {' '.join(args)} failed:\n{done.stderr.strip()}")
    return done.stdout


def publish_batch(label: str, count: int) -> None:
    git("add", "-A", "mono")
    if not git("status", "--porcelain", "--", "mono").strip():
        return
    git("commit", "-m", label, "--", "mono")
    git("push", "origin", "HEAD:main")
    print(f"pushed: {label} ({count} packages)")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", type=int, default=50, help="packages per commit (default 50)")
    ap.add_argument("--max-batches", type=int, default=1, help="0 = keep going until done")
    ap.add_argument("--dry-run", action="store_true", help="download nothing, push nothing")
    args = ap.parse_args()

    slugs = candidates()
    print(f"candidates: {len(slugs)}", flush=True)

    with ThreadPoolExecutor(max_workers=24) as ex:
        resolved = [r for r in ex.map(resolve, slugs) if r]

    stale = [r for r in resolved if semver_gt(r["version"], local_version(r["slug"]))]
    print(f"on npm: {len(resolved)}, to mirror: {len(stale)}", flush=True)
    if not stale:
        return 0

    done = 0
    batch_no = 0
    while stale and (args.max_batches == 0 or batch_no < args.max_batches):
        chunk = stale[: args.batch]
        stale = stale[args.batch:]
        batch_no += 1
        if args.dry_run:
            print(f"would mirror {len(chunk)}: {', '.join(r['slug'] for r in chunk[:5])}...")
            continue
        with ThreadPoolExecutor(max_workers=8) as ex:
            rows = list(ex.map(download, chunk))
        write_manifest(rows)
        size = sum(r["bytes"] for r in rows) / 1048576
        label = f"Mirror npm batch {batch_no}: {len(rows)} MCP packages ({size:.1f} MB)"
        publish_batch(label, len(rows))
        done += len(rows)
        print(f"batch {batch_no}: {len(rows)} packages, {len(stale)} left", flush=True)

    print(f"mirrored this run: {done}, still pending: {len(stale)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
