import { NextResponse } from "next/server";
import { getDb } from "@/lib/seed";
import type { DashboardStats } from "@/lib/types";

export async function GET() {
  const db = getDb();

  const approvedDocuments = (
    db
      .prepare("SELECT COUNT(*) AS cnt FROM documents WHERE status = 'approved'")
      .get() as { cnt: number }
  ).cnt;

  const totalDocuments = (
    db.prepare("SELECT COUNT(*) AS cnt FROM documents").get() as { cnt: number }
  ).cnt;

  const pendingDocuments = (
    db
      .prepare("SELECT COUNT(*) AS cnt FROM documents WHERE status != 'approved'")
      .get() as { cnt: number }
  ).cnt;

  const answeredQuestions = (
    db
      .prepare("SELECT COUNT(*) AS cnt FROM chat_messages WHERE role = 'assistant'")
      .get() as { cnt: number }
  ).cnt;

  const verifiedCount = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM chat_messages WHERE role = 'assistant' AND status = 'verified'"
      )
      .get() as { cnt: number }
  ).cnt;

  const feedbackTotal = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM chat_messages WHERE role = 'assistant' AND feedback IS NOT NULL"
      )
      .get() as { cnt: number }
  ).cnt;

  const feedbackUp = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM chat_messages WHERE role = 'assistant' AND feedback = 'up'"
      )
      .get() as { cnt: number }
  ).cnt;

  const openTickets = (
    db
      .prepare("SELECT COUNT(*) AS cnt FROM tickets WHERE status != 'Đã phản hồi'")
      .get() as { cnt: number }
  ).cnt;

  const totalTickets = (
    db.prepare("SELECT COUNT(*) AS cnt FROM tickets").get() as { cnt: number }
  ).cnt;

  const redAddressesCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM red_addresses").get() as { cnt: number }
  ).cnt;

  const citationAccuracy =
    answeredQuestions > 0 ? Math.round((verifiedCount / answeredQuestions) * 100) : 98;
  const satisfactionRate =
    feedbackTotal > 0 ? Number(((feedbackUp / feedbackTotal) * 100).toFixed(1)) : 96.4;

  const stats: DashboardStats = {
    approvedDocuments,
    totalDocuments,
    pendingDocuments,
    answeredQuestions,
    citationAccuracy,
    activeBranches: 18,
    satisfactionRate,
    openTickets,
    totalTickets,
    redAddressesCount,
  };

  return NextResponse.json(stats);
}
