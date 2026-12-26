import { siteName, url } from "@/constants/metadata";
import { activeNetworks } from "@/constants/networks";

export const dynamic = "force-static";

const bytes = { type: "string", pattern: "^\\d+$" };
const shannons = {
  type: "string",
  pattern: "^\\d+$",
  description: "Whole Shannons (1 AI3 = 10^18)",
};

export function GET() {
  return Response.json({
    openapi: "3.1.0",
    info: {
      title: `${siteName} network data API`,
      version: "1.0.0",
      description:
        "Latest Autonomys Network readings (space pledged, archived chain size, block height) and weekly mainnet history with AI3 supply, storage fees and staking. Free, no key. Please poll at most once every 30 seconds.",
      license: { name: "MIT", identifier: "MIT" },
    },
    externalDocs: { url: `${url}/developers` },
    servers: [{ url }],
    paths: {
      "/api/data/{networkId}": {
        get: {
          operationId: "getNetworkReading",
          summary: "Latest reading for one Autonomys network",
          parameters: [
            {
              name: "networkId",
              in: "path",
              required: true,
              schema: {
                type: "string",
                enum: activeNetworks.map(({ id }) => id),
              },
            },
          ],
          responses: {
            200: {
              description:
                "The latest reading, or the last stored one with cached set to true",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Reading" },
                },
              },
            },
            400: { description: "Unknown network" },
            500: { description: "The chain did not answer and nothing is stored" },
          },
        },
      },
      "/data/mainnet-history.json": {
        get: {
          operationId: "getMainnetHistory",
          summary: "Weekly Autonomys Mainnet history since November 2024",
          responses: {
            200: {
              description: "Weekly samples, oldest first",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/HistorySample" },
                  },
                },
              },
            },
          },
        },
      },
      "/data/mainnet-economy.json": {
        get: {
          operationId: "getMainnetEconomy",
          summary: "Weekly AI3 supply, storage fee and staking since November 2024",
          responses: {
            200: {
              description:
                "Weekly samples, oldest first, at the same blocks as the history",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/EconomySample" },
                  },
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        Reading: {
          type: "object",
          required: ["blockHeight", "spacePledged", "blockchainSize"],
          properties: {
            blockHeight: { type: "integer" },
            spacePledgedBytes: bytes,
            blockchainSizeBytes: bytes,
            spacePledged: { type: "string", examples: ["5.72 PB"] },
            blockchainSize: { type: "string", examples: ["457.41 GB"] },
            updatedAt: { type: "string", format: "date-time" },
            cached: { type: "boolean" },
          },
        },
        HistorySample: {
          type: "object",
          required: ["date", "block", "spacePledgedBytes", "blockchainSizeBytes"],
          properties: {
            date: { type: "string", format: "date" },
            block: { type: "integer" },
            spacePledgedBytes: bytes,
            blockchainSizeBytes: bytes,
          },
        },
        EconomySample: {
          type: "object",
          required: [
            "date",
            "block",
            "consensusSupply",
            "domainSupply",
            "remainingRewards",
            "byteFee",
          ],
          properties: {
            date: { type: "string", format: "date" },
            block: { type: "integer" },
            consensusSupply: shannons,
            domainSupply: shannons,
            remainingRewards: shannons,
            byteFee: shannons,
            staked: { ...shannons, type: ["string", "null"] },
            operators: { type: ["integer", "null"] },
            stakers: { type: ["integer", "null"] },
          },
        },
      },
    },
  });
}
