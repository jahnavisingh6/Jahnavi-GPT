export function chunkText(text: string, maxChars = 850) {
  const cleaned = text.replace(/\r\n/g, "\n").trim();

  if (!cleaned) {
    return [];
  }

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if (paragraph.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }

      for (let start = 0; start < paragraph.length; start += maxChars) {
        chunks.push(paragraph.slice(start, start + maxChars).trim());
      }

      continue;
    }

    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;

    if (candidate.length > maxChars && current) {
      chunks.push(current.trim());
      current = paragraph;
      continue;
    }

    current = candidate;
  }

  if (current) {
    chunks.push(current.trim());
  }

  return chunks;
}
