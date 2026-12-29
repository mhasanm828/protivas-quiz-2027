export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/team", "/api/"] },
    sitemap: "https://protivas-quiz-2027.vercel.app/sitemap.xml" };
}
