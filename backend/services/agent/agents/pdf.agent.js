import { getModel } from "../config/llmModels.js"
import { generatePdf } from "../utils/generatePdf.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { parseJsonContent } from "../utils/parseJsonContent.js"
import { saveGeneratedFile } from "../utils/saveGeneratedFile.js"

const parsePdfContent = (content) => {
    const data = parseJsonContent(content)
    if (typeof data.title !== "string" || !Array.isArray(data.sections)) {
        throw new Error("PDF model returned an invalid document structure")
    }

    data.title = data.title.trim() || "Generated document"
    data.subtitle = typeof data.subtitle === "string" ? data.subtitle : ""
    data.sections = data.sections
        .filter(section => section && (typeof section.heading === "string" || Array.isArray(section.points)))
        .map(section => ({
            heading: typeof section.heading === "string" ? section.heading : "",
            points: Array.isArray(section.points)
                ? section.points.filter(point => typeof point === "string")
                : []
        }))

    if (data.sections.length === 0) {
        throw new Error("PDF model returned a document without sections")
    }

    return data
}

export const pdfAgent=async (state) => {
    try {
        await checkAgentLimit(state.userId,"pdf")
        const llm=await getModel("pdf")
        const prompt=`
        You are an expert document writer.

Return ONLY valid JSON.

Do NOT return markdown.

Do NOT return explanations.

Structure:

{
"title":"",
"subtitle":"",
"sections":[
{
"heading":"",
"points":[]
}
]
}

Generate 4-8 sections.

Each section should have 3-6 concise bullet points.

Topic:

${state.prompt}
        `

        const res=await llm.invoke(prompt)
        const data=parsePdfContent(res.content)
        const pdfBuffer=await generatePdf(data)
        await deductCredits(state.userId,"pdf")

        const filename=`pdf-${Date.now()}.pdf`
        const downloadUrl=await saveGeneratedFile({
            userId:state.userId,
            buffer:pdfBuffer,
            filename,
            contentType:"application/pdf",
            expiresIn:10*60
        })

        return {
          ...state,
          aiResponse:`# PDF Generated

**${data.title}**

📥 [Download PDF](${downloadUrl})

_Link expires in 10 minutes._`
        }

    } catch (error) {
       console.error("PDF generation failed:",error)
         return {
            ...state,
            aiResponse:error?.data?.message || "PDF generation failed. Please try again."
        }
    }
}