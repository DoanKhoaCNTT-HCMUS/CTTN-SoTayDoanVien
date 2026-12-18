import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getRawDb, plain } from "./db";
import type { PublicUser, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "sotay_session";

const SESSION_SECRET =
  process.env.SESSION_SECRET || "sotay-doanvien-fit-hcmus-2026-dev-secret";

interface DbUserRow {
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

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(userId: number): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() }),
    "utf-8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      uid?: unknown;
    };
    if (typeof parsed.uid === "number" && Number.isInteger(parsed.uid)) {
      return parsed.uid;
    }
    return null;
  } catch {
    return null;
  }
}

export const GUEST_FALLBACK_USER: PublicUser = {
  id: 0,
  email: "an.nguyen@student.hcmus.edu.vn",
  student_id: "24120001",
  full_name: "Nguyễn Văn An",
  branch_name: "Chi đoàn KTTT2024",
  role: "member",
  position_title: "Đoàn viên",
  avatar_url: "/images/avatar-default.png",
  authenticated: false,
};

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;
  const userId = verifySessionToken(rawToken);
  if (!userId) return null;

  const db = getRawDb();
  const row = plain<DbUserRow>(
    db
      .prepare(
        "SELECT id, email, student_id, full_name, branch_name, role, position_title, avatar_url FROM users WHERE id = ?"
      )
      .get(userId)
  );
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    student_id: row.student_id,
    full_name: row.full_name,
    branch_name: row.branch_name,
    role: row.role,
    position_title: row.position_title,
    avatar_url: row.avatar_url,
    authenticated: true,
  };
}

export async function setSessionCookie(userId: number): Promise<void> {
  const cookieStore = await cookies();
  const token = signSessionToken(userId);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireAdmin(): Promise<
  { ok: true; user: PublicUser } | { ok: false; status: number; error: string }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: "Vui lòng đăng nhập tài khoản Ban Điều hành để thực hiện thao tác quản trị.",
    };
  }
  if (user.role !== "admin") {
    return {
      ok: false,
      status: 403,
      error: "Tài khoản hiện tại không có quyền Ban Điều hành quản trị.",
    };
  }
  return { ok: true, user };
}

export async function requireOfficerOrAdmin(): Promise<
  { ok: true; user: PublicUser } | { ok: false; status: number; error: string }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: "Vui lòng đăng nhập tài khoản Cán bộ Đoàn hoặc Ban Điều hành.",
    };
  }
  if (user.role !== "admin" && user.role !== "branch_officer") {
    return {
      ok: false,
      status: 403,
      error: "Chỉ Cán bộ Chi đoàn hoặc Ban Điều hành mới được phép phản hồi phiếu.",
    };
  }
  return { ok: true, user };
}
