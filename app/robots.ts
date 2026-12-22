export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/settings",
        "/notifications",
        "/library",
        "/onboarding",
      ],
    },
    sitemap: process.env.NEXT_PUBLIC_APP_URL + "/sitemap.xml",
  };
}
