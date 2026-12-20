import { randomUUID } from "node:crypto"

const downloads = new Map()
const expirationMs = 10 * 60 * 1000
const maxDownloads = 50

export const storeTemporaryDownload = (userId, buffer, { contentType, filename }) => {
    if (!userId || !Buffer.isBuffer(buffer) || !contentType || !filename) {
        throw new TypeError("A user ID, file buffer, content type, and filename are required")
    }

    const now = Date.now()
    for (const [id, download] of downloads) {
        if (download.expiresAt <= now) {
            clearTimeout(download.timer)
            downloads.delete(id)
        }
    }

    while (downloads.size >= maxDownloads) {
        const oldestId = downloads.keys().next().value
        if (!oldestId) break

        clearTimeout(downloads.get(oldestId).timer)
        downloads.delete(oldestId)
    }

    const id = randomUUID()
    const timer = setTimeout(() => downloads.delete(id), expirationMs)
    timer.unref()
    const safeFilename = filename.replace(/[\r\n"]/g, "_")
    downloads.set(id, { userId, buffer, contentType, filename: safeFilename, expiresAt: now + expirationMs, timer })

    return id
}

export const downloadTemporaryFile = (req, res) => {
    const download = downloads.get(req.params.id)
    const userId = req.headers["x-user-id"]

    if (!download || download.expiresAt <= Date.now() || download.userId !== userId) {
        return res.status(404).json({ message: "File expired or not found" })
    }

    res.setHeader("Content-Type", download.contentType)
    res.setHeader("Content-Disposition", `attachment; filename="${download.filename}"`)
    res.setHeader("Cache-Control", "private, no-store")
    return res.send(download.buffer)
}
