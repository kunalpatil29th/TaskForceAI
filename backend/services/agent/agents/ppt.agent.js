import { getModel } from "../config/llmModels.js"
import { generatePpt } from "../utils/generatePpt.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { parseJsonContent } from "../utils/parseJsonContent.js"
import { saveGeneratedFile } from "../utils/saveGeneratedFile.js"

const parsePresentationContent = (content) => {
    const data = parseJsonContent(content)
    if (typeof data.title !== "string" || !Array.isArray(data.slides)) {
        throw new Error("PPT model returned an invalid presentation structure")
    }

    data.title = data.title.trim() || "Generated presentation"
    data.subtitle = typeof data.subtitle === "string" ? data.subtitle : ""
    data.slides = data.slides
        .filter(slide => slide && (typeof slide.title === "string" || Array.isArray(slide.points)))
        .map((slide, index) => ({
            title: typeof slide.title === "string" && slide.title.trim() ? slide.title : `Slide ${index + 1}`,
            points: Array.isArray(slide.points)
                ? slide.points.filter(point => typeof point === "string")
                : []
        }))

    if (data.slides.length === 0) {
        throw new Error("PPT model returned a presentation without slides")
    }

    return data
}

export const pptAgent=async (state) => {
    try {
        await checkAgentLimit(state.userId,"ppt")
        const llm=await getModel("ppt")
        const prompt=`You are a professional presentation designer.

Return ONLY valid JSON.

Format:

{
"title":"",
"subtitle":"",
"slides":[
{
"title":"",
"points":[
"",
"",
"",
""
]
}
]
}

Rules:

- Generate exactly 6 content slides.
- Each slide should have 4-6 concise bullet points.
- No markdown.
- No explanation.
- No code block.
- Return ONLY JSON.

Topic:

${state.prompt}`

const res=await llm.invoke(prompt)
const data=parsePresentationContent(res.content)
const ppt=await generatePpt(data)
const buffer=await ppt.write({
    outputType:"nodebuffer"
})

await deductCredits(state.userId,"ppt")

const filename=`ppt-${Date.now()}.pptx`
const downloadUrl=await saveGeneratedFile({
    userId:state.userId,
    buffer,
    filename,
    contentType:"application/vnd.openxmlformats-officedocument.presentationml.presentation",
    expiresIn:10*60
})

return {
    ...state,
    aiResponse:`# ✅ Presentation Generated

**${data.title}**

📥 [Download PPT](${downloadUrl})

_Link expires in 10 minutes._`
}

    } catch (error) {
        console.error("PPT generation failed:",error)
         return {
            ...state,
            aiResponse:error?.data?.message || "PPT generation failed. Please try again."
        }
       

       
    }
}