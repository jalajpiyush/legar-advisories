import { PDFParse } from "pdf-parse";
import Tesseract from "tesseract.js";
import mammoth from "mammoth";
export async function extractTextFromBuffer(
  mimeType: string,
  buffer: Buffer,
  name: string,
) {
  const language = process.env.OCR_LANGUAGES === "eng+hin" ? "eng+hin" : "eng";
  try {
    if (mimeType === "application/pdf" || /\.pdf$/i.test(name)) {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        const data = await parser.getText();
        const pages: string[] = [];
        let scans = 0;
        for (const p of data.pages) {
          let text = p.text.trim();
          if (!text) {
            if (++scans > 12) throw Error("Split large scanned PDFs");
            const shot = await parser.getScreenshot({
              partial: [p.num],
              desiredWidth: 1450,
            });
            text = (
              await Tesseract.recognize(
                Buffer.from(shot.pages[0].data),
                language,
              )
            ).data.text.trim();
          }
          pages.push("[Page " + p.num + "]\n" + (text || "[No readable text]"));
        }
        return pages.join("\n\n");
      } finally {
        await parser.destroy();
      }
    }
    if (mimeType.includes("wordprocessingml.document") || /\.docx$/i.test(name))
      return (await mammoth.extractRawText({ buffer })).value;
    if (mimeType.startsWith("image/") || /\.(png|jpe?g)$/i.test(name))
      return (await Tesseract.recognize(buffer, language)).data.text;
    if (buffer.includes(0)) throw Error("Binary file");
    return buffer.toString("utf8");
  } catch {
    return "[Could not extract text]";
  }
}
