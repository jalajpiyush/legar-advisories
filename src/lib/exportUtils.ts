import { Document, Paragraph, TextRun, HeadingLevel, Packer, AlignmentType, BorderStyle } from 'docx';
import { marked } from 'marked';

// Helper to save Blob
export const saveFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

export const exportToText = (title: string, markdownContent: string) => {
  // Strip simple markdown for text if we want, or just leave as is.
  // For a basic text export, plain markdown is usually fine, or stripped markdown.
  let plainText = markdownContent.replace(/\*\*(.*?)\*\*/g, '$1');
  plainText = plainText.replace(/\*(.*?)\*/g, '$1');
  plainText = plainText.replace(/#(.*?)\n/g, '$1\n');
  
  const content = `${title}\n\nDate: ${new Date().toLocaleDateString()}\n\n${plainText}\n\n--------------------------------\nLegal Advisories\nAI-assisted legal drafting`;
  
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  saveFile(blob, `${title.replace(/\s+/g, '_')}.txt`);
};

export const exportToMarkdown = (title: string, markdownContent: string) => {
  const content = `# ${title}\n\n*Date: ${new Date().toLocaleDateString()}*\n\n${markdownContent}\n\n---\n*Legal Advisories - AI-assisted legal drafting*`;
  
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  saveFile(blob, `${title.replace(/\s+/g, '_')}.md`);
};

export const exportToWord = async (title: string, markdownContent: string) => {
  // A basic markdown parser for docx
  // We'll split by double newline for paragraphs, then parse bold/italic etc.
  
  const children: any[] = [];
  
  // Title
  children.push(
    new Paragraph({
      text: title,
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 }
    }),
    new Paragraph({
      text: `Date: ${new Date().toLocaleDateString()}`,
      alignment: AlignmentType.RIGHT,
      spacing: { after: 400 }
    })
  );

  const blocks = markdownContent.split('\n\n');
  
  for (const block of blocks) {
    if (block.startsWith('# ')) {
      children.push(new Paragraph({ text: block.replace('# ', ''), heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }));
    } else if (block.startsWith('## ')) {
      children.push(new Paragraph({ text: block.replace('## ', ''), heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 } }));
    } else if (block.startsWith('### ')) {
      children.push(new Paragraph({ text: block.replace('### ', ''), heading: HeadingLevel.HEADING_3, spacing: { before: 240, after: 120 } }));
    } else if (block.startsWith('- ') || block.startsWith('* ')) {
      const listItems = block.split('\n');
      for (const item of listItems) {
        if (item.trim()) {
          children.push(new Paragraph({
            text: item.replace(/^[-*]\s/, ''),
            bullet: { level: 0 }
          }));
        }
      }
    } else if (block.match(/^\d+\.\s/)) {
      const listItems = block.split('\n');
      for (const item of listItems) {
        if (item.trim()) {
          children.push(new Paragraph({
            text: item.replace(/^\d+\.\s/, ''),
            numbering: { reference: "numbered-list", level: 0 }
          }));
        }
      }
    } else {
      // Basic bold parsing inside paragraph
      const runs = [];
      let currentText = "";
      let isBold = false;
      
      const parts = block.split(/(\*\*.*?\*\*)/g);
      for (const part of parts) {
        if (part.startsWith('**') && part.endsWith('**')) {
          runs.push(new TextRun({ text: part.slice(2, -2), bold: true }));
        } else {
          runs.push(new TextRun({ text: part }));
        }
      }
      
      children.push(new Paragraph({ children: runs, spacing: { after: 120 } }));
    }
  }
  
  children.push(
    new Paragraph({
      text: "",
      border: {
        top: { color: "auto", space: 1, style: BorderStyle.SINGLE, size: 6 }
      },
      spacing: { before: 400, after: 120 }
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Legal Advisories", bold: true })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "AI-assisted legal drafting", italics: true })]
    })
  );

  const doc = new Document({
    sections: [{
      properties: {},
      children: children
    }]
  });

  const blob = await Packer.toBlob(doc);
  saveFile(blob, `${title.replace(/\s+/g, '_')}.docx`);
};

export interface LegalPdfOptions {
  chamberName?: string;
  advocateTitle?: string;
  bciEnrollment?: string;
  jurisdiction?: string;
  watermark?: string;
  signature?: boolean;
  returnBytes?: boolean;
}

export const exportToPDF = async (fallbackTitle: string, contentOrHtml: string, options?: LegalPdfOptions) => {
  try {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let y = margin + 12;

    // Retrieve settings or use defaults
    const chamberName = options?.chamberName || localStorage.getItem('legal_advisories_chamber_name') || '';
    const bciEnrollment = options?.bciEnrollment || localStorage.getItem('legal_advisories_bci_enrollment') || '';
    const jurisdiction = options?.jurisdiction || localStorage.getItem('legal_advisories_jurisdiction') || '';
    const advocateTitle = options?.advocateTitle || localStorage.getItem('legal_advisories_advocate_title') || '';
    const advocateName = localStorage.getItem('legal_advisories_advocate_name') || '';
    const chamberAddress = localStorage.getItem('legal_advisories_chamber_address') || '';
    const chamberContact = localStorage.getItem('legal_advisories_chamber_contact') || '';

    // Normalize input: strip HTML tags if HTML is provided, or convert to plain markdown lines
    let textContent = contentOrHtml;
    if (/<[a-z][\s\S]*>/i.test(contentOrHtml)) {
      // Basic HTML to readable structured text
      textContent = contentOrHtml
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
        .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
        .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
        .replace(/<li[^>]*>(.*?)<\/li>/gi, '• $1\n')
        .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
        .replace(/<br\s*[\/]?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"');
    }

    // Extract title from first # heading if present
    let docTitle = fallbackTitle;
    const h1Match = textContent.match(/^#\s+(.+)$/m);
    if (h1Match && h1Match[1].trim()) {
      docTitle = h1Match[1].replace(/[*_#]/g, '').trim();
    }

    const safeFilename = (docTitle || 'Legal_Document').replace(/[^a-zA-Z0-9_-]/g, '_');

    // Letterhead — only what the user actually saved in Settings, nothing invented.
    if (chamberName || advocateName) {
      doc.setFont('times', 'bold'); doc.setFontSize(13); doc.setTextColor(20,20,20);
      doc.text((chamberName || advocateName).toUpperCase(), pageWidth/2, y, {align:'center'}); y += 5;
      const sub = [advocateName && chamberName ? advocateName : '', advocateTitle, bciEnrollment ? `Enrolment No. ${bciEnrollment}` : ''].filter(Boolean).join('  |  ');
      if (sub) { doc.setFont('times','normal'); doc.setFontSize(8.5); doc.setTextColor(90,90,90); doc.text(sub, pageWidth/2, y, {align:'center'}); y += 4.5; }
      const addr = [chamberAddress, chamberContact].filter(Boolean).join('  |  ');
      if (addr) { doc.setFontSize(8.5); doc.text(addr, pageWidth/2, y, {align:'center'}); y += 4.5; }
      doc.setDrawColor(160,130,70); doc.setLineWidth(0.5); doc.line(margin, y, pageWidth-margin, y); y += 7;
    }
    // Document Title Header
    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(20, 20, 20);
    const titleLines = doc.splitTextToSize(docTitle.toUpperCase(), contentWidth);
    doc.text(titleLines, pageWidth / 2, y, { align: 'center' });
    y += titleLines.length * 6 + 3;

    // Header divider line
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    // Meta subheader
    doc.setFont('times', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 100, 100);
    doc.text(`Date of Issue: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`, margin, y);
    if (jurisdiction) doc.text(`Forum: ${jurisdiction}`, pageWidth - margin, y, { align: 'right' });
    y += 8;
    doc.setTextColor(25, 25, 25);

    // Process lines with rigorous line-by-line pagination
    const rawLines = textContent.split('\n');
    const lineHeight = 5.2;

    const checkAndAddPage = (neededSpace = lineHeight) => {
      if (y + neededSpace > pageHeight - margin - 22) {
        doc.addPage();
        y = margin + 14;
        return true;
      }
      return false;
    };

    for (let i = 0; i < rawLines.length; i++) {
      let line = rawLines[i].trim();
      if (!line) {
        y += 3.5;
        continue;
      }

      if (line.startsWith('# ')) {
        const headingText = line.replace(/^#\s+/, '').replace(/\*\*/g, '').trim();
        if (headingText.toUpperCase() === docTitle.toUpperCase()) continue;
        
        checkAndAddPage(9);
        doc.setFont('times', 'bold');
        doc.setFontSize(13);
        const spl = doc.splitTextToSize(headingText, contentWidth);
        for (const sub of spl) {
          checkAndAddPage(6);
          doc.text(sub, margin, y);
          y += 6;
        }
        y += 2.5;
      } else if (line.startsWith('## ')) {
        const headingText = line.replace(/^##\s+/, '').replace(/\*\*/g, '').trim();
        checkAndAddPage(8);
        doc.setFont('times', 'bold');
        doc.setFontSize(12);
        const spl = doc.splitTextToSize(headingText, contentWidth);
        for (const sub of spl) {
          checkAndAddPage(5.5);
          doc.text(sub, margin, y);
          y += 5.5;
        }
        y += 2;
      } else if (line.startsWith('### ')) {
        const headingText = line.replace(/^###\s+/, '').replace(/\*\*/g, '').trim();
        checkAndAddPage(7);
        doc.setFont('times', 'bold');
        doc.setFontSize(11);
        const spl = doc.splitTextToSize(headingText, contentWidth);
        for (const sub of spl) {
          checkAndAddPage(5);
          doc.text(sub, margin, y);
          y += 5;
        }
        y += 2;
      } else if (/^\|.*\|$/.test(line)) {
        if (/^[|:\-\s]+$/.test(line)) continue;
        const cells = line.split('|').map(c=>c.trim().replace(/\*\*/g,'')).filter((c,i,a)=>!(i===0&&!c)&&!(i===a.length-1&&!c));
        const colW = contentWidth / Math.max(1, cells.length);
        doc.setFont('times','normal'); doc.setFontSize(9.5);
        const wrapped = cells.map(c=>doc.splitTextToSize(c, colW-3));
        const rows = Math.max(...wrapped.map(w=>w.length),1);
        checkAndAddPage(rows*4.6+2);
        doc.setDrawColor(200,200,200); doc.setLineWidth(0.2);
        doc.rect(margin, y-4, contentWidth, rows*4.6+2);
        cells.forEach((c,ci)=>{ wrapped[ci].forEach((wl:string,ri:number)=>doc.text(wl, margin+ci*colW+1.5, y+ri*4.6)); if(ci>0) doc.line(margin+ci*colW, y-4, margin+ci*colW, y-4+rows*4.6+2); });
        y += rows*4.6 + 3;
      } else if (/^[-*•]\s+/.test(line)) {
        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        const itemText = line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '').trim();
        const spl = doc.splitTextToSize(itemText, contentWidth - 8);
        checkAndAddPage(spl.length * 5 + 2);
        doc.text('•', margin + 2, y);
        for (let sIdx = 0; sIdx < spl.length; sIdx++) {
          checkAndAddPage(5);
          doc.text(spl[sIdx], margin + 7, y);
          y += 5;
        }
        y += 1.5;
      } else if (/^\d+[\.)]\s+/.test(line)) {
        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        const match = line.match(/^(\d+[\.)])\s+(.*)/);
        const num = match ? match[1] : '';
        const clauseText = (match ? match[2] : line).replace(/\*\*/g, '').trim();
        const spl = doc.splitTextToSize(clauseText, contentWidth - 10);
        checkAndAddPage(spl.length * 5 + 2);
        doc.text(num, margin, y);
        for (let sIdx = 0; sIdx < spl.length; sIdx++) {
          checkAndAddPage(5);
          doc.text(spl[sIdx], margin + 8, y);
          y += 5;
        }
        y += 1.5;
      } else {
        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        const cleanPara = line.replace(/\*\*/g, '').trim();
        const spl = doc.splitTextToSize(cleanPara, contentWidth);
        for (const sub of spl) {
          checkAndAddPage(5.2);
          doc.text(sub, margin, y);
          y += 5.2;
        }
        y += 1.8;
      }
    }

    // Check space for signature & chamber stamp
    if (y > pageHeight - margin - 35) {
      doc.addPage();
      y = margin + 15;
    } else {
      y += 8;
    }

    if (options?.signature !== false) {
    // Advocate Chamber Seal Stamp Box — only with real chamber details
    doc.setDrawColor(180, 50, 50);
    doc.setLineWidth(0.4);
    doc.rect(margin, y, 75, 26);
    doc.setFont('times', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(180, 50, 50);
    doc.text('OFFICIAL ADVOCATE CHAMBER SEAL', margin + 37.5, y + 6, { align: 'center' });
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.text('VERIFIED & CERTIFIED DRAFT', margin + 37.5, y + 11, { align: 'center' });
    if (bciEnrollment) doc.text(`BCI Reg: ${bciEnrollment}`, margin + 37.5, y + 16, { align: 'center' });
    doc.text(`Issued: ${new Date().toLocaleDateString('en-IN')}`, margin + 37.5, y + 21, { align: 'center' });

    // Advocate Signature Block (Right)
    doc.setDrawColor(80, 80, 80);
    doc.setLineWidth(0.3);
    doc.line(pageWidth - margin - 65, y + 14, pageWidth - margin, y + 14);
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 30, 30);
    doc.text('Advocate for the Client', pageWidth - margin - 32.5, y + 19, { align: 'center' });
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.text(advocateName || chamberName || '', pageWidth - margin - 32.5, y + 23, { align: 'center' });
    }

    // Multi-page Running Headers and Footers
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      
      // Running Header
      doc.setFont('times', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(130, 130, 130);
      doc.text('CONFIDENTIAL & PRIVILEGED LEGAL INSTRUMENT', pageWidth / 2, 10, { align: 'center' });
      doc.setLineWidth(0.15);
      doc.setDrawColor(220, 220, 220);
      doc.line(margin, 12, pageWidth - margin, 12);

      // Running Footer
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
      doc.text(chamberName || 'Legal Advisories', margin, pageHeight - 8);
      doc.text(`Page ${p} of ${totalPages}`, pageWidth / 2, pageHeight - 8, { align: 'center' });
      if (bciEnrollment) doc.text(bciEnrollment, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }

    if (options?.returnBytes) return new Uint8Array(doc.output('arraybuffer'));
    doc.save(`${safeFilename}.pdf`);
  } catch (err) {
    console.error("PDF generation error, fallback to text:", err);
    exportToText(fallbackTitle, contentOrHtml.replace(/<[^>]+>/g, ' '));
  }
};

export const markdownToHtml = async (md: string) => {
  return marked.parse(md);
};

export const copyToClipboard = async (content: string) => {
  try {
    await navigator.clipboard.writeText(content);
    return true;
  } catch (err) {
    console.error('Failed to copy', err);
    return false;
  }
};
