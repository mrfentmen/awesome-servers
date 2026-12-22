import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { getPrice, productPrices, searchPrices } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

const productCodeSchema = z.string().min(4).max(30).describe("Product barcode, e.g. 3017620422003 (Nutella)")

export function createServer(): McpServer {
  const server = new McpServer({ name: "open-prices-mcp", version: "1.0.0" })

  server.tool(
    "search_prices",
    "Search crowd-sourced grocery prices from Open Prices. Filter by product barcode, OpenStreetMap store (id + type), currency; newest first by default.",
    {
      product_code: productCodeSchema.optional(),
      location_osm_id: z.number().int().min(1).optional().describe("OpenStreetMap id of the store (must be used with location_osm_type)"),
      location_osm_type: z.enum(["NODE", "WAY", "RELATION"]).optional().describe("OpenStreetMap type of the store"),
      currency: z.string().regex(/^[A-Za-z]{3}$/).optional().describe("3-letter currency code, e.g. EUR or USD"),
      order_by: z.enum(["-created", "created"]).optional().describe("-created (newest first, default) or created (oldest first)"),
      page: z.number().int().min(1).optional().describe("Page number (default 1)"),
      size: z.number().int().min(1).max(100).optional().describe("Prices per page (default 20)"),
    },
    async (a) => {
      try {
        return text(await searchPrices(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "get_price",
    "Read one Open Prices price record by id: price and currency, product name and barcode, store and address, date, discount, labels and source link.",
    { id: z.number().int().min(1).describe("Price record id from search_prices or product_prices") },
    async (a) => {
      try {
        return text(await getPrice(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  server.tool(
    "product_prices",
    "List Open Prices prices for one product barcode, newest first. Optional currency filter, paging and page size.",
    {
      product_code: productCodeSchema,
      currency: z.string().regex(/^[A-Za-z]{3}$/).optional().describe("3-letter currency code, e.g. EUR"),
      page: z.number().int().min(1).optional().describe("Page number (default 1)"),
      size: z.number().int().min(1).max(100).optional().describe("Prices per page (default 20)"),
    },
    async (a) => {
      try {
        return text(await productPrices(a))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}
