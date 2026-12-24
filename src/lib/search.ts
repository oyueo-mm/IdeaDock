import type { Idea } from "./model";

const fold = (text: string) => text.normalize("NFC").toLocaleLowerCase();
/** Space-separated words; an idea must contain every one of them. */
export function searchTerms(query: string) {
  return [...new Set(fold(query).split(/\s+/).filter(Boolean))];
}
export function matchesText(text: string, terms: string[]) {
  const value = fold(text);
  return terms.every((term) => value.includes(term));
}
export function ideaText(idea: Idea) {
  return [
    idea.title,
    idea.plain_text,
    ...idea.tags,
    ...idea.links.flatMap((l) => [l.label, l.url]),
    ...(idea.improvements ?? []).map((n) => n.text),
  ].join("\n");
}
/** Starts long text near its first match so the reason for a hit is visible. */
export function snippet(text: string, terms: string[]) {
  if (!terms.length) return text;
  const value = fold(text);
  const hits = terms.map((t) => value.indexOf(t)).filter((i) => i >= 0);
  const at = hits.length ? Math.min(...hits) : 0;
  return at > 40 ? `…${text.slice(at - 20)}` : text;
}
/** Alternating plain and matching pieces, starting with a plain one. */
export function splitMatches(text: string, terms: string[]) {
  if (!terms.length) return [text];
  const pattern = terms
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  return text.normalize("NFC").split(new RegExp(`(${pattern})`, "giu"));
}
/** One stable color per tag name, wherever the tag is shown. */
export function tagColor(tag: string) {
  let hash = 0;
  for (const char of tag) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return `color-${hash % 6}`;
}
