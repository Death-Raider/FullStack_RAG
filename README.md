# PDF Question-Answering Workflow with Pinecone, OpenAI, and Python

This project demonstrates a workflow for extracting text from PDFs, generating embeddings with OpenAI, storing them in Pinecone, and using GPT-4o-mini for question answering.

---

## Running

```bash
cd rag-pdf
npm dev run
```

## Features

1. **PDF Text Extraction**

   * Uses a Python script (`extract.py`) with `PyPDF2` to read PDF bytes directly from Node.js.
   * Handles Unicode characters safely (UTF-8).

2. **Embeddings Creation**

   * Uses OpenAI’s `text-embedding-3-large` model.
   * Generates vector embeddings from PDF text and stores them in Pinecone.
   * Note: Pinecone offers its own vector models, but we are using OpenAI embeddings explicitly.

3. **Vector Database (Pinecone)**

   * Stores embeddings for fast retrieval.
   * Allows semantic search over PDF content.

4. **Question Answering**

   * Uses OpenAI GPT-4o-mini model to answer questions based on PDF content retrieved from Pinecone.

5. **API Security Middleware (middleware.ts)**

   * Intercepts all requests to /api/* endpoints.
   * Validates Authorization header using a Bearer token.
   * Returns 401 Unauthorized if the token is missing or incorrect.
   * Ensures only authorized clients can access API endpoints.

---

## Workflow Overview

```mermaid
graph LR
A[PDF File] --> B[Node.js reads PDF bytes]
B --> C[Python script extracts text via stdin]
C --> D[Text returned to Node.js]
D --> E[Split text into chunks]
E --> F[OpenAI text-embedding-3-large generates embeddings]
F --> G[Pinecone stores embeddings]

H[User question] --> I[Retrieve relevant chunks from Pinecone]
I --> J[GPT-4o-mini answers question]
```

---

## File Structure

```
rag-pdf/
│
├─ libs/
│  ├─ chunking.ts            # chunking pdf text
│  ├─ extract.py             # Reading PDF
│  ├─ openai.ts              # openai setup
│  ├─ pinecone.ts            # database setup
│  ├─ scheme.ts              # schema for quering
├─ src/app/
|  ├─ layout.tsx             # auto generated
|  ├─ page.tsx               # Basic UI page
│  └─ api/
│      ├─ ask/
│      │    └─ route.ts      # Handle Queries
│      └─ upload/
│           └─ route.ts      # Handle Database updating
├─ middleware.ts             # API-TOKEN-CHECKER
├─ package.json              # NPM packages
└─ .env.local                # Environment variables
```

---

## Results

![Pinecone Databse Values](pinecone_db.png)
![Website values](website.png)

---

## Python Script (`extract.py`)

```python
import sys
from PyPDF2 import PdfReader
from io import BytesIO

# Ensure UTF-8 output
sys.stdout.reconfigure(encoding='utf-8')

def extract_text_from_bytes(pdf_bytes: bytes) -> str:
    reader = PdfReader(BytesIO(pdf_bytes))
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text

if __name__ == "__main__":
    pdf_bytes = sys.stdin.buffer.read()
    text = extract_text_from_bytes(pdf_bytes)
    print(text)
```

---

## Node.js PDF Extraction Example

```ts
import { spawn } from "child_process";

export async function extractPdfBytes(pdfBuffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonCmd = "python"
    const py = spawn(pythonCmd, ["libs/extract.py"]);

    let stdout = "";
    let stderr = "";

    py.stdout.setEncoding("utf8");
    py.stdout.on("data", (data) => (stdout += data));
    py.stderr.on("data", (data) => (stderr += data));

    py.on("close", (code) => {
      if (code !== 0) reject(new Error(stderr));
      else resolve(stdout.trim());
    });

    py.stdin.write(pdfBuffer);
    py.stdin.end();
  });
}
```

---

## OpenAI Embeddings and GPT Integration

* **Embeddings:** `text-embedding-3-large`
* **Q\&A model:** `gpt-4o-mini`

```ts
import OpenAI from "openai";
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Generate embeddings
const embeddingRes = await openai.embeddings.create({
  model: "text-embedding-3-large",
  input: textChunk,
});

// Question Answering
const response = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    { role: "system", content: "You are a helpful assistant." },
    { role: "user", content: userQuestion }
  ],
});
```

---

## Pinecone Setup

```ts
import { PineconeClient } from "@pinecone-database/pinecone";

const pinecone = new PineconeClient();
await pinecone.init({
  apiKey: process.env.PINECONE_API_KEY,
  environment: process.env.PINECONE_ENV,
});

const index = pinecone.Index("pdf-index");
await index.upsert({ vectors: [{ id: "vec1", values: embeddingVector }] });
```

> Note: Pinecone has its own vector models, but we are using **OpenAI embeddings** separately as required.

---

## Environment Variables (`.env.local`)

```
# Auth for your protected API
API_BEARER_TOKEN=<base token to check>
NEXT_PUBLIC_API_BEARER_TOKEN=<client token>
# OpenAI
OPENAI_API_KEY=sk...

# Pinecone
PINECONE_API_KEY=ps...
PINECONE_ENVIRONMENT=us-east-1
PINECONE_INDEX=index
PINECONE_INDEX_NAME=index-name
```

---

## Dependencies

### Node.js / NPM

```bash
npm install openai @pinecone-database/pinecone typescript ts-node
```

### Python

```bash
pip install PyPDF2
```

or in `requirements.txt`:

```
PyPDF2>=3.0
```

---

## Usage Summary

1. Place your PDF file somewhere accessible.
2. Node reads PDF bytes and pipes them to Python.
3. Python extracts text safely in UTF-8.
4. Node splits text, generates OpenAI embeddings, and upserts into Pinecone.
5. When a user asks a question:

   * Retrieve relevant chunks from Pinecone.
   * Use GPT-4o-mini to answer based on retrieved context.