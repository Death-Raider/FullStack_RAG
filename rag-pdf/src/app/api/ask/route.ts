import { NextResponse } from "next/server"
import { openai } from "../../../../libs/openai"
import { pcIndex } from "../../../../libs/pinecone"
import { AskBody } from "../../../../libs/scheme"

export const runtime = "nodejs"

const SYSTEM_PROMPT = `
You are a helpful assistant. Use ONLY the provided context to answer the user's question.
If the answer is not in the context, say you don't know.
Be concise but complete.
`

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parse = AskBody.safeParse(body)
    if (!parse.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 })
    }
    const { question, docId } = parse.data

    const embed = await openai.embeddings.create({
      model: "text-embedding-3-large",
      input: question,
    })

    const queryVector = embed.data[0].embedding

    const query = await pcIndex.query({
      vector: queryVector,
      topK: 6,
      includeMetadata: true,
      filter: docId ? { docId: { $eq: docId } } : undefined,
    })

    const contexts =
      query.matches
        ?.map((m) => (m.metadata as any)?.chunk as string)
        ?.filter(Boolean) ?? []

    const contextBlock = contexts.length
      ? contexts.map((c, i) => `\n[${i + 1}] ${c}`).join("\n")
      : "No relevant context found."

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content:
            `Context:\n${contextBlock}\n\nQuestion: ${question}\n\nAnswer using only the context above.`,
        },
      ],
      temperature: 0.2,
    })

    const answer = completion.choices[0]?.message?.content?.trim() || "No answer."

    return NextResponse.json({
      ok: true,
      answer,
      references: query.matches?.map((m) => ({
        id: m.id,
        score: m.score,
        position: (m.metadata as any)?.position,
      })) ?? [],
    })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err.message || "Ask failed" }, { status: 500 })
  }
}
