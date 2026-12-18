import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/seed";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      student_id?: string;
      full_name?: string;
      branch_name?: string;
      password?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const studentId = (body.student_id ?? "").trim();
    const fullName = (body.full_name ?? "").trim();
    const branchName = (body.branch_name ?? "Chi đoàn KTTT2024").trim();
    const password = body.password ?? "";

    if (!email || !fullName || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE lower(email) = ?")
      .get(email);
    if (existing) {
      return NextResponse.json(
        { error: "Email này đã được đăng ký tài khoản." },
        { status: 409 }
      );
    }

    const res = db
      .prepare(
        `INSERT INTO users (email, student_id, full_name, branch_name, role, position_title, password_hash, avatar_url)
         VALUES (?, ?, ?, ?, 'member', 'Đoàn viên', ?, '/images/avatar-default.png')`
      )
      .run(
        email,
        studentId || "24129999",
        fullName,
        branchName,
        hashPassword(password)
      );

    const newId = Number(res.lastInsertRowid);
    await setSessionCookie(newId);

    return NextResponse.json(
      {
        user: {
          id: newId,
          email,
          student_id: studentId || "24129999",
          full_name: fullName,
          branch_name: branchName,
          role: "member",
          position_title: "Đoàn viên",
          avatar_url: "/images/avatar-default.png",
          authenticated: true,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Đăng ký tài khoản thất bại." },
      { status: 500 }
    );
  }
}
