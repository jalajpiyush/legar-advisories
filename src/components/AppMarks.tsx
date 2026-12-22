import React from "react";
import { Clipboard } from "lucide-react";
export const tools = [
  "Gmail",
  "Outlook",
  "Google Calendar",
  "Apple Calendar",
  "Microsoft Word",
];
const files = ["gmail", "outlook", "google-calendar", "apple-calendar", "word"];
export function Mark({ id }: { id: number }) {
  return id === 5 ? (
    <Clipboard aria-hidden />
  ) : (
    <img
      className="app-mark"
      alt=""
      draggable={false}
      src={"/apps/" + files[id] + ".svg"}
      width={32}
      height={32}
    />
  );
}
export function Stack({ ids = [0, 1, 4] }: { ids?: number[] }) {
  return (
    <span className="app-stack" aria-hidden>
      {ids.map((id) => (
        <i key={id}>
          <Mark id={id} />
        </i>
      ))}
    </span>
  );
}
export function AppRibbon() {
  return (
    <div className="app-ribbon">
      {[0, 1, 2, 3].map((k) => (
        <div key={k} aria-hidden={k !== 0}>
          {[0, 2, 4, 1, 3].map((id) => (
            <a tabIndex={k ? -1 : 0} key={id} href={"/integrations?tool=" + id}>
              <Mark id={id} />
              {tools[id]}
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}
