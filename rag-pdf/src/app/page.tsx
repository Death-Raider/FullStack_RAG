"use client"

import { useState } from "react"

export default function Home() {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [docId, setDocId] = useState<string>("")
  const [question, setQuestion] = useState("")
  const [answer, setAnswer] = useState<string>("")
  const [busyAsk, setBusyAsk] = useState(false)
  const [chunks, setChunks] = useState<number | null>(null)
  const token = process.env.NEXT_PUBLIC_DUMMY as string // not used; we’ll set header inline

  const onUpload = async () => {
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_API_BEARER_TOKEN ?? ""}`,
        },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Upload failed")
      setDocId(data.docId)
      setChunks(data.chunks)
    } catch (e: any) {
      alert(e.message || "Upload error")
    } finally {
      setUploading(false)
    }
  }

  const onAsk = async () => {
    if (!question) return
    setBusyAsk(true)
    setAnswer("")
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_API_BEARER_TOKEN ?? ""}`,
        },
        body: JSON.stringify({ question, docId: docId || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Ask failed")
      setAnswer(data.answer)
    } catch (e: any) {
      alert(e.message || "Ask error")
    } finally {
      setBusyAsk(false)
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold mb-6">PDF → RAG (Protected API)</h1>

        <section className="mb-8 rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="font-semibold mb-3">1) Upload PDF</h2>
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={onUpload}
              disabled={!file || uploading}
              className="rounded-xl px-4 py-2 bg-black text-white disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </div>
          {docId && (
            <p className="mt-3 text-sm text-gray-600">
              Uploaded <b>{chunks}</b> chunks. <span className="font-mono">docId:</span> {docId}
            </p>
          )}
        </section>

        <section className="mb-8 rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="font-semibold mb-3">2) Ask a question</h2>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            placeholder="Ask something grounded in your PDF…"
            className="w-full rounded-xl border p-3"
          />
          <div className="mt-3 flex gap-2">
            <button
              onClick={onAsk}
              disabled={!question || busyAsk}
              className="rounded-xl px-4 py-2 bg-indigo-600 text-white disabled:opacity-50"
            >
              {busyAsk ? "Thinking..." : "Ask"}
            </button>
          </div>
          Result: {answer && (
            <div className="mt-4 rounded-xl border p-3 bg-gray-50 whitespace-pre-wrap">
              {answer}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
