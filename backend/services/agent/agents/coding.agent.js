import { checkAgentLimit } from "../config/agentLimit.js"
import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { parseJsonContent } from "../utils/parseJsonContent.js"

export const codingAgent=async (state) => {
try {
   await checkAgentLimit(state.userId,"coding")
   const intentLlm=await getModel("intent")
   const llm=await getModel("coding")
   const intentRes=await intentLlm.invoke(`
    You are an intent classifier.

Return ONLY one of these values.

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:
${state.prompt}
    `)
    const intentText=typeof intentRes.content === "string"
        ? intentRes.content.trim().toUpperCase()
        : ""
    const allowedIntents=[
        "CODE_GENERATION",
        "CODE_REVIEW",
        "CODE_EXPLANATION",
        "DEBUGGING",
        "OPTIMIZATION",
        "CONVERSION",
        "DOCUMENTATION"
    ]
    const intent=allowedIntents.find(value => intentText.includes(value)) || "CODE_EXPLANATION"
    if(intent=="CODE_GENERATION"){
        const prompt=`
        You are CortexAI Coding Agent.

Generate the requested project.

Default stack:
- HTML
- CSS
- JavaScript

Use React / Next.js / Vue ONLY if explicitly requested.

Rules:

- Responsive
- Modern UI
- CSS Variables
- Flexbox/Grid
- Smooth Scroll
- Hover Effects
- Beautiful spacing
- Single page unless user asks otherwise.

IMAGES
=========================

Use direct, publicly accessible image URLs from images.unsplash.com.
Never use source.unsplash.com, Unsplash webpage URLs, fabricated photo IDs, or relative image paths.
Always add meaningful alt text. Do not reference local image files unless their contents are included in the generated files.

For matching food items, use these verified image URLs:
- Pizza: https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80
- Burger: https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80
- Sushi: https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80

Return ONLY valid JSON.

Schema:

{
  "files":[
    {
      "name":"index.html",
      "content":"..."
    },
    {
      "name":"style.css",
      "content":"..."
    },
    {
      "name":"script.js",
      "content":"..."
    }
  ]
}

Rules:

- Output must start with {
- Output must end with }
- No markdown
- No explanation
- No extra text
- No \`\`\`
- Never mention intent

User Request:
${state.prompt}
        ` 
        const res=await llm.invoke(prompt)
        const data=parseJsonContent(res.content)
        const files=Array.isArray(data.files)
            ? data.files.filter(file => file && typeof file.name === "string" && typeof file.content === "string")
            : []
        if(files.length===0){
            throw new Error("Coding model returned no usable project files")
        }
        await deductCredits(state.userId,"coding")
        
        return {
            ...state,
            aiResponse:"Code Generated Successfully.",
            artifacts:[
                {
                    id:Date.now(),
                    type:"Project",
                    files,
                    title:state.prompt
                }
            ]
        }
    }

    const res=await llm.invoke(`
        The user's request is:

${intent}

Return Markdown only.

Never generate project files.

Use headings like:

# Overview

## Explanation

## Problems

## Improvements

## Best Practices

## Optimized Code (if needed)

User Request:

${state.prompt}
        `)

   const data=typeof res.content === "string"
        ? res.content
        : Array.isArray(res.content)
            ? res.content.map(part => typeof part === "string" ? part : part?.text || "").join("")
            : ""
   await deductCredits(state.userId,"coding")
   
   return {
    ...state,
    aiResponse:data,
    artifacts:[]
   }  
} catch (error) {
   console.error("Coding agent failed:",error)
         return {
            ...state,
            aiResponse:error?.data?.message || "Coding agent failed. Please try again.",
            artifacts:[]
        }
}
  
}