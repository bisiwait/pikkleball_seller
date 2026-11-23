import "server-only";

import { after } from "next/server";
import type { ClickEventKind } from "@/lib/analytics/click-event-fields";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ClickEventRow {
  kind: ClickEventKind;
  gear_slug: string | null;
  gear_price_id?: string | null;
  marketplace: string | null;
  source_path: string;
}

/**
 * Insert click_events after the redirect response is sent.
 * Failures are logged only; they must not affect the HTTP response.
 */
function logClickEventAfterResponse(row: ClickEventRow): void {
  after(async () => {
    try {
      const supabase = createAdminClient();
      const { error } = await supabase.from("click_events").insert({
        kind: row.kind,
        gear_slug: row.gear_slug,
        gear_price_id: row.gear_price_id ?? null,
        marketplace: row.marketplace,
        source_path: row.source_path,
      });
      if (error) {
        console.error("click_events insert failed:", error.message);
      }
    } catch (err) {
      console.error(
        "click_events log error:",
        err instanceof Error ? err.message : String(err),
      );
    }
  });
}

export function scheduleClickEventLog(row: ClickEventRow): void {
  logClickEventAfterResponse(row);
}

/** Purchase redirect: legacy outbound_clicks + unified click_events (non-blocking). */
export function schedulePurchaseClickLogs(params: {
  gear_price_id: string;
  gear_slug: string | null;
  marketplace: string | null;
  source_path: string;
}): void {
  after(async () => {
    try {
      const supabase = createAdminClient();
      const [legacy, event] = await Promise.all([
        supabase
          .from("outbound_clicks")
          .insert({ gear_price_id: params.gear_price_id }),
        supabase.from("click_events").insert({
          kind: "purchase",
          gear_slug: params.gear_slug,
          gear_price_id: params.gear_price_id,
          marketplace: params.marketplace,
          source_path: params.source_path,
        }),
      ]);
      if (legacy.error) {
        console.error("outbound_clicks insert failed:", legacy.error.message);
      }
      if (event.error) {
        console.error("click_events insert failed:", event.error.message);
      }
    } catch (err) {
      console.error(
        "purchase click log error:",
        err instanceof Error ? err.message : String(err),
      );
    }
  });
}