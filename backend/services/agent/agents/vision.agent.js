import axios from "axios"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { saveGeneratedFile } from "../utils/saveGeneratedFile.js"
import {
    completeFreePollinationsRequest,
    createPollinationsImageRequest,
    deferFreePollinationsRequests,
    releaseFreePollinationsRequest,
    reserveFreePollinationsRequest
} from "../utils/pollinationsImage.js"

const getImageGenerationError = (error) => {
    if (error.status === 429) {
        return error.message
    }

    const status = error.response?.status
    if (status === 429) {
        const retryAfter = Number(error.response.headers?.["retry-after"])
        return Number.isFinite(retryAfter) && retryAfter > 0
            ? `The image provider is rate-limiting requests. Try again in ${retryAfter} seconds.`
            : "The image provider is rate-limiting requests. Please wait before generating another image."
    }
    if (status === 401 || status === 403) {
        return "The image provider rejected its API key. Check POLLINATIONS_API_KEY in the agent service environment."
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        return "Image generation timed out. Please try again."
    }
    if (status >= 500) {
        return "The image provider is temporarily unavailable. Please try again shortly."
    }

    return "Image generation failed. Check the agent service logs and try again."
}

export const visionAgent=async (state) => {

    try {
        await checkAgentLimit(state.userId,"image")
        const imageRequest = createPollinationsImageRequest(state.prompt)
        const freeRequestId = imageRequest.usesFreeEndpoint
            ? reserveFreePollinationsRequest()
            : null

        let imageRes
        try {
            imageRes = await axios.get(imageRequest.url, {
                responseType: "arraybuffer",
                timeout: 120000,
                headers: imageRequest.headers
            })
        } catch (error) {
            if (freeRequestId !== null) {
                if (error.response?.status === 429) {
                    deferFreePollinationsRequests(error.response.headers?.["retry-after"], freeRequestId)
                } else {
                    releaseFreePollinationsRequest(freeRequestId)
                }
            }
            throw error
        }

        if (freeRequestId !== null) {
            completeFreePollinationsRequest(freeRequestId)
        }

        const buffer = Buffer.from(imageRes.data)
        const contentType = (imageRes.headers["content-type"] || "").split(";")[0]
        if (!contentType.startsWith("image/") || buffer.length === 0) {
            throw new Error("Image provider returned an invalid image response")
        }

        const extension = contentType.split("/")[1].replace(/[^a-z0-9]/gi, "") || "png"
        const filename = `image-${Date.now()}.${extension}`
        const downloadUrl = await saveGeneratedFile({
            userId: state.userId,
            buffer,
            filename,
            contentType,
            expiresIn: 10 * 60
        })
        await deductCredits(state.userId, "vision")

        return {
            ...state,
            aiResponse: `
![Generated Image](${downloadUrl})

📥 [Download Image](${downloadUrl})

⏳ Link expires in 10 minutes.`
        }
    } catch (error) {
        console.error("Image generation failed:", error.response?.status, error.message)
        return {
            ...state,
            aiResponse: error.data?.message || getImageGenerationError(error)
        }
    }
}