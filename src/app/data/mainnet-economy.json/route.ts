import { mainnetEconomy } from "@/utils/economy";

export const dynamic = "force-static";

export const GET = () => Response.json(mainnetEconomy);
