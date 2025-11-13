export function extractTextFromFile(buffer: Buffer, filename: string): string {
  const text = buffer.toString('utf-8');
  return text;
}

export function extractUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/g;
  const matches = text.match(urlRegex);
  return matches ? Array.from(new Set(matches)) : [];
}
