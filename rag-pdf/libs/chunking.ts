export function chunkText(
  text: string,
  opts: { maxChars?: number } = {}
): string[] {
  const maxChars = opts.maxChars ?? 1200
  const parts = text
    .replace(/\r/g, "")
    .split(/(?<=[\.\?!])\s+/)
  const chunks: string[] = []
  let current = ""

  for (const p of parts) {
    if ((current + " " + p).length > maxChars) {
      if (current.trim()) chunks.push(current.trim())
      current = p
    } else {
      current = current ? current + " " + p : p
    }
  }
  if (current.trim()) chunks.push(current.trim())
  return chunks
}
