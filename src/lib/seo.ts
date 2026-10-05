export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} — Sahar Jaane` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Sahar Jaane` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
