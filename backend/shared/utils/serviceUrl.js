/**
 * Normalizes a service address for local development and Render private
 * networking. Render Blueprints expose private services as `host:port`,
 * while local configuration commonly uses a complete HTTP URL.
 */
export const serviceUrl = (value, name = "service") => {
    const url = String(value ?? "").trim().replace(/\/+$/, "")

    if (!url) {
        throw new Error(`${name} URL is not configured`)
    }

    return /^https?:\/\//i.test(url) ? url : `http://${url}`
}
