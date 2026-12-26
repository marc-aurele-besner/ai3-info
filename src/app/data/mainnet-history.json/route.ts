import { mainnetHistory } from "@/utils/reading";

export const dynamic = "force-static";

export const GET = () => Response.json(mainnetHistory);
