import { getLocalizedPath, type Locale } from "@/i18n";

export function getTagSlug(tag: string): string {
  // Keep existing readable segments (e.g. C++). Reserve index and HTML asset routes.
  const readable = /^[\p{L}\p{N}_+-][\p{L}\p{N}._+-]*$/u.test(tag);
  if (readable && tag === tag.normalize() && tag !== "index" && !tag.endsWith(".html")) {
    return tag;
  }
  return "~" + Buffer.from(tag, "utf8").toString("base64url");
}

export function getTagPath(tag: string, locale: Locale): string {
  return getLocalizedPath(`/tags/${getTagSlug(tag)}`, locale);
}
