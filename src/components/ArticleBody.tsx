import { splitArticleBlocks } from "@/lib/writing";
import { ArticleDiagram } from "./ArticleDiagrams";
import { InteractiveWidget } from "./InteractiveWidget";

interface ArticleBodyProps {
  htmlBody: string;
}

/**
 * Renders an essay or field note while interleaving inline SVG schematics
 * and live interactive browser widgets at the exact point referenced in prose.
 */
export function ArticleBody({ htmlBody }: ArticleBodyProps) {
  const blocks = splitArticleBlocks(htmlBody);

  return (
    <div className="space-y-2">
      {blocks.map((block, index) => {
        if (block.type === "diagram") {
          return <ArticleDiagram key={`diagram-${block.id}-${index}`} id={block.id} />;
        }
        if (block.type === "widget") {
          return (
            <div key={`widget-${block.widget}-${index}`} className="my-8">
              <InteractiveWidget widget={block.widget} mode="article" />
            </div>
          );
        }
        if (block.type === "derivation") {
          return (
            <details
              key={`derivation-${index}`}
              className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 sm:p-5"
            >
              <summary className="cursor-pointer font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {block.summary}
              </summary>
              <div
                className="article-prose mt-4 border-t border-[var(--border)] pt-4 text-sm"
                dangerouslySetInnerHTML={{ __html: block.html }}
              />
            </details>
          );
        }
        return (
          <div
            key={`html-${index}`}
            className="article-prose"
            dangerouslySetInnerHTML={{ __html: block.html }}
          />
        );
      })}
    </div>
  );
}
