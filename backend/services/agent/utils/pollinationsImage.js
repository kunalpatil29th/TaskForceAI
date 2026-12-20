const freeImageCooldownMs = 45_000
const freeImageRequestMaxDurationMs = 125_000
let nextFreeImageRequestAt = 0
let nextFreeImageRequestId = 0
let activeFreeImageRequestId = null
let activeFreeImageRequestStartedAt = 0

const releaseFreeImageRequest = (requestId) => {
    if (activeFreeImageRequestId !== requestId) return
    activeFreeImageRequestId = null
    activeFreeImageRequestStartedAt = 0
}

export const createPollinationsImageRequest = (prompt, apiKey = process.env.POLLINATIONS_API_KEY) => {
    const normalizedPrompt = prompt?.trim()
    if (!normalizedPrompt) {
        throw new Error("Enter a prompt to generate an image.")
    }

    const key = apiKey?.trim()
    const endpoint = key
        ? "https://gen.pollinations.ai/image/"
        : "https://image.pollinations.ai/prompt/"
    const url = new URL(`${endpoint}${encodeURIComponent(normalizedPrompt)}`)
    url.searchParams.set("width", "768")
    url.searchParams.set("height", "768")

    return {
        url: url.toString(),
        headers: key ? { Authorization: `Bearer ${key}` } : undefined,
        usesFreeEndpoint: !key
    }
}

export const reserveFreePollinationsRequest = (now = Date.now()) => {
    if (
        activeFreeImageRequestId !== null
        && now - activeFreeImageRequestStartedAt >= freeImageRequestMaxDurationMs
    ) {
        activeFreeImageRequestId = null
        activeFreeImageRequestStartedAt = 0
    }

    const remainingMs = nextFreeImageRequestAt - now
    if (remainingMs > 0) {
        const retryAfterSeconds = Math.ceil(remainingMs / 1000)
        const error = new Error(
            `Free image generation allows one image every 45 seconds. Try again in ${retryAfterSeconds} seconds, or configure POLLINATIONS_API_KEY in the agent service for faster generation.`
        )
        error.status = 429
        error.retryAfterSeconds = retryAfterSeconds
        throw error
    }

    if (activeFreeImageRequestId !== null) {
        const error = new Error(
            "Another free image request is still in progress. Wait for it to finish, or configure POLLINATIONS_API_KEY for faster generation."
        )
        error.status = 429
        throw error
    }

    const requestId = ++nextFreeImageRequestId
    activeFreeImageRequestId = requestId
    activeFreeImageRequestStartedAt = now
    return requestId
}

export const completeFreePollinationsRequest = (requestId, now = Date.now()) => {
    nextFreeImageRequestAt = Math.max(nextFreeImageRequestAt, now + freeImageCooldownMs)
    releaseFreeImageRequest(requestId)
}

export const releaseFreePollinationsRequest = (requestId) => {
    releaseFreeImageRequest(requestId)
}

export const deferFreePollinationsRequests = (retryAfterSeconds, requestId, now = Date.now()) => {
    const retryAfter = Number(retryAfterSeconds)
    const cooldownMs = Number.isFinite(retryAfter) && retryAfter > 0
        ? retryAfter * 1000
        : freeImageCooldownMs
    nextFreeImageRequestAt = Math.max(nextFreeImageRequestAt, now + cooldownMs)
    releaseFreeImageRequest(requestId)
}
