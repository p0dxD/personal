// Server-only configuration. Never infer the callback from the Host header.
export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const email = process.env.GOOGLE_ADMIN_EMAIL?.trim().toLowerCase();
  const subject = process.env.GOOGLE_ADMIN_SUB?.trim();
  const origin = process.env.PODOI_ORIGIN;
  if (!clientId || !secret || !email || !origin) return null;
  try {
    const base = new URL(origin);
    if (base.protocol !== "https:" || base.origin !== origin) return null;
    return {
      clientId,
      secret,
      email,
      subject,
      origin,
      callback: origin + "/admin/login/google/callback",
    };
  } catch {
    return null;
  }
}

export function passwordEnabled() {
  return process.env.ADMIN_GOOGLE_ONLY !== "true";
}
