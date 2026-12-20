import express from "express"
import { agent } from "../controllers/agent.controller.js"
import multer from "../config/multer.js"
import { downloadTemporaryFile } from "../utils/temporaryDownloadStore.js"

const router=express.Router()

router.get("/download/:id",downloadTemporaryFile)
router.post("/chat",multer.single("file"),agent)

export default router