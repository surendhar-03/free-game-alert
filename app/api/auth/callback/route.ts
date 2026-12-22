import { server } from "@/lib/db/server";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const url = process.env.NEXT_PUBLIC_APP_URL || req.url;
  if (code && process.env.NEXT_PUBLIC_DEMO !== "true") {
    const db = await server();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await db
        .from("user_settings")
        .select("user_id")
        .maybeSingle();
      return NextResponse.redirect(
        new URL(data ? "/games" : "/onboarding", url),
      );
    }
  }
  return NextResponse.redirect(new URL("/login?error=auth", url));
}
