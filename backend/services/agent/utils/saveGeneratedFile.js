import { randomUUID } from "node:crypto"
import { getFromS3 } from "./getFromS3.js"
import { storeTemporaryDownload } from "./temporaryDownloadStore.js"
import { uploadToS3 } from "./uploadToS3.js"

export const saveGeneratedFile = async ({ userId, buffer, filename, contentType, expiresIn = 600 }) => {
    try {
        const objectKey = `generated/${randomUUID()}/${filename}`
        await uploadToS3(objectKey, buffer, contentType)
        const downloadFilename = contentType === "application/pdf"
            || contentType === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            ? filename
            : undefined
        return await getFromS3(objectKey, expiresIn, downloadFilename)
    } catch (error) {
        if (process.env.NODE_ENV === "production") {
            throw error
        }

        console.warn("S3 storage is unavailable; using an authenticated temporary download.", error)
        const downloadId = storeTemporaryDownload(userId, buffer, { contentType, filename })
        const gatewayUrl = (process.env.GATEWAY_PUBLIC_URL || "http://localhost:8100").replace(/\/+$/, "")
        return `${gatewayUrl}/api/agent/download/${downloadId}`
    }
}
