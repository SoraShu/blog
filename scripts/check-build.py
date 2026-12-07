"""Check the generated site's public URLs after an Astro build."""

import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.feeds = []

    def handle_starttag(self, tag, attrs):
        if tag != "link":
            return
        attrs = dict(attrs)
        if attrs.get("rel") == "canonical":
            self.canonical.append(attrs["href"])
        if attrs.get("type") == "application/rss+xml":
            self.feeds.append(attrs["href"])


def origin(url):
    parts = urlsplit(url)
    return parts.scheme, parts.hostname, parts.port or (443 if parts.scheme == "https" else 80)


def check_build(dist, site):
    def check_origin(url, source):
        if origin(url) != origin(site):
            raise ValueError(f"{source}: unexpected site URL {url}")

    for page in dist.rglob("*.html"):
        links = PageLinks()
        links.feed(page.read_text(encoding="utf-8"))
        if len(links.canonical) != 1:
            raise ValueError(f"{page}: expected one canonical URL")
        check_origin(links.canonical[0], page)
        feed = "/en/rss.xml" if page.relative_to(dist).parts[0] == "en" else "/rss.xml"
        if links.feeds != [feed]:
            raise ValueError(f"{page}: expected one feed {feed}, found {links.feeds}")

    for name in ("rss.xml", "en/rss.xml"):
        channel = ET.parse(dist / name).getroot().find("channel")
        check_origin(channel.findtext("link"), name)
        seen = set()
        for link in channel.findall("item/link"):
            check_origin(link.text, name)
            if link.text in seen:
                raise ValueError(f"{name}: duplicate article URL {link.text}")
            seen.add(link.text)

    index = dist / "sitemap-index.xml"
    for loc in ET.parse(index).findall(".//{*}loc"):
        check_origin(loc.text, index)
        sitemap = dist / urlsplit(loc.text).path.lstrip("/")
        for entry in ET.parse(sitemap).findall(".//{*}loc"):
            check_origin(entry.text, sitemap)

    robots = (dist / "robots.txt").read_text(encoding="utf-8").splitlines()
    sitemaps = [line.removeprefix("Sitemap: ") for line in robots if line.startswith("Sitemap: ")]
    if len(sitemaps) != 1 or urlsplit(sitemaps[0]).path != "/sitemap-index.xml":
        raise ValueError("robots.txt: unexpected sitemap URL")
    check_origin(sitemaps[0], "robots.txt")


if __name__ == "__main__":
    check_build(Path("dist"), sys.argv[1])
