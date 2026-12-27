"use server";

import { requireAdmin } from "@/lib/auth";
import { reportChanges } from "@/lib/reports";

export async function listChanges(app: string, version: number | string) {
  await requireAdmin();
  try {
    return await reportChanges(app, version);
  } catch {
    return null;
  }
}
