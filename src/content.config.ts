import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/**
 * 博客内容模型。
 * 草稿可省略 date；发布文章缺 date 时由 getPublishedPosts() 兜底并警告（钩子通常已注入）。
 * category 为自由字符串，不写死枚举。
 */
const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** 可选：自定义 URL slug（缺省取文件名主体） */
    slug: z.string().optional(),
    /** 可选：旧链接 alias 列表，构建期生成 301 重定向 */
    aliases: z.array(z.string()).default([]),
    // 草稿允许无 date；发布文章若无 date 时由 getPublishedPosts() 兜底并警告
    date: z.coerce.date().optional(),
    updated: z.coerce.date().optional(),
    // 可省略：缺省取文章所在一级子目录名（tech/ → tech）；根目录文件必须显式填写
    category: z.string().optional(),
    tags: z.array(z.string()).default([]),
    series: z.string().optional(),
    seriesOrder: z.number().int().min(0).optional(),
    featured: z.boolean().default(false),
    private: z.boolean().default(false),
    draft: z.boolean().default(false),
    cover: z.string().optional(),
  }),
});

/**
 * 单页内容（目前只有「关于」）。
 * 正文可以写 Markdown、HTML 与 `<style>`——后者由 `src/utils/content/about.ts`
 * 包进 `@scope`，裸类名漏不到页头页脚。
 */
const pages = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/pages" }),
  schema: z.object({
    /** 页面 h1（正文从 `##` 起，别再写 `#`） */
    title: z.string(),
    /** meta description；不写就回落到 site.bio */
    description: z.string().optional(),
    /** 正文是否套文章排版（`.prose`）；整页自写 CSS 时关掉 */
    prose: z.boolean().default(true),
    /** 正文下方是否显示站点统计条（文章 / 分类 / 标签数） */
    stats: z.boolean().default(true),
  }),
});

export const collections = { blog, pages };
