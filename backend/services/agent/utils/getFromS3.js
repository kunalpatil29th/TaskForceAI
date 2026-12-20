import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "../config/s3.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";

export const getFromS3=async (filename,expiresIn=600,downloadFilename)=>{
  const bucket = process.env.AWS_BUCKET_NAME?.trim()
  if (!bucket) {
    throw new Error("AWS_BUCKET_NAME is required to download generated files")
  }

  const safeDownloadFilename = downloadFilename?.replace(/[\r\n"]/g, "_")
  return await getSignedUrl(
    s3,
    new GetObjectCommand({
        Bucket:bucket,
        Key:filename,
        ...(safeDownloadFilename
          ? { ResponseContentDisposition:`attachment; filename="${safeDownloadFilename}"` }
          : {})
    }
    ),
    {expiresIn}
  )
}