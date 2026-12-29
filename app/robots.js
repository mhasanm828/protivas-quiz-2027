export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/team", "/api/"] },
    sitemap: "https://protivas.nubd.site/sitemap.xml" };
}
