export const maxFiles = 200,
  maxChars = 450000;
export function batches<T extends { text: string }>(files: T[]) {
  const groups: T[][] = [];
  let size = 0;
  for (const file of files) {
    if (
      !groups.length ||
      groups.at(-1)!.length >= 20 ||
      size + file.text.length > 80000
    ) {
      groups.push([]);
      size = 0;
    }
    groups.at(-1)!.push(file);
    size += file.text.length;
  }
  return groups;
}
export function suggest(text: string) {
  if (/compare|redline|differences? between/i.test(text)) return "Compare";
  if (/due diligence|prepare a report|hearing brief/i.test(text))
    return "Tasker";
  if (/research|case law|precedent/i.test(text)) return "Deep research";
  if (/draft|write a|compose/i.test(text)) return "Draft";
  if (/review|risks?|obligations/i.test(text)) return "Review";
  return "";
}
