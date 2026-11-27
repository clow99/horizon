export default function sitemap() {
  const base = "https://horizon-tasks.com";
  return ["", "/features", "/templates", "/docs", "/support", "/privacy", "/terms", "/changelog"].map(path => ({ url: `${base}${path}`, changeFrequency: "monthly", priority: path === "" ? 1 : 0.6 }));
}
