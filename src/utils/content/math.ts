/**
 * 检测 Markdown / MDX 源码中是否包含数学公式语法（KaTeX 按需加载 CSS 用）。
 * 先剥离围栏代码块与行内代码，再匹配块级 `$$...$$` 或行内 `$...$`。
 */

const FENCED_CODE = /(```|~~~)[\s\S]*?\1/g;
const INLINE_CODE = /`[^`\n]*`/g;
const BLOCK_MATH = /\$\$[\s\S]+?\$\$/;
const INLINE_MATH = /(?<![\\$])\$(?!\s)(?:\\.|[^$\\\n])+?(?<!\s)\$(?!\d)/;

export function hasMathSyntax(source: string): boolean {
  if (!source) return false;
  const withoutCode = source.replace(FENCED_CODE, "").replace(INLINE_CODE, "");
  return BLOCK_MATH.test(withoutCode) || INLINE_MATH.test(withoutCode);
}
