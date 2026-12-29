import { experimental_AstroContainer as AstroContainer } from "astro/container";
import mdxServer from "@astrojs/mdx/server.js";

/** 创建支持 MDX 渲染的 AstroContainer（供私密文章加密、关于页与全文 RSS 共用） */
export async function createContentContainer(): Promise<AstroContainer> {
  const container = await AstroContainer.create();
  container.addServerRenderer({ renderer: mdxServer });
  return container;
}
