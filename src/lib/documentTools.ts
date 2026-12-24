export function redact(text: string, terms: string) {
  const literals = terms
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const auto =
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b[a-z]{5}\d{4}[a-z]\b|\+?\d(?:[ ().-]*\d){9,18}/;
  if (!literals.length)
    return text.replace(new RegExp(auto, "gi"), "[REDACTED]");
  return text
    .replace(new RegExp(literals.join("|"), "gi"), "[REDACTED]")
    .replace(new RegExp(auto, "gi"), "[REDACTED]");
}
export function downloadText(text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = "redacted.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
