/**
 * Server-side KaTeX formula renderer for highlighted case-study equations
 * and inline math spans inside technical detail drawers.
 */

import katex from "katex";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Render a LaTeX expression to static KaTeX HTML at build time with strict error checking.
 */
export function renderLatexToHtml(latex: string, displayMode = true): string {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: true,
    strict: "error",
  });
}

/**
 * Escape plain text and render inline $...$ LaTeX segments via KaTeX so
 * technical detail bullets never display raw ASCII formula strings while
 * leaving currency amounts ($1.40, $5.00, $0/mo) untouched.
 */
export function renderInlineMathText(text: string): string {
  const segments: string[] = [];
  // Require a full numeric token before matching literal currency so decimal or
  // comma-grouped inline LaTeX like $0.80\,\theta$ cannot backtrack to $0 before '.'.
  const pattern =
    /(\$\d+(?:,\d{3})*(?:\.\d+)?(?![.,]\d|\d)(?=[.,;:)\]/?!]|$|\/|[kKmMbB]\b|\s+(?![\\×=<>+\-*/^_])))|\$([^$\n]+?)\$/g;
  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > cursor) {
      segments.push(escapeHtml(text.slice(cursor, start)));
    }
    if (match[1] !== undefined) {
      segments.push(escapeHtml(match[1]));
    } else if (match[2] !== undefined) {
      segments.push(renderLatexToHtml(match[2], false));
    }
    cursor = start + match[0].length;
  }

  if (cursor < text.length) {
    segments.push(escapeHtml(text.slice(cursor)));
  }

  return segments.join("");
}
