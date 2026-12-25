import remarkGfm from "remark-gfm";
import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

// Streaming ke dauraan aadha markdown aata hai (jaise "**Section 4" bina
// band hue). Sirf display ke liye band kar do taaki raw ** / ``` symbols
// na dikhein; asal text/final message bilkul nahi badalta.
export function streamingMarkdown(text: string): string {
  let shown = text;
  // Aakhri line sirf marker hai (##, -, *, >) to agla chunk aane tak chhupao.
  shown = shown.replace(/\n[ \t]*(#{1,6}|[-*+]|>|`{1,3})[ \t]*$/, "\n");
  if (shown === "*" || shown === "**") return "";
  const fences = (shown.match(/```/g) || []).length;
  if (fences % 2 === 1) return shown + "\n```";
  const bolds = (shown.match(/\*\*/g) || []).length;
  if (bolds % 2 === 1) shown += "**";
  else if (shown.endsWith("*") && !shown.endsWith("**"))
    shown = shown.slice(0, -1); // aadha ** marker
  const ticks = (shown.match(/`/g) || []).length;
  if (ticks % 2 === 1) shown += "`";
  return shown;
}

export function AnswerText({
  text,
  fresh,
  streaming = false,
}: {
  text: string;
  fresh: boolean;
  streaming?: boolean;
}) {
  const [end, setEnd] = useState(() =>
    fresh && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : text.length,
  );
  useEffect(() => {
    if (!fresh) {
      setEnd(text.length);
      return;
    }
    const start = performance.now();
    let frame: number;
    const step = (time: number) => {
      const fraction = Math.min(
        1,
        (time - start) / Math.min(1300, 280 + text.length * 1.2),
      );
      const length = Math.ceil(text.length * fraction);
      setEnd(length);
      if (length < text.length) frame = requestAnimationFrame(step);
    };
    if (end < text.length) frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [fresh, text]);
  // fresh=false par pura text turant (streaming mein purani length par
  // kata hua text ek frame peeche na rahe); fresh animation waisa hi hai.
  const shown = streaming
    ? streamingMarkdown(text)
    : fresh
      ? text.slice(0, end)
      : text;
  return (
    <div className="answer-text" aria-busy={streaming || (fresh && end < text.length)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          img: () => null,
          a: ({ href, children }) =>
            href?.startsWith("https://") ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ) : (
              <>{children}</>
            ),
        }}
      >
        {shown}
      </ReactMarkdown>
    </div>
  );
}
