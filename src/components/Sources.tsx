import React from "react";
import { Evidence, safeLink } from "../lib/evidence";
export function Sources({
  sources = [],
  requested,
  suggestions,
}: {
  sources?: Evidence[];
  requested?: boolean;
  suggestions?: string;
}) {
  const valid = (Array.isArray(sources) ? sources : []).filter(
    (s) => s && (s.url ? safeLink(s.url) : s.line),
  );
  if (!valid.length && !requested && !suggestions) return null;
  return (
    <details className="answer-sources compact-sources">
      <summary>{valid.length ? `Sources (${valid.length})` : "Sources unavailable"}</summary>
      {requested && !valid.some((s) => s.url) && (
        <p>
          Unverified · No linked web sources returned. Check this answer
          independently.
        </p>
      )}
      {valid.map((s, i) => (
        <div key={i}>
          {s.url ? (
            <a href={safeLink(s.url)} target="_blank" rel="noopener noreferrer">
              [{i + 1}] {s.title} ↗
            </a>
          ) : (
            <b>
              [{i + 1}] {s.title} · Extracted line {s.line}
            </b>
          )}
          <p>
            {s.url
              ? s.officialSource ? "Official-domain citation · review supporting authority" : "Needs review · linked source only"
              : "Passage verified · review interpretation"}{" "}
            · {s.passage}
          </p>
        </div>
      ))}
      {suggestions && (
        <iframe
          title="Google Search suggestions"
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          srcDoc={
            '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; img-src data:"><base target="_blank">' +
            suggestions
          }
        />
      )}
    </details>
  );
}
