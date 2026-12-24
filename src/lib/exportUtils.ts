import { Table,TableCell,TableRow,WidthType,Document, Paragraph, TextRun, HeadingLevel, Packer, AlignmentType, BorderStyle } from 'docx';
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

export const buildWord = async (title: string, markdownContent: string) => {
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
    const tokens=block.includes("|")?marked.lexer(block):[]
    if(tokens.length===1&&tokens[0].type==="table"){
      const table=tokens[0]
      children.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},
        rows:[table.header,...table.rows].map((cells,index)=>new TableRow({tableHeader:index===0,
          children:cells.map(cell=>new TableCell({children:[new Paragraph({children:[new TextRun({text:cell.text.replaceAll("**",""),bold:index===0})]})]}))}))}))
    } else if (block.startsWith('# ')) {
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

  return Packer.toBlob(doc);
};
export const exportToWord=async(title:string,markdownContent:string)=>{
  const blob=await buildWord(title,markdownContent);
  saveFile(blob, `${title.replace(/\s+/g, '_')}.docx`);
};

export async function exportToPDF(title:string,content:string,settings:import("./courtLayout").PrintSettings={court:true}){
 const {auth}=await import("./auth")
 const token=await auth.currentUser?.getIdToken()
 if(!token)throw Error("Sign in to export")
 const r=await fetch("/api/studio/pdf",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({title,content,settings})})
 if(!r.ok||!r.headers.get("content-type")?.includes("application/pdf"))throw Error("PDF unavailable")
 saveFile(await r.blob(),(title.trim()||"Document").replace(/[^\p{L}\p{M}\p{N}._-]+/gu,"_").slice(0,100)+".pdf")
}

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
