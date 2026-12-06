export const CONTENT_DATE = "2026-12-02";

export function wordCount(text) {
  return String(text || "")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function pageBodyText(page) {
  const parts = [page.intro];
  for (const section of page.sections || []) {
    if (section.h2) parts.push(section.h2);
    parts.push(...(section.paragraphs || []));
    if (section.table) {
      if (section.table.caption) parts.push(section.table.caption);
      parts.push(...(section.table.headers || []));
      for (const row of section.table.rows || []) parts.push(...row);
    }
  }
  return parts.filter(Boolean).join(" ");
}

export function pageBodyWordCount(page) {
  return wordCount(pageBodyText(page));
}
