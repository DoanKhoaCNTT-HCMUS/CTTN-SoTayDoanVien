import fs from "node:fs";
import { NextResponse } from "next/server";
import { IS_VERCEL, getKnowledgeBaseDir } from "@/lib/db";
import { getActiveAiConfig } from "@/lib/rag";
import { getDb } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  return NextResponse.json({
    ...getActiveAiConfig(db),
    nodeVersion: process.version,
    isVercel: IS_VERCEL,
    kbExists: fs.existsSync(getKnowledgeBaseDir()),
  });
}
