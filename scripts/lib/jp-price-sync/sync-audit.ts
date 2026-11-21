import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MasterGearRecord } from "../../../src/lib/matching/matcher";

export type SyncAuditApiStatus = "ok" | "error" | "skipped";

export type SyncAuditOutcome =
  | "written"
  | "written_placeholder"
  | "rejected"
  | "no_search"
  | "skipped";

export type SyncAuditRejectReason =
  | "no_results"
  | "brand"
  | "thickness"
  | "token_coverage"
  | "score_below_0.8"
  | "accessory"
  | "price_below_10000"
  | "api_error"
  | "missing_env"
  | "existing_price_row"
  | "pa_api_unavailable";

export interface SyncAuditInsert {
  run_id: string;
  gear_id: string;
  slug: string;
  retailer: string;
  keywords_tried: string[];
  api_status: SyncAuditApiStatus;
  api_error_code?: string | null;
  candidates_count?: number | null;
  best_score?: number | null;
  best_title?: string | null;
  reject_reason?: SyncAuditRejectReason | string | null;
  outcome: SyncAuditOutcome;
}

const FLUSH_SIZE = 80;

export function createSyncRunId(): string {
  return randomUUID();
}

/** Extract a short error token without echoing secrets. */
export function parseApiErrorCode(message: string): string {
  const trimmed = message.trim();
  const http = trimmed.match(/\bHTTP\s+(\d{3})\b/i);
  if (http) return http[1];
  if (/CLIENT_IP_NOT_ALLOWED/i.test(trimmed)) return "CLIENT_IP_NOT_ALLOWED";
  if (/429/.test(trimmed)) return "429";
  if (/403/.test(trimmed)) return "403";
  if (/401/.test(trimmed)) return "401";
  const firstLine = trimmed.split("\n")[0]?.slice(0, 120);
  return firstLine || "unknown";
}

export class SyncAuditWriter {
  private readonly buffer: SyncAuditInsert[] = [];

  constructor(
    private readonly supabase: SupabaseClient,
    readonly runId: string,
  ) {}

  queue(row: SyncAuditInsert): void {
    this.buffer.push(row);
  }

  queueRetailerEnvSkip(
    gears: MasterGearRecord[],
    retailer: string,
    missingEnvKey: string,
  ): void {
    for (const gear of gears) {
      this.queue({
        run_id: this.runId,
        gear_id: gear.id,
        slug: gear.slug,
        retailer,
        keywords_tried: [],
        api_status: "skipped",
        api_error_code: `missing_env:${missingEnvKey}`,
        candidates_count: 0,
        best_score: null,
        best_title: null,
        reject_reason: "missing_env",
        outcome: "skipped",
      });
    }
  }

  async flush(): Promise<void> {
    if (this.buffer.length === 0) return;

    const chunks: SyncAuditInsert[][] = [];
    for (let i = 0; i < this.buffer.length; i += FLUSH_SIZE) {
      chunks.push(this.buffer.splice(0, FLUSH_SIZE));
    }

    for (const chunk of chunks) {
      const { error } = await this.supabase.from("sync_audit").insert(chunk);
      if (error) {
        throw new Error(`sync_audit insert failed: ${error.message}`);
      }
    }
  }
}