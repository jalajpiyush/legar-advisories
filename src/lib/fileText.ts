// Browser-side document reading: PDF (pdf.js), DOCX (mammoth), plain text,
// and photos/scans (sent as images for AI vision). Heavy libraries are
// dynamically imported only when a file is actually chosen, so the rest of
// the site stays as light as before.
export interface ExtractedFile {
  name: string;
  kind: 'pdf' | 'docx' | 'text' | 'image' | 'scanned-pdf';
  text: string;
  pages?: number;
  images: string[]; // data URLs for vision (photo / scanned pages)
  truncated: boolean;
}

const MAX_TEXT = 120000;

function canvasToJpeg(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/jpeg', 0.82);
}

async function imageFileToDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) {
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvasToJpeg(canvas);
}

async function extractPdf(file: File, onProgress?: (msg: string) => void): Promise<ExtractedFile> {
  onProgress?.('Loading PDF reader…');
  const pdfjs: any = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages = doc.numPages;
  let text = '';
  for (let p = 1; p <= pages; p++) {
    onProgress?.(`Reading page ${p} of ${pages}…`);
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    let lastY: number | null = null;
    let line = '';
    for (const item of tc.items as any[]) {
      const y = item.transform?.[5];
      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) {
        text += line.trimEnd() + '\n';
        line = '';
      }
      line += item.str + (item.hasEOL ? '\n' : ' ');
      if (y !== undefined) lastY = y;
    }
    text += line.trimEnd() + `\n\n[Page ${p}]\n\n`;
    if (text.length > MAX_TEXT) break;
  }
  text = text.trim();
  // Scanned PDF: almost no embedded text -> render first pages as images
  // and let AI vision read them.
  if (text.replace(/\[Page \d+\]/g, '').trim().length < 80) {
    onProgress?.('This looks like a scanned PDF. Reading the pages as images…');
    const images: string[] = [];
    const upto = Math.min(pages, 4);
    for (let p = 1; p <= upto; p++) {
      const page = await doc.getPage(p);
      const viewport = page.getViewport({ scale: 1.6 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      images.push(canvasToJpeg(canvas));
    }
    return { name: file.name, kind: 'scanned-pdf', text: '', pages, images, truncated: pages > upto };
  }
  return {
    name: file.name, kind: 'pdf', pages, images: [],
    text: text.slice(0, MAX_TEXT), truncated: text.length > MAX_TEXT,
  };
}

async function extractDocx(file: File, onProgress?: (msg: string) => void): Promise<ExtractedFile> {
  onProgress?.('Reading Word document…');
  const mammoth: any = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await (mammoth.extractRawText || mammoth.default?.extractRawText)({ arrayBuffer });
  const text = String(result?.value || '').trim();
  return { name: file.name, kind: 'docx', images: [], text: text.slice(0, MAX_TEXT), truncated: text.length > MAX_TEXT };
}

export async function extractFileText(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<ExtractedFile> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf' || file.type === 'application/pdf') return extractPdf(file, onProgress);
  if (ext === 'docx') return extractDocx(file, onProgress);
  if (file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    onProgress?.('Preparing photo…');
    return { name: file.name, kind: 'image', text: '', images: [await imageFileToDataUrl(file)], truncated: false };
  }
  if (file.type.startsWith('text/') || ['txt', 'md', 'csv', 'json', 'log'].includes(ext)) {
    const text = (await file.text()).trim();
    return { name: file.name, kind: 'text', images: [], text: text.slice(0, MAX_TEXT), truncated: text.length > MAX_TEXT };
  }
  throw new Error('This file type is not supported yet. Please use PDF, Word (.docx), photo (JPG/PNG) or text file.');
}
