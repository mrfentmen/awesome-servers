import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { binaryStrings, elfInfo, elfInterpreter, elfNotes, elfSegments, elfSymbols, hexDump, identifyBinary, machoDylibs, machoInfo, machoSymbols, peChecksum, peExports, peImports, peInfo, peOverlay, peTimestamp, searchBytes, sectionEntropy, utf16Strings } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "elf-pe-mcp", version: "1.0.0" })
  server.tool(
    "identify_binary",
    "Detect a binary format (ELF, PE, Mach-O, Java class or unknown) and show its class, endianness, architecture and type.",
    {
      path: z.string().min(1).describe("Path to a binary file on the local disk"),
    },
    async (a) => {
      try {
        return text(await identifyBinary(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "elf_info",
    "Read an ELF header and section table: class, endianness, type, machine, entry point and each section with flags, address and size.",
    {
      path: z.string().min(1).describe("Path to an ELF file on the local disk"),
    },
    async (a) => {
      try {
        return text(await elfInfo(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "elf_segments",
    "List the program headers (segments) of an ELF file: type, flags, offset, vaddr, file and memory sizes and alignment.",
    {
      path: z.string().min(1).describe("Path to an ELF file on the local disk"),
    },
    async (a) => {
      try {
        return text(await elfSegments(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "pe_info",
    "Read a PE header and section table: machine, characteristics, optional header type, subsystem, entry point, image base and sections.",
    {
      path: z.string().min(1).describe("Path to a PE (.exe/.dll) file on the local disk"),
    },
    async (a) => {
      try {
        return text(await peInfo(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "macho_info",
    "Read a Mach-O header, segments and sections: class, CPU, file type, flags, load commands and section layout.",
    {
      path: z.string().min(1).describe("Path to a Mach-O file on the local disk"),
    },
    async (a) => {
      try {
        return text(await machoInfo(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "binary_strings",
    "Extract printable ASCII strings from any binary file with offsets, minimum length and a result limit.",
    {
      path: z.string().min(1).describe("Path to any file on the local disk"),
      min_length: z.number().int().min(3).max(200).default(4).describe("Minimum string length (default 4, 3..200)"),
      limit: z.number().int().min(1).max(500).default(50).describe("Maximum strings to show (default 50, max 500)"),
    },
    async (a) => {
      try {
        return text(await binaryStrings(a.path, a.min_length, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "elf_interpreter",
    "Read the ELF program interpreter (PT_INTERP), such as the dynamic loader path, or report that there is none.",
    {
      path: z.string().min(1).describe("Path to an ELF file on the local disk"),
    },
    async (a) => {
      try {
        return text(await elfInterpreter(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "elf_symbols",
    "List symbols from ELF .symtab and .dynsym sections with type, binding, visibility, section, value and size.",
    {
      path: z.string().min(1).describe("Path to an ELF file on the local disk"),
    },
    async (a) => {
      try {
        return text(await elfSymbols(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "elf_notes",
    "Read ELF note sections (SHT_NOTE) with owner name, type, description hex and GNU build id.",
    {
      path: z.string().min(1).describe("Path to an ELF file on the local disk"),
    },
    async (a) => {
      try {
        return text(await elfNotes(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "pe_imports",
    "List DLL imports of a PE file with function names and hints or ordinals.",
    {
      path: z.string().min(1).describe("Path to a PE (.exe/.dll) file on the local disk"),
    },
    async (a) => {
      try {
        return text(await peImports(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "pe_exports",
    "List exported functions of a PE file with names, ordinals and RVAs.",
    {
      path: z.string().min(1).describe("Path to a PE (.exe/.dll) file on the local disk"),
    },
    async (a) => {
      try {
        return text(await peExports(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "pe_checksum",
    "Compute the PE optional header checksum and compare it with the stored checksum.",
    {
      path: z.string().min(1).describe("Path to a PE (.exe/.dll) file on the local disk"),
    },
    async (a) => {
      try {
        return text(await peChecksum(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "pe_timestamp",
    "Read the PE COFF timestamp as Unix seconds and an ISO 8601 UTC time.",
    {
      path: z.string().min(1).describe("Path to a PE (.exe/.dll) file on the local disk"),
    },
    async (a) => {
      try {
        return text(await peTimestamp(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "pe_overlay",
    "Report data appended after the last PE section (overlay): size, offset and a hex/text preview.",
    {
      path: z.string().min(1).describe("Path to a PE (.exe/.dll) file on the local disk"),
    },
    async (a) => {
      try {
        return text(await peOverlay(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "macho_symbols",
    "List Mach-O symbols from the LC_SYMTAB table with type, external flag, section, value and name.",
    {
      path: z.string().min(1).describe("Path to a Mach-O file on the local disk"),
    },
    async (a) => {
      try {
        return text(await machoSymbols(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "macho_dylibs",
    "List Mach-O dynamic library load commands (LC_LOAD_DYLIB, LC_ID_DYLIB and variants) with versions.",
    {
      path: z.string().min(1).describe("Path to a Mach-O file on the local disk"),
    },
    async (a) => {
      try {
        return text(await machoDylibs(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "section_entropy",
    "Compute Shannon entropy of an ELF or PE section by name to spot packed, compressed or encrypted data.",
    {
      path: z.string().min(1).describe("Path to an ELF or PE file on the local disk"),
      section: z.string().min(1).describe("Section name, e.g. .text"),
    },
    async (a) => {
      try {
        return text(await sectionEntropy(a.path, a.section))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "hex_dump",
    "Hex dump any file range with file offsets, 16 bytes per row and an ASCII column.",
    {
      path: z.string().min(1).describe("Path to any file on the local disk"),
      offset: z.number().int().min(0).default(0).describe("Byte offset to start at (default 0)"),
      length: z.number().int().min(1).max(1024).default(64).describe("Bytes to show, 1..1024 (default 64)"),
    },
    async (a) => {
      try {
        return text(await hexDump(a.path, a.offset, a.length))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "utf16_strings",
    "Extract UTF-16LE and UTF-16BE printable strings from any file with offsets, minimum length and a result limit.",
    {
      path: z.string().min(1).describe("Path to any file on the local disk"),
      min_length: z.number().int().min(3).max(200).default(4).describe("Minimum string length (default 4, 3..200)"),
      limit: z.number().int().min(1).max(500).default(50).describe("Maximum strings to show (default 50, max 500)"),
    },
    async (a) => {
      try {
        return text(await utf16Strings(a.path, a.min_length, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "search_bytes",
    "Search any file for a hex byte pattern and show matching offsets with a hex and ASCII context row.",
    {
      path: z.string().min(1).describe("Path to any file on the local disk"),
      pattern: z.string().min(1).describe("Hex byte pattern, e.g. '7F 45 4C 46'"),
      limit: z.number().int().min(1).max(100).default(20).describe("Maximum matches to show (default 20, max 100)"),
    },
    async (a) => {
      try {
        return text(await searchBytes(a.path, a.pattern, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
