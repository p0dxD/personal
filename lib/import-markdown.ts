import type { Parent, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";

export const maxMarkdownBytes = 200 * 1024;
const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkStringify);

// Remove resources from the syntax tree before the first render. Fenced code
// examples remain literal text, including examples containing HTML.
function clean(parent: Parent): boolean {
  let changed = false;
  const children: RootContent[] = [];
  for (const node of parent.children) {
    if (node.type === "html") {
      changed = true;
      continue;
    }
    if (node.type === "image" || node.type === "imageReference") {
      changed = true;
      if (node.alt) children.push({ type: "text", value: node.alt });
      continue;
    }
    if ("children" in node && clean(node)) changed = true;
    if ((node.type === "link" || node.type === "definition") &&
        !/^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(node.url)) {
      changed = true;
      if (node.type === "link") children.push(...node.children);
      continue;
    }
    children.push(node);
  }
  parent.children = children;
  return changed;
}

export function parseMarkdown(source: string, fallbackTitle: string) {
  if (new TextEncoder().encode(source).length > maxMarkdownBytes)
    throw new Error("El archivo supera los 200 KiB.");
  if (source.includes("\0")) throw new Error("El archivo contiene datos binarios.");
  const tree = markdown.parse(source);
  const sanitized = clean(tree);
  const first = tree.children[0];
  let title = fallbackTitle.trim();
  if (first?.type === "heading" && first.depth === 1) {
    title = toString(first).trim() || title;
    tree.children.shift();
  }
  const content = markdown.stringify(tree).trim();
  if (!content) throw new Error("Falta contenido para el borrador. Revise el archivo.");
  // Rendering parses the serialized text again. Reject ambiguous input if
  // normalization introduced a resource that was not in the original tree.
  if (clean(markdown.parse(content)))
    throw new Error("El formato es ambiguo. Revise los enlaces y las imágenes del archivo.");
  return { title, content, sanitized };
}
