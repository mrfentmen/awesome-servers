# npm mono mirror

Every MCP package this account publishes on npm, unpacked exactly as users
receive it. `scripts/npm-to-mono.py` fills this directory 50 packages per
batch and pushes each batch, so the tree grows in reviewable commits instead
of one huge push.

- `INDEX.json` — slug → package name and mirrored version.
- one directory per package — `package.json`, `dist/`, `src/`, `README.md`.

Do not edit by hand. Run `./scripts/npm-to-mono.sh` to pull the next batch.
