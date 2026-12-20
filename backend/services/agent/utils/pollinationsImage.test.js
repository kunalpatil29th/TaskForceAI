import assert from "node:assert/strict"
import { test } from "node:test"
import {
    completeFreePollinationsRequest,
    createPollinationsImageRequest,
    deferFreePollinationsRequests,
    releaseFreePollinationsRequest,
    reserveFreePollinationsRequest
} from "./pollinationsImage.js"

test("free image requests fail fast while the cooldown is active", () => {
    const requestId = reserveFreePollinationsRequest(1000)
    completeFreePollinationsRequest(requestId, 1000)

    assert.throws(
        () => reserveFreePollinationsRequest(6000),
        error => error.status === 429 && error.retryAfterSeconds === 40
    )
})

test("authenticated Pollinations requests use the fast endpoint", () => {
    const request = createPollinationsImageRequest("dog", "test-api-key")

    assert.equal(new URL(request.url).hostname, "gen.pollinations.ai")
    assert.equal(request.usesFreeEndpoint, false)
    assert.equal(request.headers.Authorization, "Bearer test-api-key")
})

test("provider retry-after updates the free endpoint cooldown", () => {
    const requestId = reserveFreePollinationsRequest(100_000)
    deferFreePollinationsRequests(12, requestId, 100_000)
    assert.throws(
        () => reserveFreePollinationsRequest(101_000),
        error => error.status === 429 && error.retryAfterSeconds === 11
    )
})

test("stale request locks expire without releasing a newer request", () => {
    const staleRequestId = reserveFreePollinationsRequest(200_000)
    const activeRequestId = reserveFreePollinationsRequest(325_000)

    completeFreePollinationsRequest(staleRequestId, 325_001)

    assert.throws(
        () => reserveFreePollinationsRequest(370_001),
        error => error.status === 429 && error.message.includes("still in progress")
    )

    completeFreePollinationsRequest(activeRequestId, 370_002)
    releaseFreePollinationsRequest(staleRequestId)
})
