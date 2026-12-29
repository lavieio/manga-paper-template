import type { APIContext } from "astro";
import { getPublishedPosts } from "../utils/content/posts";
import { buildRssResponse } from "../utils/content/rss";
import { rssConfig, site } from "../config";

/** RSS 2.0：默认摘要用 frontmatter description；可配 rss.fullText 开启全文；私密文章缺席 */
export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  return buildRssResponse({
    context,
    title: site.name,
    description: site.tagline,
    posts,
    fullText: rssConfig.fullText,
  });
}
