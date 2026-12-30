# Changelog

本项目的所有重要变更都记录在这里。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [2.3.0] - 2026-12-30

本次版本主要围绕 **富文本写作能力、阅读体验、中英文界面切换、隐私合规与可选互动组件** 进行扩展，全面支持 MDX、数学公式、Mermaid 图表、代码块增强与提示块，同时保持纯静态与默认零第三方请求的轻量特性。

### 新增

- **代码块增强**
  - 支持文件名标题（`title="src/foo.ts"`）、指定行高亮（`{2,4-6}`）、diff 标记（`// [!code ++]` / `// [!code --]`）与可选行号（单块 `showLineNumbers` 或全局 `posts.codeLineNumbers`）。
  - 复制 diff 代码块时自动跳过删除行，并兼容私密文章解密后的渲染样式。

- **提示块（Admonition）**
  - 支持 GitHub 风格引用提示块（`NOTE` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION` / `DANGER`），支持自定义标题与嵌套 Markdown，提供明暗双主题稿纸样式。

- **MDX 文章支持**
  - 集成 `@astrojs/mdx`，支持在 `.mdx` 文章中导入与渲染 Astro 组件。
  - 完整兼容私密文章加密（`AstroContainer`）、Pagefind 搜索、字体子集生成与全文 RSS。

- **数学公式与 Mermaid 图表**
  - 集成 `remark-math` 与 `rehype-katex`，支持行内 `$...$` 与块级 `$$...$$` 公式；仅在包含公式的文章页按需加载 KaTeX 样式，非公式页零额外负担。
  - 支持 ```` ```mermaid ```` 图表客户端懒加载渲染（`securityLevel: "strict"`），自动同步明暗主题、支持私密文章解密后重绘，无 JS 或异常时保留源码。

- **文章顶部阅读进度条**
  - 新增 `ReadingProgress.astro`，采用原生 CSS Scroll-Driven Animation（带 `requestAnimationFrame` 回退）实时指示阅读进度，并在 `prefers-reduced-motion` 下平滑降级。

- **中英文界面切换（UI i18n）**
  - 抽取 `src/utils/i18n/` 中英文界面字典，随 `site.lang`（`en` / `en-*` 切换英文，其余默认中文）自动切换全站 UI 文案、Remark42 评论语言与 OG 卡片标签；文章内容与 URL 保持不变。

- **GA4 Cookie 同意横幅与隐私说明页**
  - 新增 `privacy` 配置（`consent` / `showFooterLink`，均默认 `false`）。
  - 开启 `privacy.consent` 后在页面底部显示非阻塞同意横幅，提供等价的「拒绝 / 接受」按钮；未同意前不初始化 `dataLayer`、不请求 `gtag.js`。
  - 新增 `/privacy/` 可定制隐私说明页（`src/pages/privacy.astro`），自动列出当前站点启用的字体、本地存储、统计、评论与互动服务，并提供在线修改/重置同意偏好的控件。

- **可选互动组件（访问量 / 点赞 / Newsletter）**
  - 新增 `engagement` 配置，三项能力默认均为 `"none"`，默认构建零第三方请求：
    - **单篇访问量**（`PostViews.astro`）：支持 `vercount` / `busuanzi` 懒加载，仅在返回合法数字后展示，接口不可用时自动隐藏。
    - **文章点赞**（`PostLikes.astro`）：支持 `local` 模式（仅存浏览器 `localStorage`，无后端依赖）。
    - **Newsletter 订阅**（`NewsletterCard.astro`）：支持 `buttondown` / `custom` 纯原生 HTML 表单（新窗口提交，零第三方 JS SDK，内联展示数据去向）。
  - 构建期自动将已启用的访问量域名与订阅表单域名同步写入 `dist/_headers` 与 `vercel.ts` 的 CSP 白名单，并同步体现在 `/privacy/` 隐私说明页中。

### 调整

- **图片优化与 LCP 优先级**
  - `rehype-image-size` 兼容 Astro 原生 `src/assets/` 本地图片优化管线，跳过已由 Astro 处理的本地图片，避免重复尺寸探测告警。
  - 正文首张 `eager` 加载图片自动附加 `fetchpriority="high"` 以优化首屏 LCP；`public/` 与远程图片继续保留构建期宽高注入与灯箱元数据。

### 工程

- **统一内容容器与插件管线**
  - 抽取 `src/utils/content/container.ts` 统一注册 MDX 服务端渲染器，供私密文章、关于页与全文 RSS 复用。
  - 新增 `shiki-code-enhancements`、`rehype-admonitions`、`rehype-mermaid` 插件与 `i18n` / `privacy` / `engagement` 纯逻辑模块。
- **同步项目文档**
  - 更新中英文 README 与 `manga-paper.config.ts` 注释，补充代码块、提示块、MDX、数学公式、Mermaid、图片优化、UI 语言、隐私同意与互动组件说明。

### 升级注意

- **零破坏性变更，新增能力均默认关闭或向后兼容**：`posts.codeLineNumbers`、`privacy.consent`、`privacy.showFooterLink` 与 `engagement.*` 均默认关闭，未修改配置时产物行为与第三方请求数保持不变。
- **新增依赖**：引入了 `@astrojs/mdx`、`remark-math`、`rehype-katex`、`katex` 与 `mermaid`；升级后需执行 `npm install` 更新依赖。
- **隐私页自定义**：`/privacy/` 页面会默认随站点构建生成（页脚入口默认隐藏），可通过 `privacy.showFooterLink: true` 公开挂载，或直接按需编辑 `src/pages/privacy.astro` 调整文案。

## [2.2.0] - 2026-12-29

本次版本主要围绕 **系列专栏、阅读交互与分享、多评论引擎、SEO 与重定向、RSS 及搜索体验** 进行全面增强，并统一评论配置入口与文末布局，进一步完善博客内容组织与部署体验。

### 新增

- **系列 / 专栏支持**
  - 新增 `series` 与 `seriesOrder` frontmatter 字段及构建期校验。
  - 新增 `/series/` 系列索引页与 `/series/[name]/` 系列分页页，接入 `/explore/` 发现页与主导航高亮。
  - 文章卡片显示系列标注；文章详情页提供单行可折叠系列导航条（`SeriesNav.astro`）。

- **文章分享与文末作者卡片**
  - 新增 `PostShare.astro` 文章分享栏，支持复制链接、X、微博与系统原生分享（Web Share API），零第三方 SDK，可通过 `posts.share` 配置开关与渠道顺序。
  - 新增 `AuthorCard.astro` 文末作者卡片与 `site.avatar` 头像配置（缺省自动回落为站点印章），可通过 `posts.authorCard` 控制显隐。

- **评论 Provider 抽象与 Giscus 支持**
  - 统一由 `Comments.astro` 按 `comments.provider`（`"none"` / `"remark42"` / `"giscus"`）分发渲染，私密文章自动排除评论。
  - 新增 `Giscus.astro` 完整配置支持，提供滚动懒加载、明暗主题同步，以及构建期 CSP 自动放行对应域名。

- **正文标题锚点与外链增强**
  - 正文 H2–H4 标题支持悬停/聚焦显示并一键复制锚点链接。
  - 正文外部链接默认在新窗口打开并附加 `rel="noopener noreferrer"`，可通过 `posts.externalLinksNewTab` 控制。

- **文章页 SEO 与结构化数据增强**
  - 公开非草稿文章补齐 `article:*` 与 `author` meta 标签。
  - 扩展 `BlogPosting` JSON-LD（新增 `image`、`wordCount`、`timeRequired`、`isPartOf`）并新增 `BreadcrumbList` 结构化数据。
  - Sitemap 为全量公开文章写入 `lastmod`。

- **自定义 Slug 与旧链接 Alias 301 重定向**
  - 新增 `slug` 与 `aliases` frontmatter 字段及冲突校验（私密文章与草稿不生成公开重定向）。
  - 构建期自动同步生成 Cloudflare Pages / Netlify 使用的 `dist/_redirects` 与 Vercel 使用的 `vercel.ts` `redirects`（301）。

- **RSS 全文输出与分类 / 标签独立订阅源**
  - 新增 `rss.fullText` 配置，支持按需在 RSS 中输出文章正文 HTML（默认 `false`，保持摘要输出）。
  - 新增 `/category/[name]/rss.xml` 与 `/tags/[tag]/rss.xml` 独立订阅源，并在对应页面 `<head>` 注入 RSS 自动发现链接。

- **搜索体验增强**
  - 新增全局搜索快捷键 `/` 与 `Ctrl/⌘ + K`。
  - 搜索页支持 `?q=` / `?cat=` URL 参数同步、Pagefind 分类筛选标签、一键清空按钮与本地搜索历史记录。

### 调整

- **统一评论配置入口**
  - 将 `remark42` 配置从 `.env`（`PUBLIC_REMARK42_HOST` / `PUBLIC_REMARK42_SITE_ID`）迁移至 `manga-paper.config.ts` 的 `comments.remark42`，与 `comments.giscus` 统一管理。
  - 完善 `remark42.host`（合法 `http(s)` URL，自动去除尾斜杠）与 `remark42.siteId` 的构建期校验。

- **优化文章末尾布局**
  - 将作者卡片与分享按钮合并为统一的文末尾注卡（`PostFooterCard.astro`），社交入口采用无框轻量样式。
  - 系列目录默认折叠为单行条，且与文章上下篇导航自动去重，减少文末视觉堆叠。

### 工程

- **清理冗余字体与死代码**
  - 删除未使用的 `assets/fonts/MapleMono-NF-CN-Italic.ttf` 字体文件。
  - 移除 `src/config.ts` 中废弃的 `remark42` 与 `isRemark42Enabled` 导出。

- **模块化工具与插件整理**
  - 抽取 `series`、`share`、`comments`、`aliases`、`rss` / `rss-html`、`search`、`clipboard` 等纯逻辑与交互脚本模块。
  - 新增 `rehype-heading-anchors` 与 `rehype-external-links` Markdown 插件。

- **同步项目文档**
  - 更新中英文 README、`.env.example`、配置注释与《MangaPaper 使用指南》，并补充示例文章的系列标注。

### 升级注意

- **remark42 配置迁移（破坏性配置调整）**：不再读取 `.env` 中的 `PUBLIC_REMARK42_HOST` 与 `PUBLIC_REMARK42_SITE_ID`。已启用 remark42 的站点升级后，需在 `manga-paper.config.ts` 中配置 `comments: { provider: "remark42", remark42: { host, siteId } }`，并清理 `.env` 与部署平台中的旧变量。
- **新增配置均为可选**：`series` / `slug` / `aliases`、`posts.share` / `posts.authorCard` / `posts.externalLinksNewTab`、`site.avatar`、`rss.fullText`、`comments` 均带安全默认值，未配置时保持原有行为（`rss.fullText` 默认 `false`，`comments` 默认 `"none"`）。
- **外链默认新窗口打开**：正文外部链接默认附加 `target="_blank"` 与 `rel="noopener noreferrer"`；如需保持当前页跳转，可在 `manga-paper.config.ts` 中设置 `posts.externalLinksNewTab: false`。
- **静态重定向双平台同步**：配置 `aliases` 后，Cloudflare Pages / Netlify 自动读取构建生成的 `dist/_redirects`，Vercel 自动读取 `vercel.ts` 的 `redirects`，无需手动维护两套规则。
- **自定义组件迁移提示**：如果 fork 后修改过旧版 `Comments.astro` / `Remark42` 或文章页尾结构，升级时需对照新版 `Comments.astro`、`PostFooterCard.astro` 与 `SeriesNav.astro` 合并改动。

## [2.1.1] - 2026-10-27

本次版本主要完善 **站点身份配置、分类视觉、草稿预览与内容发现**，新增发现页和分类索引，并统一文章列表展示，进一步提升模板的可配置性与内容管理体验。

### 新增

- **完善站点身份配置**
  - 新增 `site.lang`、`site.timeZone`、`site.favicon`、`site.sealText` 和 `site.footer`。
  - 统一站点名称、印章、分享卡片、语言元数据、日期时区和页脚信息的配置来源。
  - 页脚支持自定义链接与 `{year}` 年份占位符，可用于备案信息等站点入口。
  - 构建时校验语言标签、时区和页脚链接；未配置新字段时使用默认值。

- **分类颜色自动分配**
  - 新增 8 色分类调色板，根据分类名称稳定分配颜色，无需逐一配置。
  - 支持通过 `categories.colors` 为指定分类固定颜色，并统一用于分类入口、文章卡片和搜索结果。

- **支持本地预览草稿**
  - 开发模式下，首页、文章列表、归档、分类、标签、RSS、OG 和文章详情均可预览草稿。
  - 草稿卡片与详情页显示标识，详情页增加开发环境提示。
  - 生产构建仍完全排除草稿，不进入公开页面、Sitemap、RSS、Pagefind 或分享卡片。

- **新增发现页与分类索引**
  - 新增 `/explore/`，聚合分类与标签入口，为后续系列、专栏等内容导航预留扩展空间。
  - 新增 `/categories/`，展示分类文章数量、主题色和最新文章。
  - 主导航将「标签」调整为「发现」，标签页仍可通过原地址访问。

### 调整

- **统一文章列表布局**
  - `/posts/` 仅展示全部文章，不再提供分类筛选；分类与标签浏览统一从「发现」进入。
  - 抽取 `ArticleList.astro`，统一文章列表、分类列表和标签列表的标题、文章数量、分页器及返回链接。
  - 分类列表与标签列表分别提供返回分类索引和标签索引的入口。

### 修复

- **统一站点名称展示**
  - 页头、默认分享卡片和 RSS 标题统一读取 `site.name`，修改站点名称后不再残留模板默认名称。

- **修复页脚年份与时区**
  - 页脚年份按照 `site.timeZone` 计算，跨年后无需重新部署即可更新。

- **优化搜索页分类色与收录策略**
  - 搜索结果优先使用构建时写入 Pagefind 的分类颜色，避免依赖固定示例分类。
  - 搜索页设置 `noindex`，并在 `robots.txt` 中增加对应规则。

- **处理首页空内容状态**
  - 没有非精选文章时隐藏空的「最近更新」板块。
  - 站点没有文章时显示提示，并隐藏无效的文章列表入口。

### 工程

- **统一内容与站点工具模块**
  - 新增站点身份、语言元数据和分类标签处理工具，进一步整理相关样式与组件。
  - `TaxonomyList.astro` 重命名并扩展为 `ArticleList.astro`，供文章、分类和标签列表共用。

- **更新项目文档**
  - 同步更新中英文 README，补充站点配置、分类颜色、草稿预览和发现页说明。

### 升级注意

- **导航入口调整**：「标签」改为「发现」，原 `/tags/` 地址保持可访问。
- **文章列表行为调整**：`/posts/` 不再提供分类筛选，分类和标签浏览统一从发现页进入。
- **分类颜色可能变化**：未配置 `categories.colors` 的分类改为按名称自动分配颜色。需要保持原有颜色时，可在 `manga-paper.config.ts` 中显式配置，并重新构建。
- **检查站点印章配置**：示例配置中的 `site.sealText` 默认为 `"M"`。修改站点名称后，请同步调整该值，或删除配置以使用站点名称首字。
- **语言与时区配置范围**：`site.lang` 只影响语言元数据，不会翻译界面文案；`site.timeZone` 影响日期展示和页脚年份，不改变 Git 钩子使用的 `Asia/Shanghai` 时区。
- **自定义组件需要迁移**：如果 fork 后修改过 `TaxonomyList.astro`，升级时需要将改动迁移到 `ArticleList.astro`。
- **草稿行为保持兼容**：草稿只在 `npm run dev` 下可见，生产构建仍会排除，无需修改现有 `draft` 配置。

## [2.1.0] - 2026-10-20

本次版本主要完善 **分类与标签分页、URL 规范化及跨平台部署一致性**，统一站内地址生成规则，并优化归档页展示与相关文档。

### 新增

- **分类页与标签页分页**
  - 分类页、标签页统一使用 `posts.perPage` 控制每页文章数量。
  - 第 1 页使用分类或标签的基础地址，第 2 页起使用分页路径。
  - 抽取 `TaxonomyList.astro`，统一分类页、标签页与文章列表的卡片布局和分页行为。
- **优化归档页头**
  - 标题统一为「文章归档」。
  - 增加开始记录时间与文章总数摘要，保留原有时间轴布局。

### 调整

- **统一 URL 规范**
  - 文章列表第 1 页改为 `/posts/`，后续分页使用 `/posts/2/` 等地址。
  - 分类页、标签页统一使用带尾斜杠的基础地址，后续分页使用对应分页路径。
  - 站内链接、canonical、sitemap 和 RSS 统一使用带尾斜杠的地址。
- **统一 Vercel 与 Cloudflare Pages 的 URL 行为**
  - Vercel 配置 `trailingSlash: true`，与 Cloudflare Pages 的预期行为保持一致。
  - 移除不再需要的分页重定向规则，简化部署配置生成流程。

### 修复

- **修复过时的部署说明与站内链接**
  - 更新文章中遗留的部署配置说明和不带尾斜杠的链接。
  - 统一首页精选、文章卡片、页头、页脚及私密页面等位置的文章入口生成规则。

### 工程

- **统一站内 URL 生成逻辑**
  - 将 `postUrl()`、`categoryUrl()` 和 `tagUrl()` 集中到 `src/utils/content/posts.ts`，减少地址规则分散带来的不一致。
- **简化分页路由与部署配置**
  - 分类页、标签页改用 rest 参数路由生成分页，移除旧的单页路由文件。
  - 部署策略仅保留安全响应头，构建脚本统一生成 `dist/_headers`。
- **更新项目文档与构建验证**
  - 同步更新两篇说明文章中的部署配置和站内链接。
  - 构建验证通过，分类、标签及文章列表分页均能正常生成，sitemap、RSS 和 canonical 使用统一地址。
  - 验证 Vercel 与 Cloudflare Pages 预览环境下的分页访问行为。

### 升级注意

- **文章列表首页地址发生变化**：第 1 页从 `/posts/1` 改为 `/posts/`。旧地址不会自动 301 跳转，已有外部链接或收藏需要在托管平台自行配置重定向。
- **站内 URL 统一增加尾斜杠**：Vercel 已启用 `trailingSlash: true`；Cloudflare Pages 保持对应的尾斜杠行为。
- **分类与标签分页无需单独配置**：自动使用 `manga-paper.config.ts` 中的 `posts.perPage`。
- **无需新增环境变量**：现有 `manga-paper.config.ts` 与 `.env` 配置可以继续使用。

## [2.0.0] - 2026-10-15

本次版本主要围绕 **站点配置统一与关于页自定义** 展开，同时修复字体子集漏字、分页回链和重定向问题，并整理内部工具模块。

### 新增

- **统一站点配置文件**
  - 新增仓库根目录 `manga-paper.config.ts`，集中管理站点信息、作者、分页数量和首页快捷入口。
  - 配置错误会在构建时明确报错，避免入口静默丢失。
  - 环境变量与密钥类配置仍通过 `.env` 管理。
- **首页快捷入口**
  - 新增 `socials` 配置，支持内置图标、站内图片和 HTTPS 外链图片。
  - 提供 23 个内置图标，支持主题颜色适配和主入口样式。
  - RSS 入口由模板统一添加，并固定显示在快捷入口末尾。
- **支持自定义关于页**
  - 关于页正文迁移至 `src/content/pages/about.md`，支持 Markdown、HTML 和自定义 CSS。
  - 自定义样式自动限制在关于页正文范围内，避免影响其他页面。
  - 支持独立控制文章排版和站点统计条的显示。
- **完善站点入口与文档**
  - 页脚新增 RSS 入口，与私密文章入口并列。
  - 新增《MangaPaper 使用指南：从改配置到部署上线》和《MangaPaper：把博客写成一张漫画稿纸》两篇说明文章。

### 修复

- **修复字体子集漏字**
  - 调整 HTML 注释与 `script`、`style` 标签的处理顺序，避免注释中的标签文本导致正文字符被错误排除。
  - 修复部分页面正文意外回退到系统字体、造成中英文混排字形不一致的问题。
- **修复分类页回链**
  - 「全部文章」链接改为 `/posts/1`，避免静态托管环境下访问错误地址导致 404。
- **完善文章列表重定向**
  - 为不带斜杠的 `/posts` 补充 301 重定向。
  - 统一生成静态托管与 Vercel 的重定向规则，避免配置不一致。

### 工程

- **重构工具模块目录**
  - 按分享卡片、内容处理、环境配置、部署、社交入口、加密、图片和字体等领域拆分 `src/utils/`。
  - 精简模块文件名，统一目录组织方式。
- **完善字体构建校验**
  - 字符集排除规则改为基于仓库相对路径，降低同名文件导致字符遗漏的风险。
  - 验证本次重构前后的字体计划保持一致。
- **更新项目文档**
  - 重写中英文 README，补充站点配置、关于页自定义说明、性能测试截图及项目结构。

### 升级注意

- **站点配置迁移**：原 `src/config.ts` 中的站点信息改由根目录 `manga-paper.config.ts` 管理。修改过旧配置的用户需要迁移对应设置。
- **社交入口配置调整**：`site.email` 和 `site.repo` 已移除，邮箱与 GitHub 链接统一通过 `socials` 配置；页脚不再显示 GitHub 入口。
- **关于页内容迁移**：原 `site.about` 不再生效，请将正文迁移至 `src/content/pages/about.md`。原有作者卡已移除，页面布局可自行定制。
- **主题开发者注意**：`src/utils/` 下的模块路径已调整，自定义导入需要同步更新。
- **环境变量保持兼容**：未自定义旧配置的站点无需额外配置即可升级。

## [1.6.1] - 2026-10-12

### 性能

- **按页切分字体子集**：首访字体载荷从 743 KB 降至约 140 KB，并保留度量对齐的系统字体兜底。
- **字体方案收敛**：字体构建从 4 套机制收敛为 1 个「字符集 → 面」流程，删除 tail 层，生僻字交给系统字体。

### 修复

- **GA4 加载时机**：GA4 延迟到用户交互后加载，降低对首屏性能的影响。
- **CSP 放行 Cloudflare RUM**：补齐 Cloudflare Web Analytics beacon 的 CSP 白名单。
- **无障碍**：Markdown 矩阵表补充行表头，提升读屏体验。

## [1.6.0] - 2026-10-08

本次版本主要补齐 **访问统计、搜索引擎收录与站点观测能力**，并继续优化字体性能和无障碍体验。所有统计功能均为可选且默认关闭。

### 新增

- **Google Analytics 4（可选）**
  - 配置 `PUBLIC_GA_MEASUREMENT_ID` 后启用，未配置时不加载 GA4。
  - 仅在生产环境的公开页面统计，私密文章、`/private`、404 等 `noindex` 页面不埋点。
  - 脚本在浏览器空闲时加载，配置后自动处理 CSP。
  - GA4 会使用 Cookie；面向需要用户同意的地区，请自行配置 consent 机制。
- **Google Search Console 验证（可选）**
  - 支持 `PUBLIC_GSC_VERIFICATION` 的 HTML 标记验证，也支持 DNS TXT 验证。
  - Sitemap 和 `robots.txt` 自动根据 `SITE_URL` 生成。
- **Vercel 原生观测（可选）**
  - 支持 Vercel Web Analytics 和 Speed Insights，可分别启用。
  - 仅在 Vercel 部署且对应开关开启时加载，使用同源资源，无需额外修改 CSP。

### 性能

- **继续优化字体载荷**
  - 字体由 3 个字重精简为 2 个，减少不必要的字体资源。
  - 字体声明拆分为核心部分和延迟加载部分，减少每个页面重复输出的字体配置。
  - 字体 CSS 和资源进一步启用缓存，降低后续页面访问成本。

### 修复

- **修复首页精选卡片无障碍命名**
  - 修复精选卡片可访问名称与可见标题不一致的问题。
  - 保持原有卡片视觉、点击区域和焦点效果不变。

### 工程

- CSP 白名单改为根据环境变量动态生成，统计服务与评论服务分别控制。
- 新增统一的布尔环境变量解析机制，所有可选功能保持「未配置即关闭」。
- 构建时自动识别部署平台，避免在不支持的平台输出无效的观测脚本。
- 完善统计功能、部署平台和生产环境资源引用的构建校验。
- 同步更新 README（中英）、环境变量示例和相关文档。

### 升级注意

- **所有统计功能默认关闭**：不配置任何相关环境变量即可直接升级，站点行为与 v1.5.0 保持一致。
- **字体字面发生变化**：独立的 `600` 和 `400 italic` 字体不再单独提供，分别通过字体匹配和浏览器合成实现。
- **隐私内容不会被统计**：私密文章及 `noindex` 页面（包括 `/private`、404）不会启用任何统计埋点。

## [1.5.0] - 2026-09-30

本次版本主要围绕 **性能与分享体验** 进行优化：字体全面改为自托管子集，并新增构建期动态 OG 分享卡片。

### 新增

- **动态分享卡片（OG / Twitter Card）**
  - 公开文章构建时自动生成 1200×630 的稿纸风分享卡片。
  - 卡片包含文章标题、摘要、作者、日期、阅读时长等信息。
  - 文章配置 `cover` 时优先使用封面；私密文章始终使用默认卡片，不会将文章标题写入分享图。
  - 自动补齐 Open Graph 和 Twitter Card 元数据，分享链接与 canonical 保持一致。

### 性能

- **字体改为自托管子集**
  - 移除第三方 CDN 字体，字体文件统一随项目部署。
  - 构建时根据站点内容自动生成字体子集，浏览器仅加载页面实际需要的字符。
  - 大幅减少首屏字体请求与资源体积，同时消除对第三方字体域名的依赖。
- **优化首页精选纸片堆**
  - 去除脚本运行时的强制布局测量和重复计算，改由 CSS 控制纸片堆高度。
- **优化搜索页缓存**
  - Pagefind 索引和分片启用长期缓存，重复访问时无需再次请求已缓存的资源。

### 工程

- 统一优化 Astro、字体和 Pagefind 静态资源的缓存策略。
- OG 图片改为构建期动态生成，不再依赖仓库中的固定默认图片。
- 新增 OG 图片生成和字体子集构建相关工具。
- README、字体说明及相关项目文档同步更新。

## [1.4.0] - 2026-09-24

本次版本主要围绕 **可访问性、SEO、部署安全与移动端体验** 进行优化，同时完善表格、搜索和分页等细节。

### 新增

- **跳过链接**：每个页面新增「跳到正文」，键盘用户可以快速跳过导航区域。
- **品牌焦点样式**：全站统一使用朱砂色 `:focus-visible` 焦点环，暗色主题自动调整焦点颜色；增加 `color-scheme`，让滚动条、表单控件跟随主题变化。
- **安全响应头**：增加 HSTS、`X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`、`Permissions-Policy` 等响应头；增加 CSP Report-Only，配置 remark42 后自动放行其域名。
- **SEO 与可发现性**：基于 `SITE_URL` 生成 `robots.txt` 和 Sitemap 声明；增加 RSS 自动发现；首页和公开文章页输出 JSON-LD 结构化数据，私密页面不输出。
- **统一分页地址**：列表分页统一使用 `/posts/1`、`/posts/2` 等地址，`/posts/` 自动 301 跳转到 `/posts/1`。

### 修复

- **移动端宽表格**：支持窄屏横向滚动，不再被页面边界裁切。
- **搜索页内容注入**：搜索关键词和提示内容改为安全的文本渲染，搜索摘要仅保留 Pagefind 高亮标记。
- **触摸与键盘操作**：增大页脚、归档、标签、分类、分页和搜索等交互元素的触摸区域；搜索页不再自动聚焦输入框。
- **焦点与页面语义**：优化首页统计、精选卡片等元素的 ARIA 语义；修复标签、分类和分页页面的标题与描述重复问题。

### 工程

- 统一整理响应头和重定向配置，支持 Vercel、Cloudflare Pages 和 Netlify。
- 构建时自动生成对应平台所需的部署配置，无需提交构建生成物。
- 新增宽表格处理插件及相关构建校验、浏览器冒烟测试。
- 同步更新 README（中英）和 `docs/plan.md`。

### 升级注意

> **破坏性变更**

- **列表第一页地址发生变化**：`/posts/` 现在会 301 跳转到 `/posts/1`。外部链接和旧书签仍可正常访问，但 Sitemap 和 canonical 将统一使用 `/posts/1`。
- **Vercel 部署新增 `vercel.ts`**：Vercel 部署需要保留仓库根目录的该文件；Cloudflare Pages 和 Netlify 无需额外配置。
- **CSP 当前为 Report-Only**：首版只报告潜在问题，不会阻止资源加载。部署后可根据报告完善白名单，再切换为强制模式。
- **表格 DOM 结构发生变化**：Markdown 表格会增加一层滚动容器。若自定义 CSS 依赖表格必须是 `.prose` 的直接子元素，需要相应调整。
- **搜索页不再自动聚焦**输入框，且全站焦点样式改为品牌朱砂色。

## [1.3.0] - 2026-09-23

本次版本主要围绕 **构建稳定性、图片体验、暗色主题可读性和 404 页面** 进行优化，同时整理了开发期校验工具。

### 新增

- **全新 404 页面**：新增 `/404.html`，采用稿纸、漫画分镜、铅笔描边和手写气泡风格，支持明暗主题、无 JavaScript。
- **外链图片自动解析尺寸**：构建时自动获取外链图片尺寸，生成更稳定的图片布局；支持本地缓存，无法获取时输出构建告警并保留运行时兜底；可通过 `SKIP_REMOTE_IMAGE_SIZE=1` 跳过探测。
- **完善页面可访问性**：首页和私密详情页补充隐藏 `h1`；构建产物检查每个页面是否恰好包含一个 `h1`。

### 修复

- **修复 `SITE_URL` 不生效**：`.env` 中的 `SITE_URL` 现在会正确应用到 canonical、sitemap、RSS 等构建产物；新增构建前检查，缺失、格式错误或仍使用示例域名时直接终止构建。
- **优化暗色主题对比度**：修复卡片链接、正文链接、§ 标记、标签云等元素对比度不足的问题；暗色代码块改用达标的 Shiki 主题；暗色下朱砂文字改用 `--red-ink`，黄底计数徽标改墨色。
- **优化正文图片加载**：首图优先加载，其余图片懒加载并统一启用异步解码；保留 Markdown 中手动指定的图片属性；图片尺寸未知时不再加入灯箱图集，后台加载完成后自动补入。

### 工程

- 开发期校验、单元测试和浏览器冒烟测试移至 `devtools/`，不再进入公开仓库；从 `package.json` 移除相关脚本。
- 新增 `.env`、`SITE_URL`、外链图片尺寸探测相关测试。
- 同步更新 README（中英）、`.env.example` 和 `docs/plan.md`。

### 升级注意

> **破坏性变更**

- `npm test`、`npm run verify`、`npm run smoke`、`npm run check` 已从 `package.json` 移除，相关工具统一放在 `devtools/`。
- 修改 `src/plugins/*` 后，需要执行 `npx astro build --force`，或删除 `.astro/` 后重新构建。
- 外链图片尺寸探测会产生构建期网络请求；如部署环境无法访问外链图片，可设置 `SKIP_REMOTE_IMAGE_SIZE=1`。
- 暗色代码块底色和配色有所调整，视觉上会比旧版本更亮。

## [1.2.1] - 2026-09-23

本次版本主要修复生产环境灯箱、关于页死链和窄屏溢出，并补上关于页、构建期资源护栏与浏览器冒烟。

### 新增

- **关于页 `/about`**：作者卡、项目介绍、联系方式和站点统计；文案与联系方式收敛在 `src/config.ts`，换站只改配置不动页面。
- **构建期资源护栏**：`npm run verify` 新增「引用的 `/_astro` 资源必须存在」「站内链接必须可解析」「产物不得带占位域名 `your-domain.com`」三条断言。
- **浏览器冒烟**：新增 `npm run smoke`，零依赖检查点击正文图片能打开灯箱、320/360/412px 下私密解锁按钮与搜索输入框完整可见；未安装 Chrome 时自动跳过。

### 修复

- **修复正文灯箱在生产构建中失效**：灯箱样式由动态 `import` 改为静态导入，交给 Astro 统一处理；补上加载失败提示与重试。
- **修复主导航「关于」死链**：补上 `/about` 页面，避免 38/39 个页面都带一个 404 入口。
- **修复窄屏溢出**：≤412px 私密解锁按钮被挤出容器、搜索页输入框溢出；两处 `input` 补 `min-width: 0`，≤480px 解锁框改纵向堆叠、按钮撑满。
- **页脚文案**：版权改为 `All rights reserved.`。

### 性能

- **页面 CSS 全量内联**：消掉两个渲染阻塞请求。
- **字体预加载**：`preload` 补 `crossorigin` 并增加 `preconnect`。

## [1.2.0] - 2026-09-22

本次版本主要改善详情页阅读体验与暗色主题。

### 新增

- **回到顶部**：详情页增加纸飞机贴纸按钮，窄屏叠在目录按钮上方，≥1400px 与目录列同左缘贴底。
- **代码块复制按钮**：构建期注入，公开 / 私密文章都有；按钮压在上边框，不遮挡代码。
- **页脚改版**：Copyright 文案 + GitHub 仓库链接，保留私密入口，避免被读成「私有仓库」。

### 修复

- **窄屏排版**：修复标题与计数折行错位。
- **目录**：长列表不再出现滚动条，改为单行省略 + 无痕滚动 + 两端渐隐。
- **暗色主题**：代码块跟随明暗主题；修复暗色下 15 处色块文字对比度（1.1:1 → 8.6–12.8:1）；暗色表头改用旧金 `#d8b23c`，与亮色观感对齐。

## [1.1.0] - 2026-09-21

本次版本完成首页精选纸片堆的一轮修复与自适应。

### 修复与调整

- **精选统一渲染**：单篇精选不再退化，统一由纸片堆组件渲染；真 `<a>` 链接让键盘用户和爬虫可直达。
- **移动端自适应**：精选卡片适配窄屏宽度，不再横向溢出。
- **纸片等高**：代码窗定高裁切 + 文字底部渐隐，顶栏在窄屏使用省略号。
- **动画溢出**：甩卡动画的横向溢出收在根节点，不再撑出页面横向滚动。
- **代码窗行数**：按内容自适应，上限随断点变化（桌面 9 行 / ≤640px 12 行）。
- 同步修正《关于 MangaPaper》中关于精选单篇的说明。

## [1.0.0] - 2026-09-17

首个正式版本。

### 视觉

- 稿纸 × 漫画设计语言：点阵纸底、3px 墨色硬边、单边硬阴影、贴纸标签。
- 明暗双主题：首帧前切换无闪烁，支持 View Transitions 翻页过场。
- 全站等宽字体 Maple Mono NF CN：CDN 分片按需加载 + 度量对齐 fallback。

### 内容与页面

- 首页精选纸片堆轮播（自动播放 / 双向悬停联动 / 减少动效降级）。
- 列表分页、右侧 sticky TOC、归档时间轴、标签云、分类页。
- 私密文章：构建期 AES-256-GCM 加密（PBKDF2 600k），`/private` 加密入口页。
- Pagefind 静态搜索、PhotoSwipe 图片灯箱、remark42 评论（可选）。

### 工程

- Git 钩子自动维护 `date` / `updated`，支持 `[skip-updated]`。
- 构建产物断言 `npm run verify`：私密零泄漏、索引页数、关键产物。
- RSS / sitemap（私密与草稿自动排除）、双平台部署（Vercel / Cloudflare Pages）。

[Unreleased]: https://github.com/lavieio/manga-paper-template/compare/v2.3.0...HEAD
[2.3.0]: https://github.com/lavieio/manga-paper-template/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/lavieio/manga-paper-template/compare/v2.1.1...v2.2.0
[2.1.1]: https://github.com/lavieio/manga-paper-template/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/lavieio/manga-paper-template/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/lavieio/manga-paper-template/compare/v1.6.1...v2.0.0
[1.6.1]: https://github.com/lavieio/manga-paper-template/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/lavieio/manga-paper-template/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/lavieio/manga-paper-template/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/lavieio/manga-paper-template/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/lavieio/manga-paper-template/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/lavieio/manga-paper-template/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/lavieio/manga-paper-template/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/lavieio/manga-paper-template/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/lavieio/manga-paper-template/releases/tag/v1.0.0
