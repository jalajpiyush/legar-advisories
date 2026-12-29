import { Marked } from "marked";
import { brandName, isDelAlphaHost } from "./brand";
export interface PrintSettings {
  court?: boolean;
  fontFamily?: string;
  fontSize?: string;
  lineSpacing?: string;
  pageMargin?: string;
}
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const parser = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html(t) {
      return escape(t.raw);
    },
    image(t) {
      return escape(t.text);
    },
    link(t) {
      return this.parser.parseInline(t.tokens) + " (" + escape(t.href) + ")";
    },
    list(t) {
      return t.items
        .map((item) => {
          const marker = t.ordered
            ? item.raw.trimStart().match(/^\d+[.)]/)?.[0] || ""
            : "•";
          const html = this.parser.parse(item.tokens);
          const label = '<span class="number">' + marker + "</span>";
          return (
            '<div class="item">' +
            (html.startsWith("<p>")
              ? "<p>" + label + html.slice(3)
              : label + html) +
            "</div>"
          );
        })
        .join("");
    },
  },
});
export function courtHTML(
  title: string,
  content: string,
  options: PrintSettings = {},
) {
  const court = options.court !== false;
  const side = court
    ? 40
    : options.pageMargin === "compact"
      ? 18
      : options.pageMargin === "wide"
        ? 32
        : 24;
  const family =
    court || options.fontFamily === "serif"
      ? '"Times New Roman","Liberation Serif",serif'
      : options.fontFamily === "mono"
        ? "monospace"
        : "Arial,sans-serif";
  const size = court
    ? 14
    : options.fontSize === "sm"
      ? 11
      : options.fontSize === "lg"
        ? 14
        : 12;
  const leading = court
    ? 1.5
    : options.lineSpacing === "normal"
      ? 1.2
      : options.lineSpacing === "double"
        ? 2
        : 1.5;
  const body = parser.parse(content.trim(), { async: false });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${escape(title)}</title><style>
 @page{size:A4;margin:20mm ${side}mm;@bottom-center{content:counter(page) " / " counter(pages);font:11pt "Times New Roman",serif}}
 *{box-sizing:border-box}body{margin:0;color:#111;font:${size}pt/${leading} ${family};overflow-wrap:anywhere;font-variant-numeric:lining-nums tabular-nums}
 h1,h2,h3,h4,h5,h6{font-weight:700;font-size:1em;break-after:avoid;margin:1em 0 .5em;line-height:1.35}
 h1{text-align:center;margin-top:0;font-size:${court ? 14 : 19}pt}h2{text-align:center}
 p{margin:0 0 9pt;orphans:3;widows:3;text-align:justify}
 .item{padding-left:2.5em;position:relative;margin:0 0 8pt}.number{display:inline-block;margin-left:-2.5em;width:2.5em;font-weight:600;text-align:left;white-space:nowrap}
 blockquote{margin:10pt 0 10pt 15mm;font-size:12pt;line-height:1}
 pre,code{font:inherit;white-space:pre-wrap}
 table{border-collapse:collapse;width:100%;margin:12pt 0;font-size:12pt;line-height:1.3}
 td[align=right],th[align=right]{text-align:right}th,td{border:.65pt solid #777;padding:5pt;text-align:left;vertical-align:top}
 tr{break-inside:avoid}thead{display:table-header-group}th{background:#f2f1ee}
 header{display:flex;align-items:center;gap:9pt;padding-bottom:10pt;border-bottom:1pt solid #222;margin-bottom:22pt;font: bold 16pt Georgia,serif;break-after:avoid}
 header b{display:grid;place-items:center;background:#151515;color:white;width:26pt;height:26pt;border-radius:5pt;font: bold 20pt Georgia,serif}
 small{margin-left:auto;font:9pt Arial;letter-spacing:.25pt;color:#56534f}
 *{print-color-adjust:exact}
 </style></head><body>${court ? "" : `<header><b>${isDelAlphaHost ? '<img src="/delalpha-logo-white.svg" alt="Del Alpha" style="width:20pt;height:auto">' : "L"}</b>${brandName}<small>REVIEW COPY</small></header>`}
 ${!/^#\s/.test(content.trim()) && title.trim() ? "<h1>" + escape(title) + "</h1>" : ""}${body}</body></html>`;
}
export async function printDraft(
  title: string,
  content: string,
  options: PrintSettings,
) {
  const frame = document.createElement("iframe");
  frame.style.cssText =
    "position:fixed;left:-200vw;width:210mm;height:297mm;border:0";
  frame.title = "Document print copy";
  frame.srcdoc = courtHTML(title, content, options);
  frame.onload = () => {
    const win = frame.contentWindow!;
    win.onafterprint = () => frame.remove();
    win.focus();
    win.print();
    setTimeout(() => frame.remove(), 120000);
  };
  document.body.append(frame);
}
