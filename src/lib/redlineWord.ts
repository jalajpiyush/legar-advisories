import {
  Document,
  Packer,
  Paragraph,
  InsertedTextRun,
  DeletedTextRun,
  TextRun,
  type ParagraphChild,
} from "docx";
import { brandName } from "./brand";
export function redlineWord(
  parts: ReadonlyArray<{ value: string; added?: boolean; removed?: boolean }>,
  rejected: number[],
) {
  const date = new Date().toISOString(),
    skip = new Set(rejected);
  let id = 0;
  const children: ParagraphChild[] = [];
  parts.forEach((part, i) => {
    if (skip.has(i) && part.added) return;
    part.value.split(/\r?\n/).forEach((text, j) => {
      const options = {
        text,
        break: j ? 1 : 0,
        author: brandName,
        date,
        id: ++id,
      };
      children.push(
        skip.has(i) || (!part.added && !part.removed)
          ? new TextRun({ text, break: options.break })
          : part.added
            ? new InsertedTextRun(options)
            : new DeletedTextRun(options),
      );
    });
  });
  return Packer.toBlob(
    new Document({
      features: { trackRevisions: true },
      sections: [{ children: [new Paragraph({ children })] }],
    }),
  );
}
