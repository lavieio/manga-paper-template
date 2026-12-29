/**
 * 文章分享按钮的配置解析与分享 URL 构造（纯逻辑，无 Astro 运行时依赖）。
 * 全部走原生链接与浏览器 API，不引入第三方分享 SDK。
 */
import type { PostShareConfig, ShareChannel } from "../../types/config";

export const SHARE_CHANNELS: readonly ShareChannel[] = ["copy", "x", "weibo", "native"];
export const DEFAULT_SHARE_CHANNELS: readonly ShareChannel[] = SHARE_CHANNELS;

export interface ResolvedPostShareConfig {
  readonly enabled: boolean;
  readonly channels: readonly ShareChannel[];
}

export interface ShareTarget {
  readonly url: string;
  readonly title: string;
}

const CHANNEL_SET: ReadonlySet<string> = new Set(SHARE_CHANNELS);

export function isShareChannel(value: string): value is ShareChannel {
  return CHANNEL_SET.has(value);
}

/** 校验并归一文章分享配置：非法渠道直接抛错；空列表等价于关闭 */
export function resolvePostShareConfig(input?: PostShareConfig): ResolvedPostShareConfig {
  if (input?.enabled === false) return { enabled: false, channels: [] };

  const source = input?.channels ?? DEFAULT_SHARE_CHANNELS;
  const channels: ShareChannel[] = [];
  const seen = new Set<ShareChannel>();

  for (const channel of source) {
    if (!isShareChannel(channel)) {
      throw new Error(
        `[share] 不支持的分享渠道：「${String(channel)}」（可选：${SHARE_CHANNELS.join(" / ")}）`,
      );
    }
    if (seen.has(channel)) continue;
    seen.add(channel);
    channels.push(channel);
  }

  return channels.length > 0 ? { enabled: true, channels } : { enabled: false, channels: [] };
}

export function buildXShareUrl({ url, title }: ShareTarget): string {
  return `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;
}

export function buildWeiboShareUrl({ url, title }: ShareTarget): string {
  return `https://service.weibo.com/share/share.php?title=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;
}
