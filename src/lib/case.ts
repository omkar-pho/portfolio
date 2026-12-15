// Helpers for the case-study pages (src/components/case).
import type { CollectionEntry } from "astro:content";

export type Case = CollectionEntry<"cases">["data"];
export type Block = Case["blocks"][number];
/** a picture as the content files list it: [file, width, height, alt] or [file, width, height, caption, alt] */
export type Pic = [string, number, number, string, ...unknown[]];

/** every picture a case study uses, by file, the first time it appears (Highlights reuses their sizes and words) */
export function collectPics(c: unknown) {
  const pics: Record<string, any[]> = {};
  (function walk(v: unknown) {
    if (Array.isArray(v)) {
      if (typeof v[0] === "string" && v[0].indexOf("img/") === 0 && !pics[v[0]]) pics[v[0]] = v;
      v.forEach(walk);
    } else if (v && typeof v === "object") Object.values(v).forEach(walk);
  })(c);
  return pics;
}

/** every picture file a case study uses, in order: the page fetches these ahead of the reader */
export function caseImages(c: unknown) {
  const out: string[] = [];
  (function walk(v: unknown) {
    if (typeof v === "string") { if (/^img\/[\w.-]+\.(webp|jpg)$/.test(v) && out.indexOf(v) < 0) out.push(v); }
    else if (v && typeof v === "object") for (const k in v as object) walk((v as any)[k]);
  })(c);
  return out;
}

/** a short title and a line for a Highlights caption, from a picture's own words */
export function words(x: any[]): [string, string] {
  if (Array.isArray(x[3])) return [x[3][0].replace(/\.$/, ""), x[3][1]];
  if (x.length > 4) return [x[3], x[4]];
  const t = String(x[3]), at = t.indexOf(": ");
  if (at < 0) return ["", t];
  const line = t.slice(at + 2);
  return [t.slice(0, at).replace(/^Final /, "").replace(/ screen$/, ""), line.charAt(0).toUpperCase() + line.slice(1)];
}
export function alt(x: any[]): string { return x.length > 4 ? x[4] : Array.isArray(x[3]) ? x[3].join(" ") : x[3]; }

/** reading time: about 220 words a minute, plus a few seconds for each picture */
export function mins(html: string) {
  const w = (html.replace(/<[^>]+>/g, " ").match(/\S+/g) || []).length, pics = (html.match(/<img /g) || []).length;
  return Math.max(1, Math.round(w / 220 + pics * 4 / 60));
}

/** the moves of a "Key decisions" block in the order they appear (grouped by goal when it has goals) */
export function movesInOrder(b: Extract<Block, { type: "moves" }>) {
  return b.goals ? b.goals.flatMap((_, gi) => b.items.filter((m) => m.g === gi)) : b.items;
}
