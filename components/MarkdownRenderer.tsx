import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

import { toString } from "mdast-util-to-string";
import type { Root } from "mdast";

function articleLayout(title: string) {
  return () => (tree: Root) => {
    const first = tree.children[0];
    if (first?.type === "heading" && first.depth === 1 && toString(first).trim() === title.trim())
      tree.children.shift();
    let changes = false;
    let index = 0;
    for (const block of tree.children) {
      if (block.type === "heading") {
        changes = /^(qué cambió|cambios|what changed|changes)[:?]?$/i.test(toString(block).trim());
        if (block.depth === 1) block.depth = 2;
        if (block.depth === 2) block.data = {...block.data, hProperties: { id: "section-" + index++ }};
      } else if (block.type === "blockquote" && /^(consejo|tip|nota|note)[:.]/i.test(toString(block).trim())) {
        block.data = {...block.data, hProperties: { className: ["story-tip"] }};
      } else if (changes && block.type === "list" && !block.ordered) {
        block.data = { ...block.data, hProperties: { className: ["release-changes"] } };
      }
    }
  };
}

export default function MarkdownRenderer({ content, articleTitle }: { content: string; articleTitle?: string }) {
  return (
    <ReactMarkdown remarkPlugins={articleTitle ? [remarkGfm, articleLayout(articleTitle)] : [remarkGfm]} rehypePlugins={[rehypeHighlight]}>
      {content}
    </ReactMarkdown>
  );
}
