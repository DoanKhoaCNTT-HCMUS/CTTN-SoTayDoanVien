import { NextRequest, NextResponse } from "next/server";
import { plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

interface UserLoginRow {
  id: number;
  email: string;
  student_id: string;
  full_name: string;
  branch_name: string;
  role: UserRole;
  position_title: string;
  password_hash: string;
  avatar_url: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ email và mật khẩu." },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = plain<UserLoginRow>(
      db.prepare("SELECT * FROM users WHERE lower(email) = ?").get(email)
    );

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    await setSessionCookie(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        student_id: user.student_id,
        full_name: user.full_name,
        branch_name: user.branch_name,
        role: user.role,
        position_title: user.position_title,
        avatar_url: user.avatar_url,
        authenticated: true,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể xử lý yêu cầu đăng nhập." },
      { status: 500 }
    );
  }
}
