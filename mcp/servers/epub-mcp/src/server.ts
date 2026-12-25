import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { archiveInfo, bookSummary, chapterStats, checkEncryption, extractText, getCover, getGuide, getManifest, getMetadata, getSpine, getToc, listChapters, listFiles, listLinks, readChapter, readChapterHtml, readFileEntry, searchChapters, searchRegex, validateEpub } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "epub-mcp", version: "1.0.0" })
  server.tool(
    "get_metadata",
    "Read EPUB metadata: title, creators, language, publisher, date, description, subjects, identifiers, package version and counts.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await getMetadata(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_chapters",
    "List the reading-order chapters of an EPUB with their titles and archive paths.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listChapters(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_chapter",
    "Read one EPUB chapter by its 1-based reading-order number as plain text.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
      index: z.number().int().min(1).describe("Chapter number in reading order, starting at 1"),
    },
    async (a) => {
      try {
        return text(await readChapter(a.path, a.index))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "search_chapters",
    "Search all chapters of an EPUB for a text string and return the matches with chapter titles and snippets.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
      query: z.string().min(1).describe("Text to find (case-insensitive)"),
      limit: z.number().int().min(1).max(100).default(20).describe("Matches to show (default 20, max 100)"),
    },
    async (a) => {
      try {
        return text(await searchChapters(a.path, a.query, a.limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_files",
    "List every file inside an EPUB archive with its size and compression method.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listFiles(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_file",
    "Read one file from inside an EPUB archive (for example a stylesheet, the OPF package or the NCX table of contents) as text or hex.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
      entry: z.string().min(1).describe("Full path inside the archive, e.g. 'OEBPS/content.opf'"),
      encoding: z.enum(["text", "hex"]).default("text").describe("Return the entry as UTF-8 text (default) or hex bytes"),
    },
    async (a) => {
      try {
        return text(await readFileEntry(a.path, a.entry, a.encoding))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "get_manifest",
    "List every manifest item in an EPUB: id, href, resolved archive path, media type and properties.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await getManifest(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "get_spine",
    "Show the EPUB spine reading order with idref, resolved path, linear flag and whether each file exists.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await getSpine(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "get_toc",
    "Show the EPUB table of contents entries from the EPUB 3 nav item or EPUB 2 NCX item.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await getToc(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "get_cover",
    "Find the EPUB cover image from manifest properties or cover id/href and report its path, media type and size.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await getCover(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "get_guide",
    "List the EPUB 2 guide references (cover, toc, text, etc.) with resolved paths.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await getGuide(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "validate_epub",
    "Check EPUB structure: stored mimetype, container.xml, package document, manifest, spine, files present and table of contents.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await validateEpub(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "check_encryption",
    "Check META-INF/encryption.xml and list encrypted entries with their algorithms, or report that the EPUB is unencrypted.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await checkEncryption(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "extract_text",
    "Extract the plain text of every chapter in reading order, separated by chapter headings.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await extractText(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "chapter_stats",
    "Count characters, words and paragraphs for each chapter and for the whole EPUB.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await chapterStats(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_links",
    "List all links in the chapters with resolved targets and internal/external classification.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listLinks(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_chapter_html",
    "Read the raw XHTML source of one chapter by its 1-based reading-order number.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
      index: z.number().int().min(1).describe("Chapter number in reading order, starting at 1"),
    },
    async (a) => {
      try {
        return text(await readChapterHtml(a.path, a.index))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "search_regex",
    "Search all chapters with a JavaScript regular expression and return matching snippets per chapter.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
      pattern: z.string().min(1).describe("Regular expression pattern"),
      limit: z.number().int().min(1).max(100).default(20).describe("Matches to show (default 20, max 100)"),
      ignore_case: z.boolean().default(true).describe("Case-insensitive match (default true)"),
    },
    async (a) => {
      try {
        return text(await searchRegex(a.path, a.pattern, a.limit, a.ignore_case))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "book_summary",
    "Summarize an EPUB: title, author, language, version, chapter count, manifest items, archive files, words and characters.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await bookSummary(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "archive_info",
    "Report ZIP archive statistics for an EPUB: entry count, compressed and uncompressed bytes, ratio, methods and largest entry.",
    {
      path: z.string().min(1).describe("Path to an .epub file on the local disk"),
    },
    async (a) => {
      try {
        return text(await archiveInfo(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
