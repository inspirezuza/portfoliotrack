import { and, gte, inArray, sql } from "drizzle-orm";
import { db } from "./runtime-core";
import { historicalPrices, intradayPrices } from "./schema";
import type { DailyPrice, IntradayBar } from "./price-columns";

type Block = {
  instrumentId: number;
  currency: string;
  detail: string;
  prefix: string;
  digest: string;
  payload: string | null;
};

// Only public price points live here, never transactions or user metadata.
// Keep the compressed JSON text rather than thousands of JS objects.
export class PriceBlockCache {
  private readonly blocks = new Map<string, string>();
  private size = 0;

  constructor(
    private readonly limit = 4_000_000,
    private readonly maxEntries = 512,
  ) {}

  snapshot() {
    // Hold the advertised entries until this query completes, even if another
    // concurrent request evicts one before the database responds.
    return new Map(this.blocks);
  }

  read(block: Pick<Block, "digest" | "payload">, known: Map<string, string>) {
    const payload = block.payload ?? known.get(block.digest);
    if (payload == null) throw new Error("Missing market price block");
    const points = JSON.parse(payload) as [string, number][];
    const previous = this.blocks.get(block.digest);
    if (previous != null) {
      this.blocks.delete(block.digest);
      this.size -= previous.length;
    }
    if (payload.length <= this.limit) {
      this.blocks.set(block.digest, payload);
      this.size += payload.length;
      while (this.size > this.limit || this.blocks.size > this.maxEntries) {
        const oldest = this.blocks.keys().next().value!;
        this.size -= this.blocks.get(oldest)!.length;
        this.blocks.delete(oldest);
      }
    }
    return points;
  }
}

const prices = new PriceBlockCache();

// One round trip even on a cold worker. Group daily bars by year and intraday
// bars by month. Keep the exact timestamp suffix and price, sharing the prefix
// and metadata once per group. Compare actual values inside the same statement
// so backfills, deletions and same-date corrections cannot yield stale points.
async function readBlocks(ids: number[], intraday: boolean, since?: string) {
  const known = prices.snapshot();
  if (!ids.length) return { blocks: [], known };
  const table = intraday ? intradayPrices : historicalPrices;
  const date = intraday ? intradayPrices.observedAt : historicalPrices.priceDate;
  const detail = intraday ? intradayPrices.interval : historicalPrices.source;
  const prefixLength = intraday ? sql`7` : sql`4`;
  const filter = and(inArray(table.instrumentId, ids), since ? gte(date, since) : undefined);
  const hashes = Array.from(known.keys()).join(",");
  const result = await db.execute(sql`
    WITH batches AS (
      SELECT ${table.instrumentId} AS "instrumentId", ${table.currency} AS currency,
        ${detail} AS detail, left(${date}, ${prefixLength}) AS prefix,
        json_agg(json_build_array(substr(${date}, ${prefixLength} + 1), ${table.close})
          ORDER BY ${date})::text AS payload
      FROM ${table}
      WHERE ${filter}
      GROUP BY 1, 2, 3, 4
    ), tagged AS MATERIALIZED (
      SELECT *, encode(sha256(convert_to(payload, 'UTF8')), 'hex') AS digest FROM batches
    )
    SELECT "instrumentId", currency, detail, prefix, digest,
      CASE WHEN digest = ANY(string_to_array(${hashes}, ',')) THEN NULL ELSE payload END AS payload
    FROM tagged ORDER BY "instrumentId", prefix, detail
  `);
  const blocks = (Array.isArray(result) ? result : result.rows) as Block[];
  return { blocks, known };
}

export async function loadDailyPrices(ids: number[]): Promise<(DailyPrice & { source: string })[]> {
  const { blocks, known } = await readBlocks(ids, false);
  return blocks.flatMap((block) =>
    prices.read(block, known).map(([suffix, close]) => ({
      instrumentId: block.instrumentId,
      currency: block.currency,
      source: block.detail,
      priceDate: block.prefix + suffix,
      close,
    })),
  );
}

export async function loadIntradayPrices(ids: number[], since?: string): Promise<IntradayBar[]> {
  const { blocks, known } = await readBlocks(ids, true, since);
  return blocks.flatMap((block) =>
    prices.read(block, known).map(([suffix, close]) => ({
      instrumentId: block.instrumentId,
      currency: block.currency,
      interval: block.detail,
      observedAt: block.prefix + suffix,
      close,
    })),
  );
}
