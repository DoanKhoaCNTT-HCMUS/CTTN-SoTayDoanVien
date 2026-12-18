import { NextRequest, NextResponse } from "next/server";
import { plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { normalizeVietnamese } from "@/lib/rag";
import type { RedAddressRecord, RedAddressTripRecord } from "@/lib/types";

export async function GET(req: NextRequest) {
  const db = getDb();
  const sp = req.nextUrl.searchParams;
  const badge = (sp.get("badge") ?? "all").trim();
  const q = (sp.get("q") ?? "").trim();

  let places = plainAll<RedAddressRecord>(
    db.prepare("SELECT * FROM red_addresses ORDER BY id ASC").all()
  );

  if (badge && badge !== "all") {
    places = places.filter((p) => p.badge === badge);
  }
  if (q) {
    const qNorm = normalizeVietnamese(q);
    places = places.filter((p) =>
      normalizeVietnamese(`${p.name} ${p.district} ${p.summary} ${p.address}`).includes(qNorm)
    );
  }

  const trips = plainAll<RedAddressTripRecord>(
    db
      .prepare(
        `SELECT t.*, r.name AS address_name
         FROM red_address_trips t
         INNER JOIN red_addresses r ON r.id = t.address_id
         ORDER BY t.id DESC LIMIT 20`
      )
      .all()
  );

  return NextResponse.json({ places, trips });
}
