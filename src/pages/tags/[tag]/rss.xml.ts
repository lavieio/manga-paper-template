import type { APIContext } from "astro";
import { getPublishedPosts } from "../../../utils/content/posts";
import { buildRssResponse } from "../../../utils/content/rss";
import { rssConfig, site } from "../../../config";

export async function getStaticPaths() {
  const posts = await getPublishedPosts();
  const tags = [...new Set(posts.flatMap((post) => post.data.tags))];
  return tags.map((tag) => ({ params: { tag }, props: { tag } }));
}

export async function GET(context: APIContext) {
  const tag = String(context.props.tag ?? "");
  const posts = (await getPublishedPosts()).filter((post) => post.data.tags.includes(tag));
  return buildRssResponse({
    context,
    title: `${site.name} · 标签：${tag}`,
    description: `标签「${tag}」下的文章订阅源。`,
    posts,
    fullText: rssConfig.fullText,
  });
}
