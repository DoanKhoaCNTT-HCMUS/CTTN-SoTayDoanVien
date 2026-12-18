import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { formatVnDate } from "@/lib/db";
import { syncKnowledgeBaseFromDisk } from "@/lib/kb-importer";
import { embedPendingChunks } from "@/lib/rag";
import { getDb } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  const result = syncKnowledgeBaseFromDisk(db, { force: true });
  const vectorStats = await embedPendingChunks(db, { force: true, allowRetry: true });

  db.prepare(
    `INSERT INTO audit_logs (actor_name, actor_role, action, target_type, target_label, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    auth.user.full_name,
    auth.user.role,
    "Đồng bộ & Vectorize KB",
    "knowledge_base",
    `Thêm mới ${result.added}, cập nhật ${result.updated}, vectorize ${vectorStats.embedded}/${vectorStats.total} chunks (${vectorStats.model}), bỏ qua PII/nhị phân ${result.skipped}`,
    formatVnDate()
  );

  return NextResponse.json({
    ok: true,
    result,
    vectorStats,
  });
}
