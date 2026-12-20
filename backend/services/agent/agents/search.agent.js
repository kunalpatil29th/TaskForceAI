import { checkAgentLimit } from "../config/agentLimit.js"
import { searchTool } from "../config/tavily.js"
import { deductCredits } from "../utils/deductCredits.js"
export const searchAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "search")
        const results = await searchTool.invoke({
            query: state.prompt
        })
        await deductCredits(state.userId, "search")
        return {
            ...state,
            searchResults: results,
            images: Array.isArray(results.images) ? results.images : []
        }
    } catch (error) {
        console.error("Search agent failed:", error)
        return {
            ...state,
            searchResults: [],
            images: [],
            searchError: error?.data?.message || "Search is unavailable right now. Please try again."
        }
    }
}