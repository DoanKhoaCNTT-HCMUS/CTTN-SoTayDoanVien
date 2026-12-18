import { NextResponse } from "next/server";
import { plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import type { AuditLogRecord, HandbookDocument, TicketRecord } from "@/lib/types";

const EXECUTIVE_BOARD = [
  {
    stt: 1,
    fullName: "Lương Trung Kiên",
    currentRole: "Bí thư",
    projectRole: "Trưởng ban",
  },
  {
    stt: 2,
    fullName: "Văn Quốc Thịnh",
    currentRole: "Phó Bí thư",
    projectRole: "Phó ban",
  },
  {
    stt: 3,
    fullName: "Nguyễn Thị Diễm Thúy",
    currentRole: "Uỷ viên BTV",
    projectRole: "Thành viên",
  },
  {
    stt: 4,
    fullName: "Nguyễn Xuân Huy",
    currentRole: "Uỷ viên BTV",
    projectRole: "Thành viên",
  },
  {
    stt: 5,
    fullName: "Nguyễn Đoàn Như Ý",
    currentRole: "Uỷ viên BTV",
    projectRole: "Thành viên",
  },
];

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  const documents = plainAll<HandbookDocument>(
    db.prepare("SELECT * FROM documents ORDER BY id DESC").all()
  );
  const tickets = plainAll<TicketRecord>(
    db.prepare("SELECT * FROM tickets ORDER BY id DESC").all()
  );
  const auditLogs = plainAll<AuditLogRecord>(
    db.prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 20").all()
  );

  return NextResponse.json({
    documents,
    tickets,
    auditLogs,
    executiveBoard: EXECUTIVE_BOARD,
  });
}
