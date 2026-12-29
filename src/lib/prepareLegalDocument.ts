// Extract in the browser so Cloudflare does not need native PDF/Word libraries.
const MAX_TEXT = 40_000;
const MAX_PAGES = 50;
const MAX_SCAN_PAGES = 4;

export async function prepareLegalDocument(file: File) {
  const name = file.name;
  const lower = name.toLowerCase();
  let text = "", truncated = false;
  const images: string[] = [];
  if (lower.endsWith(".pdf")) {
    const pdfjs = await import("pdfjs-dist");
    const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    try {
      const pages = Math.min(doc.numPages, MAX_PAGES);
      truncated = doc.numPages > pages;
      for (let i = 1; i <= pages; i++) {
        if (text.length >= MAX_TEXT) { truncated = true; break; }
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map(item => "str" in item ? item.str : "").join(" ").trim();
        if (pageText) text += `\n[Page ${i}]\n${pageText}\n`;
        else if (images.length < MAX_SCAN_PAGES) {
          const original = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(2, 1600 / Math.max(original.width, original.height)) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Unable to read PDF scan.");
          await page.render({ canvasContext: context, viewport }).promise;
          images.push(canvas.toDataURL("image/jpeg", 0.8));
        } else truncated = true;
      }
    } finally { await doc.destroy(); }
  } else if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
    // Raw text extraction does not analyse embedded images or visual layout.
  } else if (/\.(txt|md|csv|json|log)$/.test(lower) || file.type.startsWith("text/")) {
    text = await file.text();
  } else if (/^image\/(png|jpeg|webp)$/.test(file.type)) {
    images.push(await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Unable to read image."));
      reader.readAsDataURL(file);
    }));
  } else throw new Error("Use a PDF, DOCX, text file, PNG, JPEG or WebP image.");
  if (!text.trim() && !images.length) throw new Error("No readable text or scan was found.");
  return { name, text: text.slice(0, MAX_TEXT), images, truncated: truncated || text.length > MAX_TEXT };
}
