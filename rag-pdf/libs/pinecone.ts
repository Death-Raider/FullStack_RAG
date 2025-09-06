import { Pinecone } from "@pinecone-database/pinecone"

export const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
})

export const pcIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME!);
// export const pcIndex = await pinecone.createIndex({
//   name: process.env.PINECONE_INDEX_NAME!,
//   vectorType: 'dense',
//   dimension: 3072,
//   metric: 'cosine',
//   spec: {
//     serverless: {
//       cloud: 'aws',
//       region: process.env.PINECONE_ENVIRONMENT!
//     }
//   },
//   deletionProtection: 'disabled',
//   tags: { environment: 'development' }, 
// });
