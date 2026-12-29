import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { render } from "astro:content";
import { createContentContainer } from "./container";
import { site } from "../../config";
import { toRssLanguage } from "../site/locale";
import { getCategory, postUrl, type DatedPost } from "./posts";
import { absolutizeHtmlUrls } from "./rss-html";

export interface BuildRssOptions {
  readonly context: APIContext;
  readonly title: string;
  readonly description: string;
  readonly posts: readonly DatedPost[];
  readonly fullText: boolean;
}

async function renderPostHtml(
  post: DatedPost,
  container: Awaited<ReturnType<typeof createContentContainer>>,
  siteUrl: URL | undefined,
): Promise<string> {
  const { Content } = await render(post);
  const raw = await container.renderToString(Content);
  return siteUrl ? absolutizeHtmlUrls(raw, siteUrl) : raw;
}

/** 构造全站 / 分类 / 标签共用的 RSS 2.0 响应（只接收已过滤的公开文章列表） */
export async function buildRssResponse({
  context,
  title,
  description,
  posts,
  fullText,
}: BuildRssOptions): Promise<Response> {
  const container = fullText ? await createContentContainer() : null;
  const siteUrl = context.site;
  const lastBuild = new Date();

  const items = await Promise.all(
    posts.map(async (post) => {
      const categories = [...new Set([getCategory(post), ...post.data.tags])];
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.date,
        author: site.author,
        link: postUrl(post),
        categories,
        content: container ? await renderPostHtml(post, container, siteUrl) : undefined,
      };
    }),
  );

  return rss({
    title,
    description,
    site: siteUrl ?? site.name,
    trailingSlash: true,
    items,
    customData: `<language>${toRssLanguage(site.lang)}</language><lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>`,
  });
}
