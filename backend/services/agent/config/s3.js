import { S3Client} from "@aws-sdk/client-s3";

const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim()
const secretAccessKey = (
    process.env.AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_KEY
)?.trim()
const credentials = accessKeyId && secretAccessKey
    ? { accessKeyId, secretAccessKey }
    : undefined

export const s3=new S3Client({
    region: process.env.AWS_REGION?.trim(),
    ...(credentials ? { credentials } : {})
})