import React, { useEffect, useRef, useState } from "react";
import { auth } from "../lib/auth";
export function FilePreview({ file }: { file: File }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [content, show] = useState(""),
    [busy, wait] = useState(false);
  const [image, url] = useState("");
  useEffect(() => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return;
    const link = URL.createObjectURL(file);
    url(link);
    return () => URL.revokeObjectURL(link);
  }, [file]);
  const text =
    file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(file.name);
  async function extract() {
    wait(true);
    try {
      if (text) {
        show((await file.slice(0, 80000).text()) || "Empty file");
        return;
      }
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw Error();
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/extract", {
        method: "POST",
        body,
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) throw Error();
      show((await res.json()).text);
    } catch {
      show(
        "Preview unavailable. Check sign-in, file type and size, then retry.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="truncate max-w-[150px]"
        title={"Preview " + file.name}
        onClick={() => {
          modal.current?.showModal();
          if (text) void extract();
        }}
      >
        {file.name}
      </button>
      <dialog
        ref={modal}
        className="file-preview"
        aria-label="Attachment preview"
      >
        <header>
          <strong>{file.name}</strong>
          <button onClick={() => modal.current?.close()}>Close</button>
        </header>
        <small>
          {Math.ceil(file.size / 1024)} KB · {file.type || "Attachment"}
        </small>
        {image && <img src={image} alt={file.name} />}
        {!text && !image && (
          <p>
            <button disabled={busy} onClick={extract}>
              Upload to workspace server for text preview
            </button>
          </p>
        )}
        {busy ? "Reading…" : <pre>{content}</pre>}
      </dialog>
    </>
  );
}
