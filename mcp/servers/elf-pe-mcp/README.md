# elf-pe-mcp

ELF, PE and Mach-O inspector — reads executable headers, segments, sections and printable strings from local ELF, PE and Mach-O files. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/elf-pe-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "elf-pe-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/elf-pe-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `identify_binary` | detect ELF, PE, Mach-O, Java class or unknown and show architecture and type |
| `elf_info` | ELF header and section table |
| `elf_segments` | ELF program headers with flags and addresses |
| `pe_info` | PE header, optional header and section table |
| `macho_info` | Mach-O header, segments, sections and load commands (thin and fat binaries) |
| `binary_strings` | printable ASCII strings with offsets |
| `elf_interpreter` | read the ELF dynamic loader path (PT_INTERP) |
| `elf_symbols` | list ELF .symtab and .dynsym symbols |
| `elf_notes` | read ELF note sections and GNU build ids |
| `pe_imports` | list PE DLL imports and functions |
| `pe_exports` | list PE exports with ordinals and RVAs |
| `pe_checksum` | compute and compare the PE checksum |
| `pe_timestamp` | read the PE COFF timestamp as UTC |
| `pe_overlay` | report PE overlay data after the last section |
| `macho_symbols` | list Mach-O symbols from LC_SYMTAB |
| `macho_dylibs` | list Mach-O dynamic library load commands |
| `section_entropy` | compute Shannon entropy of an ELF or PE section |
| `hex_dump` | hex dump any file range with an ASCII column |
| `utf16_strings` | extract UTF-16LE and UTF-16BE strings |
| `search_bytes` | search a file for a hex byte pattern |

## Limits

Header-level inspection only: it does not disassemble, decompile, relocate or load binaries. Symbol tables, imports and relocations are not decoded. ELF supports 32/64-bit and both byte orders; Mach-O parses thin and fat headers but only lists fat architectures without parsing each slice. Scans files up to 200 MB and the first 64 MB for strings.

## Licence

MIT
