import { cookies } from "next/headers";
import { getSiteMarket } from "@/lib/market/server";
import {
  DEFAULT_DESTINATION,
  DESTINATION_COOKIE,
  parseDestinationCountry,
} from "./constants";
import type { DestinationCountry } from "./types";

export async function getDestinationCountry(): Promise<DestinationCountry> {
  const market = await getSiteMarket();
  if (market === "jp") return "JP";

  const cookieStore = await cookies();
  return parseDestinationCountry(cookieStore.get(DESTINATION_COOKIE)?.value);
}

export { DEFAULT_DESTINATION };
