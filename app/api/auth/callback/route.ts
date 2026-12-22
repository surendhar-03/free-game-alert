import { server, admin } from "@/lib/db/server";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const url = process.env.NEXT_PUBLIC_APP_URL || req.url;
  if (code && process.env.NEXT_PUBLIC_DEMO !== "true") {
    const db = await server();
    const { data: session, error } = await db.auth.exchangeCodeForSession(code);
    if (!error && session.user) {
      const { data } = await admin()
        .from("profiles")
        .upsert(
          { user_id: session.user.id, last_login_at: new Date().toISOString() },
          { onConflict: "user_id" },
        )
        .select("onboarded_at")
        .single()
        .throwOnError();
      return NextResponse.redirect(
        new URL(data?.onboarded_at ? "/deals" : "/onboarding", url),
      );
    }
  }
  return NextResponse.redirect(new URL("/login?error=auth", url));
}
