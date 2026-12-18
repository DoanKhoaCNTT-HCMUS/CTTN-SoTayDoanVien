import { NextResponse } from "next/server";
import { getActiveAiConfig } from "@/lib/rag";
import { getDb } from "@/lib/seed";

export async function GET() {
  const db = getDb();
  return NextResponse.json(getActiveAiConfig(db));
}
