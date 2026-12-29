import type { APIContext } from "astro";
import { getCategory, getPublishedPosts } from "../../../utils/content/posts";
import { buildRssResponse } from "../../../utils/content/rss";
import { rssConfig, site } from "../../../config";

export async function getStaticPaths() {
  const posts = await getPublishedPosts();
  const names = [...new Set(posts.map(getCategory))];
  return names.map((name) => ({ params: { name }, props: { name } }));
}

export async function GET(context: APIContext) {
  const name = String(context.props.name ?? "");
  const posts = (await getPublishedPosts()).filter((post) => getCategory(post) === name);
  return buildRssResponse({
    context,
    title: `${site.name} · 分类：${name}`,
    description: `分类「${name}」下的文章订阅源。`,
    posts,
    fullText: rssConfig.fullText,
  });
}
