"use client";
import { demo } from "@/lib/core";
import { browser } from "@/lib/db/supabase";
import { toast } from "sonner";
import Link from "next/link";
import { useEffect } from "react";
export default function Login() {
  useEffect(() => {
    if (location.search.includes("error="))
      toast.error("Sign-in failed. Request a fresh link.");
  }, []);
  async function login(email?: string) {
    const auth = browser().auth,
      url = location.origin + "/api/auth/callback";
    const { error } = email
      ? await auth.signInWithOtp({ email, options: { emailRedirectTo: url } })
      : await auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: url },
        });
    if (error) toast.error(error.message);
    else if (email) toast.success("Open the magic link in this browser.");
  }
  return (
    <section className="panel">
      <h1>{demo ? "Explore the demo" : "Sign in or create an account"}</h1>
      {demo ? (
        <>
          <p>
            No account required. Try onboarding, compare deals and explore
            alerts locally.
          </p>
          <Link className="primary" href="/onboarding">
            Enter demo
          </Link>
        </>
      ) : (
        <>
          <p>
            New here? Your first sign-in creates your account and opens a quick
            guide.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              login(String(new FormData(e.currentTarget).get("email")));
            }}
          >
            <label>
              Email
              <input required type="email" name="email" />
            </label>
            <button className="primary">Send magic link</button>
          </form>
          {process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true" && (
            <button onClick={() => login()}>Continue with Google</button>
          )}
        </>
      )}
    </section>
  );
}
