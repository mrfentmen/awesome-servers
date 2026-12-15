import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  HearthstoneClient,
  HearthstoneError,
  getCard,
  getCardsByClass,
  getCardsBySet,
  listClasses,
  listKeywords,
  listSets,
  searchCards,
} from "./api.js";

const VERSION = "1.0.0";

const limitSchema = (fallback: number) =>
  z.number().int().min(1).max(500).optional().describe(`Maximum cards to return, 1 to 500. Default ${fallback}.`);
const offsetSchema = z.number().int().min(0).optional().describe("Card offset for paging. Default 0.");
const textSchema = (label: string) => z.string().trim().max(100).describe(label);

function textResult(value: string) {
  return { content: [{ type: "text" as const, text: value }] };
}

function fail(error: unknown) {
  const message = error instanceof HearthstoneError || error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

export function createServer(client = new HearthstoneClient()) {
  const server = new McpServer({ name: "hearthstone-mcp", version: VERSION });

  server.tool(
    "search_cards",
    "Search Hearthstone collectible cards by name, text, class, set, rarity, type, or mechanic, with paging.",
    {
      query: textSchema("Optional card name text to match.").optional(),
      text: textSchema('Optional card text to match, for example "damage" or "Battlecry".').optional(),
      cardClass: textSchema('Optional class filter, for example "MAGE". Use list_classes for valid values.').optional(),
      set: textSchema('Optional set filter, for example "CORE". Use list_sets for valid values.').optional(),
      rarity: textSchema("Optional rarity filter: COMMON, RARE, EPIC, LEGENDARY, or FREE.").optional(),
      type: textSchema("Optional card type filter: MINION, SPELL, WEAPON, HERO, or LOCATION.").optional(),
      mechanic: textSchema('Optional mechanic filter, for example "TAUNT". Use list_keywords for valid values.').optional(),
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ query, text: cardText, cardClass, set, rarity, type, mechanic, limit, offset }) => {
      try {
        return textResult(
          await searchCards(client, {
            query,
            text: cardText,
            cardClass,
            set,
            rarity,
            type,
            mechanic,
            limit,
            offset,
          }),
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_card",
    "Get one Hearthstone card's full details by exact card ID or name, including stats, text, flavor, mechanics, and artist.",
    {
      nameOrId: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .describe('Card name or card ID, for example "Fireball" or "CORE_CS2_029".'),
    },
    async ({ nameOrId }) => {
      try {
        return textResult(await getCard(client, { nameOrId }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_sets",
    "List all Hearthstone card sets in HearthstoneJSON with card counts. Use these names as set filters.",
    {},
    async () => {
      try {
        return textResult(await listSets(client));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_classes",
    "List all Hearthstone classes in HearthstoneJSON with card counts. Use these names as class filters.",
    {},
    async () => {
      try {
        return textResult(await listClasses(client));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "list_keywords",
    "List Hearthstone card mechanics (keywords such as BATTLECRY and TAUNT) with card counts. Use these names as mechanic filters.",
    {},
    async () => {
      try {
        return textResult(await listKeywords(client));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_cards_by_class",
    "List Hearthstone collectible cards for one class, sorted by name, with paging.",
    {
      cardClass: z.string().trim().min(1).max(100).describe('Class name, for example "MAGE". Use list_classes for valid values.'),
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ cardClass, limit, offset }) => {
      try {
        return textResult(await getCardsByClass(client, { cardClass, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.tool(
    "get_cards_by_set",
    "List Hearthstone collectible cards in one set, with an optional class filter and paging.",
    {
      set: z.string().trim().min(1).max(100).describe('Set name, for example "CORE". Use list_sets for valid values.'),
      cardClass: textSchema("Optional class filter, for example MAGE.").optional(),
      limit: limitSchema(25),
      offset: offsetSchema,
    },
    async ({ set, cardClass, limit, offset }) => {
      try {
        return textResult(await getCardsBySet(client, { set, cardClass, limit, offset }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}
