import { PutObjectCommand } from "@aws-sdk/client-s3"
import { s3 } from "../config/s3.js"

export const uploadToS3=async (filename,buffer,contentType)=>{
 const bucket = process.env.AWS_BUCKET_NAME?.trim()
 if (!bucket) {
  throw new Error("AWS_BUCKET_NAME is required to store generated files")
 }

 await s3.send(
    new PutObjectCommand({
        Bucket:bucket,
        Body:buffer,
        Key:filename,
        ContentType:contentType
    })

 )

 return filename
}