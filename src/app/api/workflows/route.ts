import { NextResponse } from "next/server";
import { getDb } from "@/lib/seed";
import { getAllFormTemplates, getAllOfficers, getHydratedWorkflows } from "@/lib/workflows";

export async function GET() {
  const db = getDb();
  return NextResponse.json({
    workflows: getHydratedWorkflows(db),
    templates: getAllFormTemplates(db),
    officers: getAllOfficers(),
  });
}
