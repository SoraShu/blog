import rss from "@astrojs/rss";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { render } from "astro:content";
import mdxRenderer from "@astrojs/mdx/server.js";
import reactRenderer from "@astrojs/react/server.js";
import sanitizeHtml from "sanitize-html";
import { SITE_TITLE, SITE_DESCRIPTION, SITE_LANGUAGE } from "@/config/site.config";
import { getLocalizedPath, type Locale } from "@/i18n";
import { getPostsForLocale } from "./posts";

export async function buildFeed(site: URL, locale: Locale) {
  const posts = await getPostsForLocale(locale);
  const container = await AstroContainer.create();
  container.addServerRenderer({ renderer: reactRenderer });
  container.addServerRenderer({ renderer: mdxRenderer });
  container.addClientRenderer({ name: "@astrojs/react", entrypoint: "@astrojs/react/client.js" });

  const items = [];
  for (const { baseId, post, showingFallback } of posts) {
    if (locale === "zh-CN" && showingFallback) continue;
    const link = getLocalizedPath(`/posts/${baseId}/`, locale);
    const { Content } = await render(post);
    const html = await container.renderToString(Content, { request: new Request(new URL(link, site)) });
    items.push({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link,
      content: sanitizeHtml(html, { allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"] }),
      author: post.data.author,
    });
  }

  return rss({
    site,
    title: locale === "en" ? `${SITE_TITLE} (English)` : SITE_TITLE,
    description: SITE_DESCRIPTION,
    items,
    customData: `<language>${locale === "en" ? "en" : SITE_LANGUAGE}</language>`,
  });
}
