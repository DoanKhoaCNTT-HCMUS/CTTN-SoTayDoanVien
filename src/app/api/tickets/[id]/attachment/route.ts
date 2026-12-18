import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getUploadsDir, plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import type { TicketRecord } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ticketId = Number(id);
  if (!Number.isInteger(ticketId)) {
    return NextResponse.json({ error: "Mã phiếu không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const ticket = plain<TicketRecord>(
    db.prepare("SELECT * FROM tickets WHERE id = ?").get(ticketId)
  );
  if (!ticket || !ticket.attachment_path || !ticket.attachment_name) {
    return NextResponse.json({ error: "Không tìm thấy tệp đính kèm." }, { status: 404 });
  }

  const safeBasename = path.basename(ticket.attachment_path);
  const fullPath = path.join(getUploadsDir(), safeBasename);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Tệp không còn tồn tại trên máy chủ." }, { status: 404 });
  }

  const fileBuf = fs.readFileSync(fullPath);
  return new NextResponse(fileBuf, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(ticket.attachment_name)}"`,
    },
  });
}
