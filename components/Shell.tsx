"use client";
import { MotionConfig, motion } from "motion/react";
import { ThemeProvider, useTheme } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, createContext } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Bell,
  LibraryBig,
  Settings,
  Sun,
  Moon,
  House,
  Eye,
  Download,
} from "lucide-react";
import { ReturnPrompt } from "./Collection";
import { Toaster } from "sonner";
import { demo } from "@/lib/core";

import { useData, type Notice } from "@/lib/client";
export const Signed = createContext(false);
export default function Shell({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { staleTime: 30000 } } }),
  );
  return (
    <ThemeProvider attribute="class">
      <QueryClientProvider client={client}>
        <MotionConfig reducedMotion="user">
          <Frame>{children}</Frame>
        </MotionConfig>
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
const nav = [
  ["/", "Home", House],
  ["/deals", "Deals", Gamepad2],
  ["/watchlist", "Watchlist", Eye],
  ["/library", "Library", LibraryBig],
  ["/notifications", "Alerts", Bell],
  ["/settings", "Settings", Settings],
] as const;
function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { resolvedTheme, setTheme } = useTheme();
  const [signed, setSigned] = useState(demo);
  const [install, setInstall] = useState<Event & { prompt?: () => void }>();
  const unread = useData<Notice[]>("notifications", signed).data?.filter(
    (n) => !n.is_read,
  ).length;
  useEffect(() => {
    navigator.serviceWorker
      ?.register("/sw.js")
      .catch(() => console.warn("Offline mode unavailable"));
    const offer = (e: Event) => {
      e.preventDefault();
      setInstall(e);
    };
    window.addEventListener("beforeinstallprompt", offer);
    let stop: (() => void) | undefined,
      active = true;
    if (!demo)
      import("@/lib/db/supabase").then(({ browser }) => {
        if (active) {
          const sub = browser().auth.onAuthStateChange((_, s) =>
            setSigned(!!s),
          );
          stop = () => sub.data.subscription.unsubscribe();
        }
      });
    return () => {
      active = false;
      stop?.();
      window.removeEventListener("beforeinstallprompt", offer);
    };
  }, []);
  return (
    <Signed.Provider value={signed}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header>
        <div className="wrap row">
          <Link href="/" className="brand">
            <Gamepad2 size={32} strokeWidth={2.6} />
            FreeGame<span>Alert</span>
          </Link>
          <nav>
            {nav.map(([href, label, I]) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
              >
                <motion.span
                  key={href === "/notifications" ? unread : 0}
                  animate={{
                    rotate:
                      href === "/notifications" && unread
                        ? [0, 16, -16, 9, 0]
                        : 0,
                  }}
                >
                  <I size={17} />
                </motion.span>
                {path === href && (
                  <motion.span className="underline" layoutId="nav" />
                )}
                {label}
                {href === "/notifications" && !!unread && (
                  <i aria-label="Unread alerts" />
                )}
              </Link>
            ))}
          </nav>
          <button
            aria-label="Toggle theme"
            className="theme"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Sun />
            <Moon />
          </button>
          {signed && !demo ? (
            <button
              onClick={async () => {
                await (
                  await import("@/lib/db/supabase")
                )
                  .browser()
                  .auth.signOut();
                location.assign(location.origin + "/");
              }}
            >
              Sign out
            </button>
          ) : (
            <Link className="btn" href="/login">
              {demo ? "Demo" : "Sign in"}
            </Link>
          )}
        </div>
      </header>
      <motion.main
        key={path}
        initial={{ opacity: 0.97 }}
        animate={{ opacity: 1 }}
        id="main"
        className="wrap"
      >
        <ReturnPrompt />
        {children}
      </motion.main>
      <footer className="wrap row">
        <span>© FreeGameAlert</span>
        <Link href="/about">About</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/disclosure">Disclosure</Link>
        <Link href="/terms">Terms</Link>
        {install && (
          <button
            onClick={() => {
              install.prompt?.();
              setInstall(undefined);
            }}
          >
            <Download /> Install
          </button>
        )}
      </footer>
    </Signed.Provider>
  );
}
