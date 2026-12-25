import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { cameraSummary, dumpExifTags, exifDates, exifJson, gpsDms, gpsPosition, iccProfileSummary, imageInfo, listIptcDatasets, listPngChunks, listSegments, listWebpChunks, listXmpFields, metadataInventory, orientationInfo, readExif, readIptc, readJpegComment, readXmp, readXmpRaw } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "exif-mcp", version: "1.0.0" })
  server.tool(
    "read_exif",
    "Read EXIF data from a JPEG, TIFF, PNG or WebP image: IFD0, Exif and GPS sections with named tags.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await readExif(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "gps_position",
    "Read GPS coordinates, altitude, date and time from an image's EXIF GPS section.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await gpsPosition(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "camera_summary",
    "Show a compact camera summary from EXIF: camera, lens, date, exposure, aperture, ISO, focal length, size, orientation and GPS.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await cameraSummary(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_xmp",
    "Read XMP metadata (title, creator, description, subjects, creator tool, dates, rating) from a JPEG, PNG or WebP image.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await readXmp(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_iptc",
    "Read IPTC metadata (object name, keywords, byline, headline, caption, city, country, copyright) from a JPEG APP13 block.",
    {
      path: z.string().min(1).describe("Path to a JPEG file on the local disk"),
    },
    async (a) => {
      try {
        return text(await readIptc(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_segments",
    "List JPEG segments in order: SOI, APP0/APP1/APP2/APP13, DQT, SOF dimensions, DHT, SOS, with sizes.",
    {
      path: z.string().min(1).describe("Path to a JPEG file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listSegments(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "dump_exif_tags",
    "Dump every EXIF tag with section, hex tag id, name, type, count and formatted value.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await dumpExifTags(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "exif_json",
    "Return EXIF IFD0, Exif and GPS sections as pretty-printed JSON with numeric values and decimal ratios.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await exifJson(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "exif_dates",
    "List EXIF date and time tags (DateTime, DateTimeOriginal, DateTimeDigitized, GPS date/time) with ISO 8601 forms.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await exifDates(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "image_info",
    "Identify the image format and report file size, pixel dimensions and bit depth from JPEG, PNG, WebP or TIFF headers.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await imageInfo(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "orientation_info",
    "Explain the EXIF orientation tag (1-8) with rotation and mirroring, read from the file or from an optional override.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
      orientation: z.number().int().min(1).max(8).optional().describe("Optional orientation value 1-8 to explain instead of reading the file"),
    },
    async (a) => {
      try {
        return text(await orientationInfo(a.path, a.orientation))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "gps_dms",
    "Read GPS latitude and longitude as degrees, minutes and seconds with hemisphere and altitude.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await gpsDms(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_xmp_fields",
    "List every XMP element and attribute field found in the image packet, including non-standard fields.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listXmpFields(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_xmp_raw",
    "Return the raw XMP XML packet from a JPEG, PNG or WebP image.",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await readXmpRaw(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_iptc_datasets",
    "List every IPTC dataset with record, dataset number, name and value from a JPEG APP13 block.",
    {
      path: z.string().min(1).describe("Path to a JPEG file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listIptcDatasets(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_png_chunks",
    "List PNG chunks in order with length and details for IHDR, eXIf, text chunks and IEND.",
    {
      path: z.string().min(1).describe("Path to a PNG file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listPngChunks(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "list_webp_chunks",
    "List WebP RIFF chunks in order with size and details for VP8X canvas size, EXIF, XMP and ICCP.",
    {
      path: z.string().min(1).describe("Path to a WebP file on the local disk"),
    },
    async (a) => {
      try {
        return text(await listWebpChunks(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "read_jpeg_comment",
    "Read JPEG COM comment segments as text, or report that there are none.",
    {
      path: z.string().min(1).describe("Path to a JPEG file on the local disk"),
    },
    async (a) => {
      try {
        return text(await readJpegComment(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "icc_profile_summary",
    "Summarize an embedded JPEG ICC color profile: chunks, version, device class, color space, PCS, CMM and description.",
    {
      path: z.string().min(1).describe("Path to a JPEG file on the local disk"),
    },
    async (a) => {
      try {
        return text(await iccProfileSummary(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "metadata_inventory",
    "Report which metadata blocks an image has (EXIF counts, XMP, IPTC, ICC, JPEG comments, segments or PNG chunks).",
    {
      path: z.string().min(1).describe("Path to an image file on the local disk"),
    },
    async (a) => {
      try {
        return text(await metadataInventory(a.path))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
