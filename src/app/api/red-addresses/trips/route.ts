import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import type { RedAddressTripRecord } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      address_id?: number;
      branch_name?: string;
      contact_name?: string;
      contact_email?: string;
      planned_date?: string;
      participant_count?: number;
      note?: string;
    };

    const addressId = Number(body.address_id);
    const branchName = (body.branch_name ?? "").trim();
    const contactName = (body.contact_name ?? "").trim();
    const contactEmail = (body.contact_email ?? "").trim();
    const plannedDate = (body.planned_date ?? "").trim();
    const participantCount = Math.max(1, Number(body.participant_count ?? 30));
    const note = (body.note ?? "").trim();

    if (!Number.isInteger(addressId) || !branchName || !contactName || !plannedDate) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ Chi đoàn, người phụ trách và ngày dự kiến." },
        { status: 400 }
      );
    }

    const db = getDb();
    const place = db
      .prepare("SELECT id, name FROM red_addresses WHERE id = ?")
      .get(addressId) as { id: number; name: string } | undefined;
    if (!place) {
      return NextResponse.json({ error: "Không tìm thấy Địa chỉ đỏ." }, { status: 404 });
    }

    const res = db
      .prepare(
        `INSERT INTO red_address_trips (
          address_id, branch_name, contact_name, contact_email,
          planned_date, participant_count, note, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        addressId,
        branchName,
        contactName,
        contactEmail || "an.nguyen@student.hcmus.edu.vn",
        plannedDate,
        participantCount,
        note,
        formatVnDate()
      );

    db.prepare("UPDATE red_addresses SET visit_count = visit_count + 1 WHERE id = ?").run(
      addressId
    );

    const created = plain<RedAddressTripRecord>(
      db
        .prepare(
          `SELECT t.*, r.name AS address_name
           FROM red_address_trips t
           INNER JOIN red_addresses r ON r.id = t.address_id
           WHERE t.id = ?`
        )
        .get(Number(res.lastInsertRowid))
    );

    return NextResponse.json({ trip: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể đăng ký hành trình về nguồn." },
      { status: 500 }
    );
  }
}
