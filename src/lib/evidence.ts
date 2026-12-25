export type Evidence = {
  title: string;
  url?: string;
  passage: string;
  line?: number;
  officialSource?: boolean;
};
export type SourceFile = { name: string; text: string };
export function safeLink(raw: unknown) {
  try {
    const u = new URL(String(raw));
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
  return undefined;
}
export function fileMatches(answer: string, files: SourceFile[], limit=15) {
  const sources: Evidence[] = [];
  for (const match of answer.matchAll(/["“]([^"”\n]{24,500})["”]/gu)) {
    for (const file of files) {
      const index = file.text.indexOf(match[1]);
      if (
        index < 0 ||
        sources.some((s) => s.title === file.name && s.passage === match[1])
      )
        continue;
      sources.push({
        title: file.name,
        passage: match[1],
        line: file.text.slice(0, index).split("\n").length,
      });
      if (sources.length >= limit) return sources;
    }
  }
  return sources;
}
export function webEvidence(meta: any) {
  const result: Evidence[] = [];
  for (const s of meta?.groundingSupports || []) {
    for (const i of s.groundingChunkIndices || []) {
      const web = meta.groundingChunks?.[i]?.web;
      const url = safeLink(web?.uri);
      if (
        !url ||
        !s.segment?.text ||
        result.some((r) => r.url === url && r.passage === s.segment.text)
      )
        continue;
      result.push({
        title: web.title || new URL(url).hostname,
        url,
        passage: s.segment.text,
      });
    }
  }
  return result;
}
export function annotationEvidence(output: any[]) {
  const result: Evidence[] = [];
  for (const item of output) {
    if (item.type !== "message") continue;
    for (const part of item.content || []) {
      for (const a of part.annotations || []) {
        const url = safeLink(a.url);
        if (!url || a.type !== "url_citation") continue;
        const before = part.text.slice(0, a.start_index).trim();
        result.push({
          title: a.title || new URL(url).hostname,
          url,
          passage: before.split("\n").pop()?.slice(-360) || a.title,
        });
      }
    }
  }
  return result;
}
