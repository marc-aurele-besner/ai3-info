import { mainnetEconomy } from "@/utils/economy";

export const dynamic = "force-static";

export function GET() {
  const rows = mainnetEconomy.map((sample) =>
    [
      sample.date,
      sample.block,
      sample.consensusSupply,
      sample.domainSupply,
      sample.remainingRewards,
      sample.byteFee,
      sample.staked,
      sample.operators,
      sample.stakers,
    ].join(","),
  );
  return new Response(
    [
      "date,block,consensus_supply_shannons,domain_supply_shannons,remaining_rewards_shannons,byte_fee_shannons,staked_shannons,operators,stakers",
      ...rows,
      "",
    ].join("\n"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="autonomys-mainnet-economy.csv"',
      },
    },
  );
}
