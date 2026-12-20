import { QdrantVectorStore } from "@langchain/qdrant";
import { QdrantClient } from "@qdrant/js-client-rest";
import { embeddings } from "./embeddings.js";
import dotenv from "dotenv"
dotenv.config()
export const vectorStore = async (docs, collectionName) => {
    const isLocal = process.env.QDRANT_MODE === "local"
        || (!process.env.QDRANT_MODE && process.env.NODE_ENV !== "production")
    const url = isLocal ? "http://127.0.0.1:6333" : process.env.QDRANT_URL
    if (!url) {
        throw new Error("QDRANT_URL is required when QDRANT_MODE is not local")
    }

    const client = new QdrantClient({
        url,
        ...(!isLocal && process.env.QDRANT_API_KEY ? { apiKey: process.env.QDRANT_API_KEY } : {}),
        checkCompatibility: false
    })

    return await QdrantVectorStore.fromDocuments(docs, embeddings, {
        client,
        collectionName
    });
}