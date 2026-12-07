import { getCollection, type CollectionEntry } from "astro:content";
import { slug } from "github-slugger";
import { posix } from "node:path";
import { parsePostId, type Locale } from "@/i18n";

type Post = CollectionEntry<"blog">;

// Match Astro's existing public slugs while keeping the source path as the collection ID.
function getRouteId(post: Post) {
  const stem = post.id.replace(/\.mdx?$/, "");
  const id = post.data.slug || stem.split("/")
    .map((part) => slug(part))
    .join("/")
    .replace(/\/index$/, "");
  return parsePostId(id);
}

export async function getPostsForLocale(locale: Locale) {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  const groups = new Map<string, Partial<Record<Locale, Post>>>();
  for (const post of posts) {
    const { baseId, locale: language } = getRouteId(post);
    if (!baseId) throw new Error(`Missing article slug for ${post.id}`);
    const group = groups.get(baseId) ?? {};
    const existing = group[language] ?? group[language === "en" ? "zh-CN" : "en"];
    if (existing && (group[language] || posix.dirname(existing.id) !== posix.dirname(post.id))) {
      throw new Error(
        `Duplicate article URL /posts/${baseId}: ${existing.id} and ${post.id}. ` +
        "Give unrelated articles distinct slugs and keep translations in the same directory."
      );
    }
    group[language] = post;
    groups.set(baseId, group);
  }

  const alternate = locale === "en" ? "zh-CN" : "en";
  return Array.from(groups, ([baseId, group]) => ({
    baseId,
    post: (group[locale] ?? group[alternate])!,
    hasAlternate: Boolean(group[locale] && group[alternate]),
    showingFallback: !group[locale],
  })).sort((a, b) => b.post.data.pubDate.valueOf() - a.post.data.pubDate.valueOf());
}
