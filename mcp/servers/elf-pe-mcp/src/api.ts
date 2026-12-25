/**
 * elf-pe-mcp — offline toolkit (ELF, PE and Mach-O binaries). No network, no API key, no environment variables.
 *
 * Everything runs locally in the Node.js process.
 */
export class SourceError extends Error {}


import { readFileSync, statSync } from "node:fs"

const MAX_FILE_BYTES = 200 * 1024 * 1024
const MAX_SCAN_BYTES = 64 * 1024 * 1024

function loadFile(path: string): Buffer {
  if (typeof path !== "string" || !path.trim()) throw new SourceError("path must not be empty")
  let st
  try {
    st = statSync(path)
  } catch {
    throw new SourceError(`file not found: ${path}`)
  }
  if (!st.isFile()) throw new SourceError(`not a file: ${path}`)
  if (st.size > MAX_FILE_BYTES) throw new SourceError(`file is too large (${st.size} bytes, limit ${MAX_FILE_BYTES})`)
  try {
    return readFileSync(path)
  } catch (e) {
    throw new SourceError(`cannot read ${path}: ${e instanceof Error ? e.message : String(e)}`)
  }
}

function hex(v: bigint | number): string {
  return "0x" + (typeof v === "bigint" ? v.toString(16) : v.toString(16))
}

function cstr(buf: Buffer, off: number): string {
  if (off < 0 || off >= buf.length) return ""
  let end = buf.indexOf(0, off)
  if (end < 0) end = buf.length
  return buf.toString("utf8", off, end)
}

const ELF_MACHINES: Record<number, string> = {
  2: "sparc",
  3: "x86",
  4: "m68k",
  8: "mips",
  20: "powerpc",
  21: "powerpc64",
  22: "s390",
  40: "arm",
  42: "superh",
  43: "sparcv9",
  50: "ia64",
  62: "x86-64",
  183: "aarch64",
  243: "riscv",
}
const ELF_TYPES: Record<number, string> = { 0: "NONE", 1: "REL (relocatable)", 2: "EXEC (executable)", 3: "DYN (shared object or PIE)", 4: "CORE (core file)" }
const ELF_OSABI: Record<number, string> = { 0: "UNIX System V", 1: "HP-UX", 2: "NetBSD", 3: "Linux", 4: "GNU Hurd", 6: "Solaris", 9: "FreeBSD", 12: "OpenBSD" }
const SH_TYPES: Record<number, string> = {
  0: "NULL",
  1: "PROGBITS",
  2: "SYMTAB",
  3: "STRTAB",
  4: "RELA",
  5: "HASH",
  6: "DYNAMIC",
  7: "NOTE",
  8: "NOBITS",
  9: "REL",
  11: "DYNSYM",
  14: "INIT_ARRAY",
  15: "FINI_ARRAY",
  16: "PREINIT_ARRAY",
  17: "GROUP",
  18: "SYMTAB_SHNDX",
}
const PH_TYPES: Record<number, string> = {
  0: "NULL",
  1: "LOAD",
  2: "DYNAMIC",
  3: "INTERP",
  4: "NOTE",
  5: "SHLIB",
  6: "PHDR",
  7: "TLS",
  0x6474e550: "GNU_EH_FRAME",
  0x6474e551: "GNU_STACK",
  0x6474e552: "GNU_RELRO",
  0x6474e553: "GNU_PROPERTY",
}

type Elf = {
  buf: Buffer
  le: boolean
  is64: boolean
  osabi: number
  type: number
  machine: number
  entry: bigint
  phoff: bigint
  shoff: bigint
  phentsize: number
  phnum: number
  shentsize: number
  shnum: number
  shstrndx: number
}

function readElf(buf: Buffer): Elf {
  if (buf.length < 52 || buf[0] !== 0x7f || buf[1] !== 0x45 || buf[2] !== 0x4c || buf[3] !== 0x46) throw new SourceError("not an ELF file (missing \\x7fELF magic)")
  const cls = buf[4]
  if (cls !== 1 && cls !== 2) throw new SourceError(`unknown ELF class ${cls}`)
  if (buf[5] !== 1 && buf[5] !== 2) throw new SourceError(`unknown ELF data encoding ${buf[5]}`)
  const is64 = cls === 2
  const le = buf[5] === 1
  if ((is64 && buf.length < 64) || (!is64 && buf.length < 52)) throw new SourceError("ELF header is truncated")
  const u16 = (o: number): number => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o))
  const u32 = (o: number): number => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
  const u64 = (o: number): bigint => (le ? buf.readBigUInt64LE(o) : buf.readBigUInt64BE(o))
  if (is64) {
    return {
      buf, le, is64,
      osabi: buf[7],
      type: u16(16),
      machine: u16(18),
      entry: u64(24),
      phoff: u64(32),
      shoff: u64(40),
      phentsize: u16(54),
      phnum: u16(56),
      shentsize: u16(58),
      shnum: u16(60),
      shstrndx: u16(62),
    }
  }
  return {
    buf, le, is64,
    osabi: buf[7],
    type: u16(16),
    machine: u16(18),
    entry: BigInt(u32(24)),
    phoff: BigInt(u32(28)),
    shoff: BigInt(u32(32)),
    phentsize: u16(42),
    phnum: u16(44),
    shentsize: u16(46),
    shnum: u16(48),
    shstrndx: u16(50),
  }
}

type ElfSection = { index: number; name: string; type: number; flags: bigint; addr: bigint; offset: bigint; size: bigint }

function readElfSections(e: Elf): ElfSection[] {
  const b = e.buf
  const raw: Array<{ nameOff: number; type: number; flags: bigint; addr: bigint; offset: bigint; size: bigint }> = []
  const u16 = (o: number) => (e.le ? b.readUInt16LE(o) : b.readUInt16BE(o))
  const u32 = (o: number) => (e.le ? b.readUInt32LE(o) : b.readUInt32BE(o))
  const u64 = (o: number) => (e.le ? b.readBigUInt64LE(o) : b.readBigUInt64BE(o))
  if (e.shnum === 0 || e.shoff === 0n) {
    if (e.shoff === 0n) return []
    const shoff = Number(e.shoff)
    if (shoff + 64 > b.length) throw new SourceError("ELF section header table is outside the file")
    const realShnum = e.is64 ? u64(shoff + 32) : BigInt(u32(shoff + 20))
    return readWithCount(Number(realShnum))
  }
  return readWithCount(e.shnum)
  function readWithCount(count: number): ElfSection[] {
    if (count > 100000) throw new SourceError("ELF has too many sections")
    const shoff = Number(e.shoff)
    if (shoff + count * e.shentsize > b.length) throw new SourceError("ELF section header table is outside the file")
    for (let i = 0; i < count; i++) {
      const o = shoff + i * e.shentsize
      if (e.is64) {
        raw.push({ nameOff: u32(o), type: u32(o + 4), flags: u64(o + 8), addr: u64(o + 16), offset: u64(o + 24), size: u64(o + 32) })
      } else {
        raw.push({ nameOff: u32(o), type: u32(o + 4), flags: BigInt(u32(o + 8)), addr: BigInt(u32(o + 12)), offset: BigInt(u32(o + 16)), size: BigInt(u32(o + 20)) })
      }
    }
    let strTab: Buffer | undefined
    if (e.shstrndx < raw.length) {
      const s = raw[e.shstrndx]
      const off = Number(s.offset)
      const size = Number(s.size)
      if (off + size <= b.length) strTab = b.subarray(off, off + size)
    }
    return raw.map((s, index) => ({
      index,
      name: strTab ? cstr(strTab, s.nameOff) : "",
      type: s.type,
      flags: s.flags,
      addr: s.addr,
      offset: s.offset,
      size: s.size,
    }))
  }
}

function shFlagsText(flags: bigint): string {
  const f = Number(flags)
  const out: string[] = []
  if (f & 1) out.push("W")
  if (f & 2) out.push("A")
  if (f & 4) out.push("X")
  return out.join(" ") || "-"
}

function pfFlagsText(flags: number): string {
  const out: string[] = []
  if (flags & 4) out.push("R")
  if (flags & 2) out.push("W")
  if (flags & 1) out.push("X")
  return out.join(" ") || "-"
}

function elfHeaderLines(e: Elf): string[] {
  return [
    `Class: ${e.is64 ? "64-bit" : "32-bit"} (${e.le ? "little" : "big"}-endian)`,
    `OS ABI: ${ELF_OSABI[e.osabi] ?? `unknown (${e.osabi})`}`,
    `Type: ${ELF_TYPES[e.type] ?? `unknown (${e.type})`}`,
    `Machine: ${ELF_MACHINES[e.machine] ?? "unknown"} (${hex(e.machine)})`,
    `Entry point: ${hex(e.entry)}`,
    `Program headers: ${e.phnum}`,
    `Sections: ${e.shnum}`,
  ]
}

export function elfInfo(path: string): string {
  const e = readElf(loadFile(path))
  const sections = readElfSections(e)
  const lines = [`ELF — ${path}`, ...elfHeaderLines(e)]
  lines.push(`Section table (${sections.length}):`)
  for (const s of sections) {
    const name = s.name || "(unnamed)"
    lines.push(`  [${s.index}] ${name} — ${SH_TYPES[s.type] ?? `type ${s.type}`}, addr ${hex(s.addr)}, offset ${hex(s.offset)}, size ${s.size.toString()}, flags ${shFlagsText(s.flags)}`)
  }
  return lines.join("\n")
}

type ElfSeg = { index: number; type: number; flags: number; offset: bigint; vaddr: bigint; filesz: bigint; memsz: bigint; align: bigint }

export function elfSegments(path: string): string {
  const e = readElf(loadFile(path))
  const b = e.buf
  const u32 = (o: number) => (e.le ? b.readUInt32LE(o) : b.readUInt32BE(o))
  const u64 = (o: number) => (e.le ? b.readBigUInt64LE(o) : b.readBigUInt64BE(o))
  if (e.phnum === 0) throw new SourceError("this ELF file has no program headers")
  const phoff = Number(e.phoff)
  if (phoff + e.phnum * e.phentsize > b.length) throw new SourceError("ELF program header table is outside the file")
  const segs: ElfSeg[] = []
  for (let i = 0; i < e.phnum; i++) {
    const o = phoff + i * e.phentsize
    if (e.is64) {
      segs.push({ index: i, type: u32(o), flags: u32(o + 4), offset: u64(o + 8), vaddr: u64(o + 16), filesz: u64(o + 32), memsz: u64(o + 40), align: u64(o + 48) })
    } else {
      segs.push({ index: i, type: u32(o), offset: BigInt(u32(o + 4)), vaddr: BigInt(u32(o + 8)), filesz: BigInt(u32(o + 16)), memsz: BigInt(u32(o + 20)), flags: u32(o + 24), align: BigInt(u32(o + 28)) })
    }
  }
  const lines = [`ELF — program headers (${segs.length})`]
  for (const s of segs) {
    lines.push(`  [${s.index}] ${PH_TYPES[s.type] ?? `type ${s.type}`} (${s.type}), flags ${pfFlagsText(s.flags)}, offset ${hex(s.offset)}, vaddr ${hex(s.vaddr)}, filesz ${hex(s.filesz)}, memsz ${hex(s.memsz)}, align ${hex(s.align)}`)
  }
  return lines.join("\n")
}

type Pe = {
  machine: number
  sections: number
  characteristics: number
  is64: boolean
  subsystem: number
  entryRva: number
  imageBase: bigint
  sizeOfImage: number
  secList: Array<{ name: string; vsize: number; vaddr: number; rawSize: number; rawPtr: number; characteristics: number }>
}

const PE_MACHINES: Record<number, string> = { 0x14c: "x86", 0x8664: "x86-64", 0x1c0: "arm", 0x1c4: "armnt", 0x200: "ia64", 0xaa64: "arm64", 0xebc: "ebc" }
const PE_SUBSYSTEMS: Record<number, string> = {
  1: "native",
  2: "windows-gui",
  3: "windows-console",
  7: "posix-console",
  9: "windows-ce-gui",
  10: "efi-application",
  11: "efi-boot-service-driver",
  12: "efi-runtime-driver",
  13: "efi-rom",
  14: "xbox",
  16: "windows-boot-application",
}

function readPe(buf: Buffer): Pe {
  if (buf.length < 64 || buf[0] !== 0x4d || buf[1] !== 0x5a) throw new SourceError("not a PE file (missing MZ header)")
  const peOff = buf.readUInt32LE(0x3c)
  if (peOff + 24 > buf.length || buf.readUInt32BE(peOff) !== 0x50450000) throw new SourceError("not a PE file (missing PE signature)")
  const machine = buf.readUInt16LE(peOff + 4)
  const sections = buf.readUInt16LE(peOff + 6)
  const optSize = buf.readUInt16LE(peOff + 20)
  const characteristics = buf.readUInt16LE(peOff + 22)
  const opt = peOff + 24
  if (opt + optSize > buf.length || optSize < 2) throw new SourceError("PE optional header is truncated")
  const magic = buf.readUInt16LE(opt)
  if (magic !== 0x10b && magic !== 0x20b) throw new SourceError(`unknown PE optional header magic 0x${magic.toString(16).toUpperCase()}`)
  const is64 = magic === 0x20b
  const minOpt = is64 ? 112 : 96
  if (optSize < minOpt) throw new SourceError("PE optional header is too short")
  const entryRva = buf.readUInt32LE(opt + 16)
  const imageBase = is64 ? buf.readBigUInt64LE(opt + 24) : BigInt(buf.readUInt32LE(opt + 28))
  const sizeOfImage = buf.readUInt32LE(opt + 56)
  const subsystem = buf.readUInt16LE(opt + 68)
  const secTable = opt + optSize
  if (secTable + sections * 40 > buf.length) throw new SourceError("PE section table is outside the file")
  const secList: Pe["secList"] = []
  for (let i = 0; i < sections; i++) {
    const o = secTable + i * 40
    const name = buf.toString("latin1", o, o + 8).replace(/\0+$/, "")
    secList.push({
      name,
      vsize: buf.readUInt32LE(o + 8),
      vaddr: buf.readUInt32LE(o + 12),
      rawSize: buf.readUInt32LE(o + 16),
      rawPtr: buf.readUInt32LE(o + 20),
      characteristics: buf.readUInt32LE(o + 36),
    })
  }
  return { machine, sections, characteristics, is64, subsystem, entryRva, imageBase, sizeOfImage, secList }
}

function peCharsText(c: number): string {
  const out: string[] = []
  if (c & 0x0002) out.push("EXECUTABLE_IMAGE")
  if (c & 0x0020) out.push("LARGE_ADDRESS_AWARE")
  if (c & 0x0100) out.push("32BIT_MACHINE")
  if (c & 0x2000) out.push("DLL")
  if (c & 0x0001) out.push("RELOCS_STRIPPED")
  if (c & 0x0200) out.push("DEBUG_STRIPPED")
  if (c & 0x0004) out.push("LINE_NUMS_STRIPPED")
  return out.join(" | ") || "-"
}

function peSecText(c: number): string {
  const out: string[] = []
  if (c & 0x00000020) out.push("CODE")
  if (c & 0x00000040) out.push("INIT_DATA")
  if (c & 0x00000080) out.push("UNINIT_DATA")
  if (c & 0x20000000) out.push("EXECUTE")
  if (c & 0x40000000) out.push("READ")
  if (c & 0x80000000) out.push("WRITE")
  return out.join(" ") || "-"
}

export function peInfo(path: string): string {
  const pe = readPe(loadFile(path))
  const lines = [
    `PE — ${path}`,
    `Machine: ${PE_MACHINES[pe.machine] ?? "unknown"} (${hex(pe.machine)})`,
    `Characteristics: ${peCharsText(pe.characteristics)}`,
    `Optional header: ${pe.is64 ? "PE32+ (64-bit)" : "PE32 (32-bit)"}`,
    `Subsystem: ${PE_SUBSYSTEMS[pe.subsystem] ?? "unknown"} (${pe.subsystem})`,
    `Entry point RVA: ${hex(pe.entryRva)}`,
    `Image base: ${hex(pe.imageBase)}`,
    `Size of image: ${hex(pe.sizeOfImage)}`,
    `Sections (${pe.secList.length}):`,
  ]
  for (const s of pe.secList) {
    lines.push(`  ${s.name || "(unnamed)"} — vsize ${hex(s.vsize)}, vaddr ${hex(s.vaddr)}, raw size ${hex(s.rawSize)}, raw ptr ${hex(s.rawPtr)}, flags ${peSecText(s.characteristics)}`)
  }
  return lines.join("\n")
}

const MACHO_CPUS: Record<number, string> = {
  7: "x86",
  0x01000007: "x86_64",
  12: "arm",
  0x0100000c: "arm64",
  18: "powerpc",
  0x01000012: "powerpc64",
}
const MACHO_TYPES: Record<number, string> = { 1: "OBJECT", 2: "EXECUTE", 3: "FVMLIB", 4: "CORE", 5: "PRELOAD", 6: "DYLIB", 7: "DYLINKER", 8: "BUNDLE", 9: "DYLIB_STUB", 10: "DSYM", 11: "KEXT_BUNDLE" }
const MACHO_CMDS: Record<number, string> = {
  0x1: "LC_SEGMENT",
  0x2: "LC_SYMTAB",
  0x4: "LC_THREAD",
  0x5: "LC_UNIXTHREAD",
  0xb: "LC_DYSYMTAB",
  0xc: "LC_LOAD_DYLIB",
  0xd: "LC_ID_DYLIB",
  0xe: "LC_LOAD_DYLINKER",
  0xf: "LC_ID_DYLINKER",
  0x19: "LC_SEGMENT_64",
  0x1b: "LC_UUID",
  0x1d: "LC_CODE_SIGNATURE",
  0x22: "LC_DYLD_INFO",
  0x24: "LC_VERSION_MIN_MACOSX",
  0x26: "LC_FUNCTION_STARTS",
  0x29: "LC_DATA_IN_CODE",
  0x32: "LC_BUILD_VERSION",
  0x80000022: "LC_DYLD_INFO_ONLY",
  0x80000028: "LC_MAIN",
  0x80000034: "LC_DYLD_EXPORTS_TRIE",
}

type Macho = {
  buf: Buffer
  le: boolean
  is64: boolean
  cpu: number
  subtype: number
  filetype: number
  ncmds: number
  flags: number
  headerSize: number
}

function readMachoHeader(buf: Buffer): Macho {
  if (buf.length < 28) throw new SourceError("not a Mach-O binary (file is too small)")
  const raw = buf.readUInt32BE(0)
  let le: boolean
  let is64: boolean
  if (raw === 0xcefaedfe) {
    le = true
    is64 = false
  } else if (raw === 0xfeedface) {
    le = false
    is64 = false
  } else if (raw === 0xcffaedfe) {
    le = true
    is64 = true
  } else if (raw === 0xfeedfacf) {
    le = false
    is64 = true
  } else {
    throw new SourceError("not a Mach-O binary")
  }
  const minLen = is64 ? 32 : 28
  if (buf.length < minLen) throw new SourceError("Mach-O header is truncated")
  const u32 = (o: number): number => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
  return { buf, le, is64, cpu: u32(4), subtype: u32(8), filetype: u32(12), ncmds: u32(16), flags: u32(24), headerSize: minLen }
}

function machoFatArchs(buf: Buffer): Array<{ cpu: number; subtype: number; offset: bigint; size: bigint }> | undefined {
  if (buf.length < 8) return undefined
  const raw = buf.readUInt32BE(0)
  if (raw === 0xcafebabe || raw === 0xcafebabf) {
    const is64Fat = raw === 0xcafebabf
    const n = buf.readUInt32BE(4)
    if (n === 0 || n > 32) return undefined
    const out: Array<{ cpu: number; subtype: number; offset: bigint; size: bigint }> = []
    let pos = 8
    const entry = is64Fat ? 32 : 20
    if (pos + n * entry > buf.length) return undefined
    for (let i = 0; i < n; i++) {
      const cpu = buf.readUInt32BE(pos)
      const subtype = buf.readUInt32BE(pos + 4)
      const offset = is64Fat ? buf.readBigUInt64BE(pos + 8) : BigInt(buf.readUInt32BE(pos + 8))
      const size = is64Fat ? buf.readBigUInt64BE(pos + 16) : BigInt(buf.readUInt32BE(pos + 12))
      out.push({ cpu, subtype, offset, size })
      pos += entry
    }
    return out
  }
  return undefined
}

function protText(n: number): string {
  return `${n & 1 ? "r" : "-"}${n & 2 ? "w" : "-"}${n & 4 ? "x" : "-"}`
}

export function machoInfo(path: string): string {
  const buf = loadFile(path)
  const fat = machoFatArchs(buf)
  if (fat) {
    const lines = [`Mach-O — ${path}`, `Format: universal (fat) binary`, `Architectures (${fat.length}):`]
    for (const a of fat) lines.push(`  ${MACHO_CPUS[a.cpu] ?? "unknown"} (${hex(a.cpu)}), subtype ${a.subtype}, offset ${hex(a.offset)}, size ${hex(a.size)}`)
    return lines.join("\n")
  }
  const m = readMachoHeader(buf)
  const u32 = (o: number): number => (m.le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
  const u64 = (o: number): bigint => (m.le ? buf.readBigUInt64LE(o) : buf.readBigUInt64BE(o))
  const lines = [
    `Mach-O — ${path}`,
    `Class: ${m.is64 ? "64-bit" : "32-bit"} (${m.le ? "little" : "big"}-endian)`,
    `CPU: ${MACHO_CPUS[m.cpu] ?? "unknown"} (${hex(m.cpu)}), subtype ${m.subtype}`,
    `File type: ${MACHO_TYPES[m.filetype] ?? "unknown"} (${m.filetype})`,
    `Flags: ${hex(m.flags)}${m.flags & 0x200000 ? " (PIE)" : ""}`,
    `Load commands: ${m.ncmds}`,
  ]
  let pos = m.headerSize
  const segmentLines: string[] = []
  const commandLines: string[] = []
  let segmentCount = 0
  for (let i = 0; i < m.ncmds; i++) {
    if (pos + 8 > buf.length) throw new SourceError("Mach-O load command is truncated")
    const cmd = u32(pos)
    const cmdsize = u32(pos + 4)
    if (cmdsize < 8 || pos + cmdsize > buf.length) throw new SourceError(`Mach-O load command ${i} has an invalid size`)
    if (cmd === 0x19 || cmd === 0x1) {
      const is64Seg = cmd === 0x19
      const segname = cstr(buf.subarray(pos + 8, pos + 24), 0)
      if (is64Seg) {
        const vmaddr = u64(pos + 24)
        const vmsize = u64(pos + 32)
        const fileoff = u64(pos + 40)
        const filesize = u64(pos + 48)
        const initprot = u32(pos + 60)
        const nsects = u32(pos + 64)
        segmentLines.push(`  ${segname || "(unnamed)"} — vmaddr ${hex(vmaddr)}, vmsize ${hex(vmsize)}, fileoff ${hex(fileoff)}, filesize ${hex(filesize)}, prot ${protText(initprot)}`)
        segmentCount++
        let so = pos + 72
        for (let k = 0; k < nsects && so + 80 <= pos + cmdsize; k++, so += 80) {
          const sectname = cstr(buf.subarray(so, so + 16), 0)
          segmentLines.push(`    ${sectname || "(unnamed)"} — addr ${hex(u64(so + 32))}, size ${u64(so + 40).toString()}, offset ${hex(u32(so + 48))}`)
        }
      } else {
        const vmaddr = BigInt(u32(pos + 24))
        const vmsize = BigInt(u32(pos + 28))
        const fileoff = BigInt(u32(pos + 32))
        const filesize = BigInt(u32(pos + 36))
        const initprot = u32(pos + 44)
        const nsects = u32(pos + 48)
        segmentLines.push(`  ${segname || "(unnamed)"} — vmaddr ${hex(vmaddr)}, vmsize ${hex(vmsize)}, fileoff ${hex(fileoff)}, filesize ${hex(filesize)}, prot ${protText(initprot)}`)
        segmentCount++
        let so = pos + 56
        for (let k = 0; k < nsects && so + 68 <= pos + cmdsize; k++, so += 68) {
          const sectname = cstr(buf.subarray(so, so + 16), 0)
          segmentLines.push(`    ${sectname || "(unnamed)"} — addr ${hex(u32(so + 32))}, size ${u32(so + 36)}, offset ${hex(u32(so + 40))}`)
        }
      }
    } else if (cmd === 0x80000028) {
      commandLines.push(`  ${MACHO_CMDS[cmd]} — entry offset ${hex(u64(pos + 8))}`)
    } else if (cmd === 0x1b) {
      const raw = buf.subarray(pos + 8, Math.min(buf.length, pos + 24))
      const uuid = Array.from(raw, (x) => x.toString(16).padStart(2, "0")).join("")
      commandLines.push(`  LC_UUID — ${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20)}`)
    } else if (cmd === 0xc || cmd === 0xd) {
      const nameOff = u32(pos + 8)
      const name = nameOff > 0 && nameOff < cmdsize ? cstr(buf, pos + nameOff) : ""
      commandLines.push(`  ${MACHO_CMDS[cmd]} — ${name || "(no name)"} (${cmdsize} bytes)`)
    } else {
      commandLines.push(`  ${MACHO_CMDS[cmd] ?? "LC_UNKNOWN"} (${hex(cmd)}), ${cmdsize} bytes`)
    }
    pos += cmdsize
  }
  lines.push(`Segments (${segmentCount}):`)
  lines.push(...segmentLines)
  lines.push("Load commands:")
  lines.push(...commandLines)
  return lines.join("\n")
}

export function binaryStrings(path: string, minLength = 4, limit = 50): string {
  if (!Number.isInteger(minLength) || minLength < 3 || minLength > 200) throw new SourceError("min_length must be an integer from 3 to 200")
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new SourceError("limit must be an integer from 1 to 500")
  const buf = loadFile(path)
  const end = Math.min(buf.length, MAX_SCAN_BYTES)
  const lines = [`Binary strings — ${path}`, `File size: ${buf.length} bytes${buf.length > end ? ` (scanned first ${end} bytes)` : ""}`, `Min length: ${minLength}`]
  let shown = 0
  let runStart = -1
  let run: number[] = []
  const flush = (): void => {
    if (run.length >= minLength && shown < limit) {
      let text = Buffer.from(run).toString("latin1")
      if (text.length > 300) text = `${text.slice(0, 297)}...`
      lines.push(`${hex(runStart)}: ${text}`)
      shown++
    }
    run = []
    runStart = -1
  }
  for (let i = 0; i < end; i++) {
    const c = buf[i]
    if (c >= 32 && c <= 126) {
      if (runStart < 0) runStart = i
      run.push(c)
    } else {
      flush()
    }
  }
  flush()
  lines.splice(3, 0, `Strings shown: ${shown}${shown === limit ? ` (limit ${limit}, more may exist)` : ""}`)
  return lines.join("\n")
}

export function identifyBinary(path: string): string {
  const buf = loadFile(path)
  const lines = [`Binary — ${path}`, `Size: ${buf.length} bytes`]
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
    const e = readElf(buf)
    lines.push(
      "Format: ELF",
      `Class: ${e.is64 ? "64-bit" : "32-bit"}`,
      `Endian: ${e.le ? "little" : "big"}`,
      `Architecture: ${ELF_MACHINES[e.machine] ?? "unknown"} (${hex(e.machine)})`,
      `Type: ${ELF_TYPES[e.type] ?? `unknown (${e.type})`}`,
      `Entry point: ${hex(e.entry)}`,
    )
    return lines.join("\n")
  }
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) {
    const pe = readPe(buf)
    lines.push(
      "Format: PE",
      `Class: ${pe.is64 ? "64-bit" : "32-bit"}`,
      `Architecture: ${PE_MACHINES[pe.machine] ?? "unknown"} (${hex(pe.machine)})`,
      `Type: ${peCharsText(pe.characteristics)}`,
      `Subsystem: ${PE_SUBSYSTEMS[pe.subsystem] ?? "unknown"} (${pe.subsystem})`,
      `Entry point RVA: ${hex(pe.entryRva)}`,
    )
    return lines.join("\n")
  }
  const fat = machoFatArchs(buf)
  if (fat) {
    lines.push("Format: Mach-O universal", `Architectures: ${fat.map((a) => MACHO_CPUS[a.cpu] ?? "unknown").join(", ")}`)
    return lines.join("\n")
  }
  const raw = buf.length >= 4 ? buf.readUInt32BE(0) : 0
  if (raw === 0xcefaedfe || raw === 0xfeedface || raw === 0xcffaedfe || raw === 0xfeedfacf) {
    const m = readMachoHeader(buf)
    lines.push(
      `Format: Mach-O ${m.is64 ? "64-bit" : "32-bit"}`,
      `Endian: ${m.le ? "little" : "big"}`,
      `Architecture: ${MACHO_CPUS[m.cpu] ?? "unknown"} (${hex(m.cpu)})`,
      `Type: ${MACHO_TYPES[m.filetype] ?? "unknown"} (${m.filetype})`,
    )
    return lines.join("\n")
  }
  if (buf.length >= 8 && buf.readUInt32BE(0) === 0xcafebabe) {
    lines.push("Format: Java class", `Class version: ${buf.readUInt16BE(6)}.${buf.readUInt16BE(4)}`, "Platform: JVM bytecode")
    return lines.join("\n")
  }
  const head = Array.from(buf.subarray(0, 16), (x) => x.toString(16).padStart(2, "0")).join(" ")
  lines.push("Format: unknown", `First bytes: ${head}`)
  return lines.join("\n")
}
type RawElfSec = { index: number; name: string; type: number; flags: bigint; addr: bigint; offset: bigint; size: bigint; link: number; info: number; entsize: bigint }

function rawElfSections(e: Elf): RawElfSec[] {
  const b = e.buf
  const u16 = (o: number): number => (e.le ? b.readUInt16LE(o) : b.readUInt16BE(o))
  const u32 = (o: number): number => (e.le ? b.readUInt32LE(o) : b.readUInt32BE(o))
  const u64 = (o: number): bigint => (e.le ? b.readBigUInt64LE(o) : b.readBigUInt64BE(o))
  if (e.shoff === 0n) return []
  const shoff = Number(e.shoff)
  const count = e.shnum === 0 ? Number(e.is64 ? u64(shoff + 32) : BigInt(u32(shoff + 20))) : e.shnum
  if (count > 100000) throw new SourceError("ELF has too many sections")
  if (shoff + count * e.shentsize > b.length) throw new SourceError("ELF section header table is outside the file")
  const raw: Array<{ nameOff: number; type: number; flags: bigint; addr: bigint; offset: bigint; size: bigint; link: number; info: number; entsize: bigint }> = []
  for (let i = 0; i < count; i++) {
    const o = shoff + i * e.shentsize
    if (e.is64) {
      raw.push({ nameOff: u32(o), type: u32(o + 4), flags: u64(o + 8), addr: u64(o + 16), offset: u64(o + 24), size: u64(o + 32), link: u32(o + 40), info: u32(o + 44), entsize: u64(o + 56) })
    } else {
      raw.push({ nameOff: u32(o), type: u32(o + 4), flags: BigInt(u32(o + 8)), addr: BigInt(u32(o + 12)), offset: BigInt(u32(o + 16)), size: BigInt(u32(o + 20)), link: u32(o + 24), info: u32(o + 28), entsize: BigInt(u32(o + 36)) })
    }
  }
  let strTab: Buffer | undefined
  if (e.shstrndx < raw.length) {
    const s = raw[e.shstrndx]
    const off = Number(s.offset)
    const size = Number(s.size)
    if (off + size <= b.length) strTab = b.subarray(off, off + size)
  }
  return raw.map((s, index) => ({
    index,
    name: strTab ? cstr(strTab, s.nameOff) : "",
    type: s.type,
    flags: s.flags,
    addr: s.addr,
    offset: s.offset,
    size: s.size,
    link: s.link,
    info: s.info,
    entsize: s.entsize,
  }))
}

export function elfInterpreter(path: string): string {
  const e = readElf(loadFile(path))
  const b = e.buf
  const u32 = (o: number): number => (e.le ? b.readUInt32LE(o) : b.readUInt32BE(o))
  const u64 = (o: number): bigint => (e.le ? b.readBigUInt64LE(o) : b.readBigUInt64BE(o))
  if (e.phnum === 0) return ["ELF — interpreter", `File: ${path}`, "Interpreter: none (no program headers)"].join("\n")
  const phoff = Number(e.phoff)
  if (phoff + e.phnum * e.phentsize > b.length) throw new SourceError("ELF program header table is outside the file")
  for (let i = 0; i < e.phnum; i++) {
    const o = phoff + i * e.phentsize
    if (u32(o) !== 3) continue
    const offset = Number(e.is64 ? u64(o + 8) : BigInt(u32(o + 4)))
    const filesz = Number(e.is64 ? u64(o + 32) : BigInt(u32(o + 16)))
    if (offset + filesz > b.length) throw new SourceError("PT_INTERP segment is outside the file")
    const raw = b.subarray(offset, offset + filesz)
    const end = raw.indexOf(0)
    const interp = raw.toString("utf8", 0, end < 0 ? raw.length : end)
    return [
      "ELF — interpreter",
      `File: ${path}`,
      `Interpreter: ${interp || "(empty)"}`,
      `Segment: program header ${i}`,
      `Offset: ${hex(offset)}`,
      `Size: ${filesz} bytes`,
    ].join("\n")
  }
  return ["ELF — interpreter", `File: ${path}`, "Interpreter: none (static or relocatable binary, no PT_INTERP)"].join("\n")
}

const ELF_SYM_TYPES: Record<number, string> = { 0: "NOTYPE", 1: "OBJECT", 2: "FUNC", 3: "SECTION", 4: "FILE", 5: "COMMON", 6: "TLS" }
const ELF_SYM_BINDS: Record<number, string> = { 0: "LOCAL", 1: "GLOBAL", 2: "WEAK", 10: "LOOS", 12: "HIOS", 13: "LOPROC", 15: "HIPROC" }
const ELF_SYM_VIS: Record<number, string> = { 0: "DEFAULT", 1: "INTERNAL", 2: "HIDDEN", 3: "PROTECTED" }

export function elfSymbols(path: string): string {
  const e = readElf(loadFile(path))
  const b = e.buf
  const u16 = (o: number): number => (e.le ? b.readUInt16LE(o) : b.readUInt16BE(o))
  const u32 = (o: number): number => (e.le ? b.readUInt32LE(o) : b.readUInt32BE(o))
  const u64 = (o: number): bigint => (e.le ? b.readBigUInt64LE(o) : b.readBigUInt64BE(o))
  const secs = rawElfSections(e)
  const tables = secs.filter((s) => s.type === 2 || s.type === 11)
  if (tables.length === 0) throw new SourceError("no symbol table section (.symtab or .dynsym) found")
  const lines = ["ELF — symbols", `File: ${path}`]
  let count = 0
  for (const t of tables) {
    if (t.link >= secs.length) throw new SourceError(`symbol table section ${t.index} has an invalid string table link`)
    const strSec = secs[t.link]
    const strOff = Number(strSec.offset)
    const strSize = Number(strSec.size)
    if (strOff + strSize > b.length) throw new SourceError(`string table for symbol section ${t.index} is outside the file`)
    const strTab = b.subarray(strOff, strOff + strSize)
    const entsize = Number(t.entsize) || (e.is64 ? 24 : 16)
    if (entsize < (e.is64 ? 24 : 16)) throw new SourceError(`symbol table section ${t.index} has an invalid entry size`)
    const secOff = Number(t.offset)
    const secSize = Number(t.size)
    if (secOff + secSize > b.length) throw new SourceError(`symbol table section ${t.index} is outside the file`)
    const entries = Math.floor(secSize / entsize)
    lines.push(`Section ${t.name || `#${t.index}`} (${t.type === 2 ? "SHT_SYMTAB" : "SHT_DYNSYM"}): ${entries} entries`)
    for (let i = 1; i < entries; i++) {
      const o = secOff + i * entsize
      let nameOff: number
      let info: number
      let other: number
      let shndx: number
      let value: bigint
      let size: bigint
      if (e.is64) {
        nameOff = u32(o)
        info = b[o + 4]
        other = b[o + 5]
        shndx = u16(o + 6)
        value = u64(o + 8)
        size = u64(o + 16)
      } else {
        nameOff = u32(o)
        value = BigInt(u32(o + 4))
        size = BigInt(u32(o + 8))
        info = b[o + 12]
        other = b[o + 13]
        shndx = u16(o + 14)
      }
      const name = cstr(strTab, nameOff)
      if (!name) continue
      const bindNum = info >> 4
      const typeNum = info & 0x0f
      count++
      lines.push(`[${i}] ${name} — ${ELF_SYM_TYPES[typeNum] ?? `type ${typeNum}`}, ${ELF_SYM_BINDS[bindNum] ?? `bind ${bindNum}`}, visibility ${ELF_SYM_VIS[other & 0x3] ?? `0x${(other & 0x3).toString(16)}`}, section ${shndx === 0 ? "UNDEF" : shndx}, value ${hex(value)}, size ${size.toString()}`)
    }
  }
  lines.splice(2, 0, `Symbols: ${count}`)
  return lines.join("\n")
}

export function elfNotes(path: string): string {
  const e = readElf(loadFile(path))
  const b = e.buf
  const secs = rawElfSections(e)
  const lines = ["ELF — notes", `File: ${path}`]
  let total = 0
  const parse = (label: string, data: Buffer): void => {
    const r32 = (o: number): number => (e.le ? data.readUInt32LE(o) : data.readUInt32BE(o))
    let pos = 0
    while (pos + 12 <= data.length) {
      const namesz = r32(pos)
      const descsz = r32(pos + 4)
      const type = r32(pos + 8)
      pos += 12
      const nameEnd = pos + namesz
      if (nameEnd > data.length) throw new SourceError(`ELF note in ${label} has a truncated name`)
      const rawName = data.subarray(pos, nameEnd)
      const nul = rawName.indexOf(0)
      const name = rawName.toString("latin1", 0, nul < 0 ? rawName.length : nul)
      pos = (nameEnd + 3) & ~3
      const descEnd = pos + descsz
      if (descEnd > data.length) throw new SourceError(`ELF note in ${label} has a truncated descriptor`)
      const desc = data.subarray(pos, descEnd)
      pos = (descEnd + 3) & ~3
      total++
      const known = name === "GNU" && type === 3 ? " (NT_GNU_BUILD_ID)" : name === "GNU" && type === 1 ? " (NT_GNU_ABI_TAG)" : name === "GNU" && type === 2 ? " (NT_GNU_GOLD_VERSION)" : ""
      const descHex = Array.from(desc, (x) => x.toString(16).padStart(2, "0")).join(" ")
      lines.push(`${label}: note ${total} — owner ${JSON.stringify(name)}, type ${type}${known}, description ${descsz} bytes: ${descHex}`)
      if (name === "GNU" && type === 3) lines.push(`  Build ID: ${descHex.replace(/ /g, "")}`)
    }
  }
  for (const s of secs) {
    if (s.type !== 7) continue
    const off = Number(s.offset)
    const size = Number(s.size)
    if (off + size > b.length) throw new SourceError(`note section ${s.name || s.index} is outside the file`)
    parse(`Section ${s.name || `#${s.index}`}`, b.subarray(off, off + size))
  }
  if (total === 0) lines.push("Notes: none")
  else lines.splice(2, 0, `Notes: ${total}`)
  return lines.join("\n")
}

function peDataDir(buf: Buffer, pe: Pe, index: number): { rva: number; size: number } | undefined {
  const peOff = buf.readUInt32LE(0x3c)
  const opt = peOff + 24
  const dirsOff = opt + (pe.is64 ? 112 : 96)
  const countOff = opt + (pe.is64 ? 108 : 92)
  const count = buf.readUInt32LE(countOff)
  if (index >= count) return undefined
  const o = dirsOff + index * 8
  if (o + 8 > buf.length) return undefined
  const rva = buf.readUInt32LE(o)
  const size = buf.readUInt32LE(o + 4)
  if (rva === 0) return undefined
  return { rva, size }
}

function peRvaToOffset(pe: Pe, buf: Buffer, rva: number): number {
  for (const s of pe.secList) {
    const span = Math.max(s.rawSize, s.vsize)
    if (rva >= s.vaddr && rva < s.vaddr + span) {
      const delta = rva - s.vaddr
      if (delta >= s.rawSize) return -1
      const off = s.rawPtr + delta
      return off < buf.length ? off : -1
    }
  }
  return -1
}

export function peImports(path: string): string {
  const buf = loadFile(path)
  const pe = readPe(buf)
  const dir = peDataDir(buf, pe, 1)
  if (!dir) return ["PE — imports", `File: ${path}`, "Imports: none"].join("\n")
  const off = peRvaToOffset(pe, buf, dir.rva)
  if (off < 0) throw new SourceError("PE import directory RVA does not map to a section")
  const dlls: Array<{ name: string; entries: string[] }> = []
  for (let i = 0; ; i++) {
    const o = off + i * 20
    if (o + 20 > buf.length) throw new SourceError("PE import descriptor table is truncated")
    const oft = buf.readUInt32LE(o)
    const nameRva = buf.readUInt32LE(o + 12)
    const ft = buf.readUInt32LE(o + 16)
    if (oft === 0 && nameRva === 0 && ft === 0) break
    const nameOff = peRvaToOffset(pe, buf, nameRva)
    if (nameOff < 0) throw new SourceError(`PE import DLL name RVA ${hex(nameRva)} does not map to a section`)
    const dllName = cstr(buf, nameOff)
    const thunkRva = oft !== 0 ? oft : ft
    const thunkOff = peRvaToOffset(pe, buf, thunkRva)
    if (thunkOff < 0) throw new SourceError(`PE import thunk table RVA ${hex(thunkRva)} does not map to a section`)
    const width = pe.is64 ? 8 : 4
    const entries: string[] = []
    for (let k = 0; k < 10000; k++) {
      const to = thunkOff + k * width
      if (to + width > buf.length) throw new SourceError("PE import thunk table is truncated")
      const val = pe.is64 ? buf.readBigUInt64LE(to) : BigInt(buf.readUInt32LE(to))
      if (val === 0n) break
      const ordinalFlag = pe.is64 ? 1n << 63n : 1n << 31n
      if (val & ordinalFlag) {
        entries.push(`#${(val & 0xffffn).toString()} (ordinal)`)
      } else {
        const nameRva2 = Number(val)
        const nameOff2 = peRvaToOffset(pe, buf, nameRva2)
        if (nameOff2 < 0 || nameOff2 + 2 > buf.length) throw new SourceError(`PE import name RVA ${hex(nameRva2)} does not map to a section`)
        entries.push(`${cstr(buf, nameOff2 + 2)} (hint ${buf.readUInt16LE(nameOff2)})`)
      }
    }
    dlls.push({ name: dllName, entries })
  }
  const lines = ["PE — imports", `File: ${path}`, `DLLs: ${dlls.length}`]
  for (const d of dlls) {
    lines.push(`${d.name}:`)
    if (d.entries.length === 0) lines.push("  (no functions)")
    for (const e of d.entries) lines.push(`  - ${e}`)
  }
  return lines.join("\n")
}

export function peExports(path: string): string {
  const buf = loadFile(path)
  const pe = readPe(buf)
  const dir = peDataDir(buf, pe, 0)
  if (!dir) return ["PE — exports", `File: ${path}`, "Exports: none"].join("\n")
  const off = peRvaToOffset(pe, buf, dir.rva)
  if (off < 0 || off + 40 > buf.length) throw new SourceError("PE export directory RVA does not map to a valid section")
  const nameRva = buf.readUInt32LE(off + 12)
  const base = buf.readUInt32LE(off + 16)
  const funcCount = buf.readUInt32LE(off + 20)
  const nameCount = buf.readUInt32LE(off + 24)
  const funcsRva = buf.readUInt32LE(off + 28)
  const namesRva = buf.readUInt32LE(off + 32)
  const ordsRva = buf.readUInt32LE(off + 36)
  const dllNameOff = peRvaToOffset(pe, buf, nameRva)
  const dllName = dllNameOff >= 0 ? cstr(buf, dllNameOff) : "(unknown)"
  const funcsOff = peRvaToOffset(pe, buf, funcsRva)
  const namesOff = peRvaToOffset(pe, buf, namesRva)
  const ordsOff = peRvaToOffset(pe, buf, ordsRva)
  if (funcsOff < 0 || (nameCount > 0 && (namesOff < 0 || ordsOff < 0))) throw new SourceError("PE export table RVA does not map to a section")
  if (funcsOff + funcCount * 4 > buf.length) throw new SourceError("PE export address table is truncated")
  const namesByIndex = new Map<number, string>()
  for (let i = 0; i < nameCount; i++) {
    if (namesOff + i * 4 + 4 > buf.length || ordsOff + i * 2 + 2 > buf.length) throw new SourceError("PE export name table is truncated")
    const nrva = buf.readUInt32LE(namesOff + i * 4)
    const ordIndex = buf.readUInt16LE(ordsOff + i * 2)
    const no = peRvaToOffset(pe, buf, nrva)
    if (no < 0) throw new SourceError(`PE export name RVA ${hex(nrva)} does not map to a section`)
    namesByIndex.set(ordIndex, cstr(buf, no))
  }
  const lines = ["PE — exports", `File: ${path}`, `DLL name: ${dllName}`, `Base: ${base}`, `Functions: ${funcCount}`, `Named: ${namesByIndex.size}`]
  for (let i = 0; i < funcCount; i++) {
    const rva = buf.readUInt32LE(funcsOff + i * 4)
    lines.push(`ordinal ${base + i}: ${namesByIndex.get(i) ?? "(unnamed)"} -> RVA ${hex(rva)}`)
  }
  return lines.join("\n")
}

export function peChecksum(path: string): string {
  const buf = loadFile(path)
  readPe(buf)
  const peOff = buf.readUInt32LE(0x3c)
  const checksumOff = peOff + 24 + 64
  if (checksumOff + 4 > buf.length) throw new SourceError("PE optional header is truncated")
  const stored = buf.readUInt32LE(checksumOff)
  let sum = 0
  for (let i = 0; i < buf.length; i += 2) {
    if (i === checksumOff || i === checksumOff + 2) continue
    const word = buf[i] | ((i + 1 < buf.length ? buf[i + 1] : 0) << 8)
    sum += word
    sum = (sum & 0xffff) + (sum >>> 16)
  }
  sum = (sum & 0xffff) + (sum >>> 16)
  const computed = (sum + buf.length) >>> 0
  return [
    "PE — checksum",
    `File: ${path}`,
    `Stored checksum: ${hex(stored)}`,
    `Computed checksum: ${hex(computed)}`,
    `Match: ${stored === computed ? "yes" : "no"}`,
  ].join("\n")
}

export function peTimestamp(path: string): string {
  const buf = loadFile(path)
  readPe(buf)
  const peOff = buf.readUInt32LE(0x3c)
  const ts = buf.readUInt32LE(peOff + 8)
  if (ts === 0) return ["PE — timestamp", `File: ${path}`, "Timestamp: 0 (not set)"].join("\n")
  const d = new Date(ts * 1000)
  const iso = Number.isNaN(d.getTime()) ? "(out of JavaScript date range)" : d.toISOString()
  return ["PE — timestamp", `File: ${path}`, `Timestamp: ${ts}`, `Time (UTC): ${iso}`].join("\n")
}

export function peOverlay(path: string): string {
  const buf = loadFile(path)
  const pe = readPe(buf)
  const lines = ["PE — overlay", `File: ${path}`, `File size: ${buf.length} bytes`]
  if (pe.secList.length === 0) {
    lines.push("Overlay: none (no sections)")
    return lines.join("\n")
  }
  let end = 0
  for (const s of pe.secList) end = Math.max(end, s.rawPtr + s.rawSize)
  lines.push(`Section data end: ${hex(end)}`)
  if (buf.length <= end) {
    lines.push("Overlay: none")
    return lines.join("\n")
  }
  const overlay = buf.subarray(end)
  const shown = overlay.subarray(0, 64)
  const hexText = Array.from(shown, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ")
  let preview = ""
  for (const b of shown) preview += b >= 32 && b < 127 ? String.fromCharCode(b) : "."
  lines.push(`Overlay: ${overlay.length} bytes`, `Overlay offset: ${hex(end)}`, `Preview (hex): ${hexText}${overlay.length > shown.length ? " …" : ""}`, `Preview (text): ${preview}`)
  return lines.join("\n")
}

export function machoSymbols(path: string): string {
  const buf = loadFile(path)
  if (machoFatArchs(buf)) throw new SourceError("fat (universal) Mach-O binaries are not supported; extract an architecture slice first")
  const m = readMachoHeader(buf)
  const u32 = (o: number): number => (m.le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
  let pos = m.headerSize
  let symoff = -1
  let nsyms = 0
  let stroff = -1
  let strsize = 0
  for (let i = 0; i < m.ncmds; i++) {
    if (pos + 8 > buf.length) throw new SourceError("Mach-O load command is truncated")
    const cmd = u32(pos)
    const cmdsize = u32(pos + 4)
    if (cmdsize < 8 || pos + cmdsize > buf.length) throw new SourceError(`Mach-O load command ${i} has an invalid size`)
    if (cmd === 0x2) {
      if (cmdsize < 24) throw new SourceError("LC_SYMTAB load command is too short")
      symoff = u32(pos + 8)
      nsyms = u32(pos + 12)
      stroff = u32(pos + 16)
      strsize = u32(pos + 20)
    }
    pos += cmdsize
  }
  if (symoff < 0) return ["Mach-O — symbols", `File: ${path}`, "Symbols: none (no LC_SYMTAB load command)"].join("\n")
  if (nsyms > 1000000) throw new SourceError("Mach-O symbol table has too many entries")
  const entrySize = m.is64 ? 16 : 12
  if (symoff + nsyms * entrySize > buf.length || stroff + strsize > buf.length) throw new SourceError("Mach-O symbol or string table is outside the file")
  const strTab = buf.subarray(stroff, stroff + strsize)
  const typeName = (t: number): string => {
    const nt = t & 0x0e
    if (t & 0xe0) return "debug"
    if (nt === 0x0) return "UNDF"
    if (nt === 0xe) return "SECT"
    if (nt === 0x2) return "ABS"
    if (nt === 0xc) return "INDR"
    if (nt === 0xa) return "PBUD"
    return `type 0x${nt.toString(16)}`
  }
  const lines = ["Mach-O — symbols", `File: ${path}`, `Symbols: ${nsyms}`]
  for (let i = 0; i < nsyms; i++) {
    const o = symoff + i * entrySize
    const strx = u32(o)
    const nType = buf[o + 4]
    const nSect = buf[o + 5]
    const nDesc = m.le ? buf.readUInt16LE(o + 6) : buf.readUInt16BE(o + 6)
    const value = m.is64 ? (m.le ? buf.readBigUInt64LE(o + 8) : buf.readBigUInt64BE(o + 8)) : BigInt(u32(o + 8))
    const name = cstr(strTab, strx)
    const ext = nType & 0x01 ? "external" : "local"
    const pext = nType & 0x10 ? ", private extern" : ""
    lines.push(`[${i + 1}] ${name || "(unnamed)"} — ${typeName(nType)}, ${ext}${pext}, n_sect ${nSect}, n_desc ${nDesc}, value ${hex(value)}`)
  }
  return lines.join("\n")
}

const DYLIB_CMDS: Record<number, string> = {
  0xc: "LC_LOAD_DYLIB",
  0xd: "LC_ID_DYLIB",
  0x20: "LC_LAZY_LOAD_DYLIB",
  0x80000018: "LC_LOAD_WEAK_DYLIB",
  0x8000001f: "LC_REEXPORT_DYLIB",
  0x80000023: "LC_LOAD_UPWARD_DYLIB",
}

function machoVersion(v: number): string {
  return `${(v >>> 16) & 0xffff}.${(v >>> 8) & 0xff}.${v & 0xff}`
}

export function machoDylibs(path: string): string {
  const buf = loadFile(path)
  if (machoFatArchs(buf)) throw new SourceError("fat (universal) Mach-O binaries are not supported; extract an architecture slice first")
  const m = readMachoHeader(buf)
  const u32 = (o: number): number => (m.le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
  const found: string[] = []
  let pos = m.headerSize
  for (let i = 0; i < m.ncmds; i++) {
    if (pos + 8 > buf.length) throw new SourceError("Mach-O load command is truncated")
    const cmd = u32(pos)
    const cmdsize = u32(pos + 4)
    if (cmdsize < 8 || pos + cmdsize > buf.length) throw new SourceError(`Mach-O load command ${i} has an invalid size`)
    const label = DYLIB_CMDS[cmd]
    if (label) {
      if (cmdsize < 24) throw new SourceError(`${label} load command is too short`)
      const nameOff = u32(pos + 8)
      const current = u32(pos + 16)
      const compat = u32(pos + 20)
      if (nameOff < 24 || nameOff >= cmdsize) throw new SourceError(`${label} has an invalid name offset`)
      const end = buf.indexOf(0, pos + nameOff)
      const name = buf.toString("utf8", pos + nameOff, end < 0 || end > pos + cmdsize ? pos + cmdsize : end)
      found.push(`${label}: ${name || "(no name)"} (current ${machoVersion(current)}, compat ${machoVersion(compat)})`)
    }
    pos += cmdsize
  }
  return ["Mach-O — dylibs", `File: ${path}`, `Dylibs: ${found.length}`, ...found].join("\n")
}

function shannonEntropy(data: Buffer): number {
  if (data.length === 0) return 0
  const counts = new Array<number>(256).fill(0)
  for (let i = 0; i < data.length; i++) counts[data[i]]++
  let h = 0
  for (const c of counts) {
    if (c === 0) continue
    const p = c / data.length
    h -= p * Math.log2(p)
  }
  return h
}

function entropyRating(h: number): string {
  if (h >= 7) return "high (packed, compressed or encrypted)"
  if (h >= 5) return "medium (code or mixed data)"
  return "low (text, tables or sparse data)"
}

export function sectionEntropy(path: string, section: string): string {
  const name = section.trim()
  if (!name) throw new SourceError("section must not be empty")
  const buf = loadFile(path)
  const emit = (format: string, secName: string, data: Buffer, offset: number): string => {
    const h = shannonEntropy(data)
    return [
      "Binary — section entropy",
      `File: ${path}`,
      `Format: ${format}`,
      `Section: ${secName}`,
      `Offset: ${hex(offset)}`,
      `Size: ${data.length} bytes`,
      `Entropy: ${h.toFixed(4)} bits/byte`,
      `Rating: ${entropyRating(h)}`,
    ].join("\n")
  }
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
    const e = readElf(buf)
    const sec = readElfSections(e).find((s) => s.name === name)
    if (!sec) throw new SourceError(`section "${name}" not found in ELF file`)
    if (sec.type === 8) throw new SourceError(`section "${name}" has no file data (SHT_NOBITS)`)
    const off = Number(sec.offset)
    const size = Number(sec.size)
    if (off + size > buf.length) throw new SourceError(`section "${name}" data is outside the file`)
    return emit("ELF", sec.name, buf.subarray(off, off + size), off)
  }
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) {
    const pe = readPe(buf)
    const sec = pe.secList.find((s) => s.name === name)
    if (!sec) throw new SourceError(`section "${name}" not found in PE file`)
    if (sec.rawSize === 0 || sec.rawPtr >= buf.length) throw new SourceError(`section "${name}" has no file data`)
    const end = Math.min(buf.length, sec.rawPtr + sec.rawSize)
    return emit("PE", sec.name, buf.subarray(sec.rawPtr, end), sec.rawPtr)
  }
  throw new SourceError("section_entropy supports ELF and PE files")
}

export function hexDump(path: string, offset = 0, length = 64): string {
  const buf = loadFile(path)
  if (!Number.isInteger(offset) || offset < 0) throw new SourceError("offset must be a non-negative integer")
  if (!Number.isInteger(length) || length < 1 || length > 1024) throw new SourceError("length must be an integer from 1 to 1024")
  if (offset >= buf.length) throw new SourceError(`offset ${offset} is beyond the end of the file (${buf.length} bytes)`)
  const end = Math.min(buf.length, offset + length)
  const lines = ["Hex dump", `File: ${path}`, `Bytes: ${buf.length}`, `Offset: ${hex(offset)}`, `Length: ${end - offset} bytes`]
  for (let pos = offset; pos < end; pos += 16) {
    const row = buf.subarray(pos, Math.min(end, pos + 16))
    const hexPart = Array.from(row, (b) => b.toString(16).padStart(2, "0")).join(" ")
    let ascii = ""
    for (const b of row) ascii += b >= 32 && b < 127 ? String.fromCharCode(b) : "."
    lines.push(`${pos.toString(16).padStart(8, "0")}  ${hexPart.padEnd(47, " ")}  |${ascii}|`)
  }
  return lines.join("\n")
}

export function utf16Strings(path: string, minLength = 4, limit = 50): string {
  if (!Number.isInteger(minLength) || minLength < 3 || minLength > 200) throw new SourceError("min_length must be an integer from 3 to 200")
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new SourceError("limit must be an integer from 1 to 500")
  const buf = loadFile(path)
  const end = Math.min(buf.length, MAX_SCAN_BYTES)
  const printable = (b: number): boolean => b >= 32 && b <= 126
  const found: Array<{ offset: number; text: string; encoding: string }> = []
  for (let i = 0; i + 1 < end; i += 2) {
    if (printable(buf[i]) && buf[i + 1] === 0) {
      let text = ""
      let j = i
      while (j + 1 < end && printable(buf[j]) && buf[j + 1] === 0) {
        text += String.fromCharCode(buf[j])
        j += 2
      }
      if (text.length >= minLength) found.push({ offset: i, text, encoding: "LE" })
      i = j - 2
    } else if (buf[i] === 0 && printable(buf[i + 1])) {
      let text = ""
      let j = i
      while (j + 1 < end && buf[j] === 0 && printable(buf[j + 1])) {
        text += String.fromCharCode(buf[j + 1])
        j += 2
      }
      if (text.length >= minLength) found.push({ offset: i, text, encoding: "BE" })
      i = j - 2
    }
  }
  found.sort((a, b) => a.offset - b.offset)
  const shown = found.slice(0, limit)
  const lines = [
    "UTF-16 — strings",
    `File: ${path}`,
    `Bytes: ${buf.length}${buf.length > end ? ` (scanned first ${end} bytes)` : ""}`,
    `Min length: ${minLength}`,
    `Strings: ${found.length}${found.length > shown.length ? ` (showing ${shown.length})` : ""}`,
  ]
  for (const h of shown) lines.push(`@ ${hex(h.offset)} [${h.encoding}] ${h.text.length > 300 ? `${h.text.slice(0, 297)}...` : h.text}`)
  if (found.length === 0) lines.push("No UTF-16 strings found.")
  return lines.join("\n")
}

export function searchBytes(path: string, patternHex: string, limit = 20): string {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new SourceError("limit must be an integer from 1 to 100")
  const cleaned = patternHex.replace(/0x/gi, "").replace(/[\s,:_-]/g, "")
  if (!cleaned) throw new SourceError("pattern must not be empty")
  if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) throw new SourceError("pattern must be an even number of hex digits")
  const pat = Buffer.from(cleaned, "hex")
  const buf = loadFile(path)
  const offsets: number[] = []
  let from = 0
  while (from <= buf.length - pat.length) {
    const at = buf.indexOf(pat, from)
    if (at < 0) break
    offsets.push(at)
    from = at + pat.length
  }
  const lines = [
    "Byte search",
    `File: ${path}`,
    `Bytes: ${buf.length}`,
    `Pattern: ${Array.from(pat, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ")} (${pat.length} byte(s))`,
    `Matches: ${offsets.length}${offsets.length > limit ? ` (showing first ${limit})` : ""}`,
  ]
  for (const at of offsets.slice(0, limit)) {
    const start = Math.max(0, at - 8)
    const end = Math.min(buf.length, at + pat.length + 8)
    const row = buf.subarray(start, end)
    const hexPart = Array.from(row, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ")
    let ascii = ""
    for (const b of row) ascii += b >= 32 && b < 127 ? String.fromCharCode(b) : "."
    lines.push(`@ ${hex(at)}: ${hexPart}  |${ascii}|`)
  }
  if (offsets.length === 0) lines.push("No matches found.")
  return lines.join("\n")
}
