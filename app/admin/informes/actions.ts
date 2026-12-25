"use server";

import { requireAdmin } from "@/lib/auth";
import { recentChanges } from "@/lib/reports";

export async function listChanges(app: string, version: number) {
  await requireAdmin();
  try {
    return await recentChanges(app, version);
  } catch {
    return null;
  }
}
