import { NextResponse } from "next/server"
import { openai } from "../../../../libs/openai"
import { pcIndex } from "../../../../libs/pinecone"
import { chunkText } from "../../../../libs/chunking"
import { spawn } from "child_process";

function extractPdfBytesWithPython(pdfBuffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {

    const pythonCmd = "python";
    const py = spawn(pythonCmd, ["libs/extract.py"]);

    let stdout = "";
    let stderr = "";

    py.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    py.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    py.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`Python exited with code ${code}: ${stderr}`));
      } else {
        resolve(stdout.trim());
      }
    });

    py.stdin.write(pdfBuffer);
    py.stdin.end();
  });
}

export const runtime = "nodejs"

export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const file = form.get("file") as File | null
    if (!file) {
      return NextResponse.json({ error: "file is required" }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    console.log(buffer)
    const text = await extractPdfBytesWithPython(buffer);
    if (!text) {
      return NextResponse.json({ error: "No text extracted" }, { status: 400 })
    }

    const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2)}`

    const chunks = chunkText(text)

    const embeddingModel = "text-embedding-3-large"
    const embeddingsRes = await openai.embeddings.create({
      model: embeddingModel,
      input: chunks,
    })

    const upserts = embeddingsRes.data.map((row, i) => ({
      id: `${docId}_chunk_${i}`,
      values: row.embedding,
      metadata: {
        docId,
        chunk: chunks[i],
        position: i,
      } as Record<string, any>,
    }))

    await pcIndex.upsert(upserts)

    return NextResponse.json({
      ok: true,
      docId,
      chunks: chunks.length,
      message: "PDF processed and embedded.",
    })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err.message || "Upload failed" }, { status: 500 })
  }
}
