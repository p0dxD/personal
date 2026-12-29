import "server-only";
import { createHmac } from "node:crypto";
import { requireAdmin } from "./auth";

// A distinct key for each editing context. Never persist it in browser storage.
export async function recoveryKey(scope: string) {
  await requireAdmin();
  return createHmac("sha256", process.env.SESSION_SECRET!)
    .update(
      JSON.stringify([
        "podoi:local-recovery:v1",
        process.env.GOOGLE_ADMIN_EMAIL?.trim().toLowerCase(),
        process.env.GOOGLE_ADMIN_SUB,
        scope,
      ]),
    )
    .digest("base64url");
}
