import remarkGfm from "remark-gfm";
import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export function AnswerText({ text, fresh }: { text: string; fresh: boolean }) {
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
  return (
    <div className="answer-text" aria-busy={end < text.length}>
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
        {text.slice(0, end)}
      </ReactMarkdown>
    </div>
  );
}
