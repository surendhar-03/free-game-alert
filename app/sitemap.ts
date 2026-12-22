export default function sitemap() {
  return [
    "",
    "games",
    "deals",
    "platform/steam",
    "platform/gog",
    "platform/epic",
    "disclosure",
    "about",
    "privacy",
    "terms",
  ].map((path) => ({
    url: process.env.NEXT_PUBLIC_APP_URL + "/" + path,
  }));
}
