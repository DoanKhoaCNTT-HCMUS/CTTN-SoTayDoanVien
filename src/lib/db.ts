import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

export const IS_VERCEL = process.env.VERCEL === "1" || process.env.VERCEL === "true";

export interface SqliteStatement {
  run: (...params: unknown[]) => { lastInsertRowid: number | bigint; changes: number };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

export interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

declare global {
  var __sotayDb: SqliteDatabase | undefined;
  var __sotaySeeded: boolean | undefined;
}

export function getDataDir(): string {
  const dir = IS_VERCEL
    ? path.join(os.tmpdir(), "sotay-data")
    : path.join(process.cwd(), "data");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getUploadsDir(): string {
  const dir = path.join(getDataDir(), "uploads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getKnowledgeBaseDir(): string {
  const custom = process.env.KNOWLEDGE_BASE_DIR?.trim();
  if (custom) {
    return path.resolve(custom);
  }
  if (!IS_VERCEL) {
    const parentKb = path.resolve(process.cwd(), "..", "knowledge-base");
    if (fs.existsSync(parentKb)) {
      return parentKb;
    }
  }
  return path.join(process.cwd(), "kb-assets");
}

export function getModelsDir(): string {
  const dir = path.join(getDataDir(), "models");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function migrateDocumentsSchema(db: SqliteDatabase): void {
  const columns = db.prepare("PRAGMA table_info(documents)").all() as Array<{ name: string }>;
  const existing = new Set(columns.map((c) => c.name));
  if (!existing.has("source_file")) {
    db.exec("ALTER TABLE documents ADD COLUMN source_file TEXT");
  }
  if (!existing.has("source_mtime")) {
    db.exec("ALTER TABLE documents ADD COLUMN source_mtime INTEGER");
  }
}

function migrateDocumentChunksSchema(db: SqliteDatabase): void {
  const columns = db.prepare("PRAGMA table_info(document_chunks)").all() as Array<{ name: string }>;
  const existing = new Set(columns.map((c) => c.name));
  if (!existing.has("embedding")) {
    db.exec("ALTER TABLE document_chunks ADD COLUMN embedding BLOB");
  }
  if (!existing.has("embedding_model")) {
    db.exec("ALTER TABLE document_chunks ADD COLUMN embedding_model TEXT");
  }
}

function migrateChatMessagesSchema(db: SqliteDatabase): void {
  const columns = db.prepare("PRAGMA table_info(chat_messages)").all() as Array<{ name: string }>;
  const existing = new Set(columns.map((c) => c.name));
  if (!existing.has("workflow_json")) {
    db.exec("ALTER TABLE chat_messages ADD COLUMN workflow_json TEXT");
  }
}

export function plain<T>(row: Record<string, unknown> | undefined): T | undefined {
  if (!row) return undefined;
  return { ...row } as T;
}

export function plainAll<T>(rows: Record<string, unknown>[]): T[] {
  return rows.map((r) => ({ ...r }) as T);
}

export function getRawDb(): SqliteDatabase {
  if (globalThis.__sotayDb) {
    return globalThis.__sotayDb;
  }

  const dbPath = path.join(getDataDir(), "sotay.db");
  // Tải built-in module node:sqlite an toàn cho cả ESM và CJS trên Serverless/Node
  let sqlite: { DatabaseSync: new (filename: string) => SqliteDatabase };
  try {
    const req = createRequire(import.meta.url);
    sqlite = req("node:sqlite") as {
      DatabaseSync: new (filename: string) => SqliteDatabase;
    };
  } catch {
    const nodeRequire = eval("require") as NodeRequire;
    sqlite = nodeRequire("node:sqlite") as {
      DatabaseSync: new (filename: string) => SqliteDatabase;
    };
  }

  const db = new sqlite.DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    // Một số filesystem tạm (/tmp) có thể không bật WAL
  }
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      student_id TEXT NOT NULL,
      full_name TEXT NOT NULL,
      branch_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('member', 'branch_officer', 'admin')),
      position_title TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      avatar_url TEXT NOT NULL DEFAULT '/images/avatar-default.png',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      issuer TEXT NOT NULL,
      issued_date TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('approved', 'pending', 'draft')),
      rag_indexed INTEGER NOT NULL DEFAULT 0,
      file_size TEXT NOT NULL DEFAULT '420 KB',
      download_count INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      approved_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS document_chunks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      section_label TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      content TEXT NOT NULL,
      normalized_text TEXT NOT NULL,
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      status TEXT,
      citations_json TEXT NOT NULL DEFAULT '[]',
      followups_json TEXT NOT NULL DEFAULT '[]',
      feedback TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      sender_name TEXT NOT NULL,
      sender_branch TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      attachment_name TEXT,
      attachment_path TEXT,
      status TEXT NOT NULL DEFAULT 'Chờ tiếp nhận',
      admin_reply TEXT,
      replied_by TEXT,
      replied_at TEXT,
      promoted_doc_id INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS branch_checklist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_name TEXT NOT NULL,
      workflow_key TEXT NOT NULL,
      title TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS red_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      badge TEXT NOT NULL,
      district TEXT NOT NULL,
      address TEXT NOT NULL,
      distance_km REAL NOT NULL,
      summary TEXT NOT NULL,
      history_detail TEXT NOT NULL,
      ticket_info TEXT NOT NULL,
      opening_hours TEXT NOT NULL,
      suggested_activity TEXT NOT NULL,
      image_url TEXT NOT NULL,
      visit_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS red_address_trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      address_id INTEGER NOT NULL,
      branch_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      planned_date TEXT NOT NULL,
      participant_count INTEGER NOT NULL DEFAULT 30,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (address_id) REFERENCES red_addresses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_label TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  migrateDocumentsSchema(db);
  migrateDocumentChunksSchema(db);
  migrateChatMessagesSchema(db);

  globalThis.__sotayDb = db;
  return db;
}

export function formatVnDate(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
