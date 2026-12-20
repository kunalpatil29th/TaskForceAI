export const parseJsonContent = (content) => {
    const text = typeof content === "string"
        ? content
        : Array.isArray(content)
            ? content.map(part => typeof part === "string" ? part : part?.text || "").join("")
            : ""
    const start = text.indexOf("{")
    const end = text.lastIndexOf("}")

    if (start === -1 || end < start) {
        throw new Error("Model returned invalid JSON")
    }

    return JSON.parse(text.slice(start, end + 1))
}
