import { SITE } from "@/lib/site-content";
import { getFeedPosts } from "@/server/services/blog.service";

export const dynamic = "force-dynamic";

function xml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** RSS ۲٫۰ آخرین مقاله‌ها (چکیده؛ متن کامل فقط در سایت) */
export async function GET() {
  const posts = await getFeedPosts();
  const url = (path: string) => new URL(path, SITE.url).toString();
  const items = posts
    .map(
      (post) => `    <item>
      <title>${xml(post.title)}</title>
      <link>${xml(url(`/blog/${post.slug}`))}</link>
      <guid isPermaLink="true">${xml(url(`/blog/${post.slug}`))}</guid>
      <pubDate>${post.publishedAt.toUTCString()}</pubDate>${
        post.category
          ? `\n      <category>${xml(post.category.name)}</category>`
          : ""
      }${
        post.excerpt
          ? `\n      <description>${xml(post.excerpt)}</description>`
          : ""
      }
    </item>`,
    )
    .join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${xml(`وبلاگ ${SITE.name}`)}</title>
    <link>${xml(url("/blog"))}</link>
    <description>${xml(SITE.description)}</description>
    <language>fa-IR</language>
${items}
  </channel>
</rss>
`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
