import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/manrope/index.css";
import "./globals.css";
import Shell from "@/components/Shell";
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: "FreeGameAlert — PC game deals and giveaways",
  description:
    "Compare PC game prices and giveaways and get alerts before offers end.",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png" },
  openGraph: { images: ["/hero.webp"] },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Shell>{children}</Shell>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "FreeGameAlert",
              applicationCategory: "GameApplication",
              operatingSystem: "Web",
            }),
          }}
        />
      </body>
    </html>
  );
}
