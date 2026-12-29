/**
 * MangaPaper 站点配置 —— 使用者唯一需要改的文件。
 *
 * 改站点名、作者、一句话简介、语言、时区、页脚、社交入口、分页篇数，都在这里；导航固定在主题里。
 * 部署期与密钥类的配置不走这里，走 `.env`（见 `.env.example` 与 README 的环境变量表）。
 * 「关于」页的正文是内容不是配置，在 `src/content/pages/about.md` 里。
 *
 * 字段说明见 `src/types/config.ts`；这里只写值。
 */
import { defineConfig } from "./src/types/config.ts";

export default defineConfig({
  site: {
    name: "MangaPaper",
    tagline: "A loose-leaf, comic-paper, monospace blog theme",
    author: "lavie",
    /** 一句话简介：关于页 meta description 的兜底，也是站点默认分享卡的第二行 */
    bio: "漫画稿纸风格的开源博客模板",

    /** 站点语言：HTML lang / og:locale / RSS 与 JSON-LD 语言 */
    lang: "zh-CN",
    /** 日期展示时区（git 钩子仍固定使用 Asia/Shanghai） */
    timeZone: "Asia/Shanghai",
    /** favicon 路径，支持站内路径与 http(s) URL */
    favicon: "/favicon.svg",
    /** 可选：作者头像（站内路径 `/...` 或 `https://` 地址）；缺省时文末作者卡片回落为印章 */
    // avatar: "/images/avatar.png",
    /** 页头与默认分享卡的印章字；建议只写一个字符，改成站名首字或自定义字 */
    sealText: "M",
    footer: {
      /** 版权文案，{year} 会替换为当前年份 */
      copyright: "Copyright © {year} | All rights reserved.",
      /** ICP / 公安备案或其它页脚入口 */
      links: [],
      // 示例：
      // links: [{ label: "京ICP备12345678号", href: "https://beian.miit.gov.cn/" }],
    },
  },

  categories: {
    /**
     * 可选：给分类指定贴纸色；未列出的分类按名称稳定取色。
     * 可用值：cyan / pink / yellow / blue / green / orange / violet / lime。
     * 示例（需要固定某个分类的颜色时取消注释）：
     */
    // colors: {
    //   技术: "cyan",
    //   随笔: "pink",
    //   摄影: "yellow",
    // },
  },

  posts: {
    /** 列表分页每页篇数 */
    perPage: 8,
    /** 首页「最近更新」条数 */
    recentCount: 3,
    /**
     * 可选：文章分享按钮配置（默认开启全部原生渠道）。
     * 渠道可选："copy" / "x" / "weibo" / "native"。
     */
    // share: {
    //   enabled: true,
    //   channels: ["copy", "x", "weibo", "native"],
    // },
    /** 可选：是否在公开文章末尾显示作者卡片；默认 true */
    // authorCard: true,
    /** 可选：正文外链是否新窗口打开并附带安全 rel；默认 true */
    // externalLinksNewTab: true,
    /** 可选：代码块默认是否显示行号；默认 false（也可单块加 showLineNumbers） */
    // codeLineNumbers: false,
  },

  /**
   * 你的入口列表：用于首页贴纸条与文末作者卡片（不会显示在关于页），顺序即展示顺序。
   * RSS 与私密文章由模板固定追加，不用写在这里。
   *
   * `icon` 三种写法都认：
   *   内置名       "github" / "x" / "weibo" / "mail" / "rss" …（清单见 src/utils/social/links.ts）
   *   站内图片     "/icons/weibo.svg"（文件放 public/icons/ 下）
   *   外链图片     "https://example.com/icon.png"
   */
  socials: [
    {
      label: "GitHub",
      url: "https://github.com/lavieio/manga-paper-template",
      icon: "github",
      /** 主入口：墨底纸字。一条里最多给一个 */
      // primary: true,
    },
    { label: "邮箱",    url: "mailto:yww130825@gmail.com", icon: "mail" },
    { label: "X", url: "https://x.com/lavie2048", icon: "x" }
  ],

  /**
   * 可选：评论系统配置（单选一个 provider："none" / "remark42" / "giscus"，缺省为 "none"）。
   * 两种评论均只使用前端公开参数，统一配置在此处；CSP 白名单会在构建时自动放行对应域名。
   */
  // comments: {
  //   provider: "remark42",
  //   remark42: {
  //     host: "https://comments.example.com",
  //     siteId: "manga-paper",
  //   },
  // },
  // comments: {
  //   provider: "giscus",
  //   giscus: {
  //     repo: "owner/repo",
  //     repoId: "R_kgDO...",
  //     category: "Announcements",
  //     categoryId: "DIC_kwDO...",
  //     mapping: "pathname",
  //     strict: false,
  //     reactionsEnabled: true,
  //     inputPosition: "top",
  //     // lang: "zh-CN", // 缺省跟随 site.lang
  //   },
  // },

  /** 可选：RSS 订阅配置（默认 false，仅输出 description 摘要） */
  // rss: {
  //   fullText: false,
  // },

  /** 可选：隐私说明与 GA4 Cookie 同意横幅配置（均默认 false） */
  // privacy: {
  //   consent: false,        // 设为 true 后，仅在访客主动同意后才加载 GA4
  //   showFooterLink: false, // 设为 true 后，在页脚显示 /privacy/ 隐私说明入口
  // },

  /** 可选：互动组件配置（默认全部为 "none"，零第三方请求） */
  // engagement: {
  //   views: {
  //     provider: "vercount", // "none" / "vercount" / "busuanzi"
  //   },
  //   likes: {
  //     provider: "local",    // "none" / "local"（仅存浏览器 localStorage）
  //   },
  //   newsletter: {
  //     provider: "buttondown", // "none" / "buttondown" / "custom"
  //     buttondown: { username: "your-handle" },
  //     // custom: { action: "https://example.com/subscribe", emailField: "email" },
  //   },
  // },
});
