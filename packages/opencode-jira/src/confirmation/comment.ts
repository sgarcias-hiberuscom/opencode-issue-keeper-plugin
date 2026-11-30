import type { JsonValue } from "../core/proposals.js";

const elements = new Map([
  ["paragraph", "p"], ["blockquote", "blockquote"], ["bulletList", "ul"], ["listItem", "li"],
  ["table", "table"], ["tableRow", "tr"], ["tableHeader", "th"], ["tableCell", "td"],
]);
const marks = new Map([["strong", "strong"], ["em", "em"], ["code", "code"]]);
const object = (value: JsonValue | undefined): Record<string, JsonValue> | undefined =>
  value && typeof value === "object" && !Array.isArray(value) ? value : undefined;

export function renderComment(document: JsonValue, escape: (text: string) => string): string {
  function render(value: JsonValue, depth: number): string {
    const node = object(value);
    if (!node || depth > 32 || typeof node.type !== "string") return "";
    const attrs = object(node.attrs);
    if (node.type === "text" && typeof node.text === "string") {
      let html = escape(node.text);
      for (const markValue of Array.isArray(node.marks) ? node.marks : []) {
        const mark = object(markValue);
        if (typeof mark?.type !== "string") continue;
        const tag = marks.get(mark.type);
        if (tag) html = `<${tag}>${html}</${tag}>`;
        else if (mark.type === "link") {
          const href = object(mark.attrs)?.href;
          if (typeof href === "string" && /^https?:\/\//i.test(href)) html = `<span class="comment-link" title="${escape(href)}">${html}</span>`;
        }
      }
      return html;
    }
    if (node.type === "mention" && typeof attrs?.text === "string") return `<span class="comment-mention">@${escape(attrs.text.replace(/^@/, ""))}</span>`;
    if (node.type === "hardBreak") return "<br>";
    const content = Array.isArray(node.content) ? node.content.map((child) => render(child, depth + 1)).join("") : "";
    if (node.type === "doc") return content;
    if (node.type === "codeBlock") return `<pre><code>${content}</code></pre>`;
    if (node.type === "heading" && typeof attrs?.level === "number" && Number.isInteger(attrs.level) && attrs.level >= 1 && attrs.level <= 6) {
      return `<h${attrs.level}>${content}</h${attrs.level}>`;
    }
    if (node.type === "orderedList") {
      const order = typeof attrs?.order === "number" && Number.isSafeInteger(attrs.order) && attrs.order >= 0 ? attrs.order : 1;
      return `<ol${order === 1 ? "" : ` start="${order}"`}>${content}</ol>`;
    }
    const tag = elements.get(node.type);
    return tag ? `<${tag}>${content}</${tag}>` : "";
  }
  return render(document, 0);
}
