import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain, plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getDefaultChecklistForWorkflow } from "@/lib/workflows";
import type { BranchChecklistItem } from "@/lib/types";

export async function GET(req: NextRequest) {
  const db = getDb();
  const branch = req.nextUrl.searchParams.get("branch") ?? "Chi đoàn KTTT2024";
  const workflow = req.nextUrl.searchParams.get("workflow") ?? "dai-hoi-chi-doan";

  let items = plainAll<BranchChecklistItem>(
    db
      .prepare(
        "SELECT * FROM branch_checklist_items WHERE branch_name = ? AND workflow_key = ? ORDER BY sort_order ASC, id ASC"
      )
      .all(branch, workflow)
  );

  if (items.length === 0) {
    const defaults = getDefaultChecklistForWorkflow(workflow);
    const now = formatVnDate();
    const insertStmt = db.prepare(
      `INSERT INTO branch_checklist_items (branch_name, workflow_key, title, is_completed, sort_order, updated_at)
       VALUES (?, ?, ?, 0, ?, ?)`
    );
    defaults.forEach((title, idx) => {
      insertStmt.run(branch, workflow, title, idx + 1, now);
    });
    items = plainAll<BranchChecklistItem>(
      db
        .prepare(
          "SELECT * FROM branch_checklist_items WHERE branch_name = ? AND workflow_key = ? ORDER BY sort_order ASC, id ASC"
        )
        .all(branch, workflow)
    );
  }

  return NextResponse.json({ items, branch, workflow });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id?: number; is_completed?: boolean };
    const itemId = Number(body.id);
    if (!Number.isInteger(itemId)) {
      return NextResponse.json({ error: "Mã đầu việc không hợp lệ." }, { status: 400 });
    }

    const db = getDb();
    const existing = plain<BranchChecklistItem>(
      db.prepare("SELECT * FROM branch_checklist_items WHERE id = ?").get(itemId)
    );
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy đầu việc." }, { status: 404 });
    }

    const nextVal =
      body.is_completed !== undefined
        ? body.is_completed
          ? 1
          : 0
        : existing.is_completed === 1
          ? 0
          : 1;

    db.prepare(
      "UPDATE branch_checklist_items SET is_completed = ?, updated_at = ? WHERE id = ?"
    ).run(nextVal, formatVnDate(), itemId);

    const updated = plain<BranchChecklistItem>(
      db.prepare("SELECT * FROM branch_checklist_items WHERE id = ?").get(itemId)
    );
    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật tiến độ đầu việc." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      branch_name?: string;
      workflow_key?: string;
    };
    const title = (body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Vui lòng nhập tên đầu việc." }, { status: 400 });
    }

    const db = getDb();
    const branch = (body.branch_name ?? "Chi đoàn KTTT2024").trim();
    const workflow = (body.workflow_key ?? "dai-hoi-chi-doan").trim();
    const maxOrder = (
      db
        .prepare(
          "SELECT COALESCE(MAX(sort_order), 0) AS m FROM branch_checklist_items WHERE branch_name = ? AND workflow_key = ?"
        )
        .get(branch, workflow) as { m: number }
    ).m;

    const res = db
      .prepare(
        `INSERT INTO branch_checklist_items (branch_name, workflow_key, title, is_completed, sort_order, updated_at)
         VALUES (?, ?, ?, 0, ?, ?)`
      )
      .run(branch, workflow, title, maxOrder + 1, formatVnDate());

    const created = plain<BranchChecklistItem>(
      db
        .prepare("SELECT * FROM branch_checklist_items WHERE id = ?")
        .get(Number(res.lastInsertRowid))
    );
    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể thêm đầu việc mới." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id") ?? "");
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Mã đầu việc không hợp lệ." }, { status: 400 });
  }
  const db = getDb();
  db.prepare("DELETE FROM branch_checklist_items WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
