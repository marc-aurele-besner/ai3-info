import { mainnetHistory } from "@/utils/reading";

export const dynamic = "force-static";

export function GET() {
  const rows = mainnetHistory.map((sample) =>
    [
      sample.date,
      sample.block,
      sample.spacePledgedBytes,
      sample.blockchainSizeBytes,
    ].join(","),
  );
  return new Response(
    ["date,block,space_pledged_bytes,blockchain_size_bytes", ...rows, ""].join(
      "\n",
    ),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="autonomys-mainnet-history.csv"',
      },
    },
  );
}
