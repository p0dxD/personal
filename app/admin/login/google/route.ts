import { NextResponse } from "next/server";
import { googleConfig } from "@/lib/google-config";
import { begin, flowCookie, flowOptions } from "@/lib/google";

export async function GET() {
  const config = googleConfig();
  if (!config) return new Response(null, { status: 404 });
  const { url, flow } = begin(config);
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(flowCookie, flow, { ...flowOptions, maxAge: 600 });
  return response;
}
