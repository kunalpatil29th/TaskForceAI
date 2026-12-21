import express from "express"
import dotenv from "dotenv"
import proxy from "express-http-proxy"
dotenv.config()
import cors from "cors"
import cookieParser from "cookie-parser"
import { getCurrentUser } from "./controllers/user.controller.js"
import protect, { optionalProtect } from "./middleware/auth.middleware.js"
import { proxyWithHeader } from "./utils/proxyWithHeader.js"
import { serviceUrl } from "../shared/utils/serviceUrl.js"
import morgan from "morgan"
const port =process.env.PORT

const app=express()
app.use(cors({
    origin:process.env.FRONTEND_URL.split(",").map(origin => origin.trim()),
    credentials:true
}))
app.use(morgan("dev"))
app.use(cookieParser())
app.use("/api/auth",proxy(serviceUrl(process.env.AUTH_SERVICE, "Auth service"),{parseReqBody:false}))
app.use("/api/chat",protect,proxyWithHeader(serviceUrl(process.env.CHAT_SERVICE, "Chat service")))
app.use("/api/agent",protect,proxyWithHeader(serviceUrl(process.env.AGENT_SERVICE, "Agent service")))
app.use("/api/billing",protect,proxyWithHeader(serviceUrl(process.env.BILLING_SERVICE, "Billing service")))
app.get("/api/me",optionalProtect,getCurrentUser)
app.get("/",(req,res)=>{
    res.json({message:"hello from gateway v5"})
})

app.listen(port, "0.0.0.0",()=>{
    console.log(`gateway started at ${port}`)
})
