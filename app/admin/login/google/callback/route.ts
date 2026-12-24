import { NextRequest, NextResponse } from "next/server";
import { authorize, flowCookie, flowOptions } from "@/lib/google";
import { googleConfig } from "@/lib/google-config";
import { setSessionCookie } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) return new Response(null, { status: 404 });
  let allowed = false;
  try {
    allowed = await authorize(
      config,
      request.nextUrl.searchParams,
      request.cookies.get(flowCookie)?.value ?? "",
    );
    if (allowed) await setSessionCookie("google");
  } catch {
    // Tokens and provider errors must not appear in logs or redirects.
    allowed = false;
  }
  const response = NextResponse.redirect(
    config.origin + (allowed ? "/admin" : "/admin/login?error=google"),
    303,
  );
  response.cookies.set(flowCookie, "", {
    ...flowOptions,
    expires: new Date(0),
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
