# TaskForceAI local development

## Requirements

- Node.js 20.19+ and npm
- Docker Desktop
- Reachable MongoDB configured in each backend service `.env`
- Firebase web configuration and an Admin service-account file from the same Firebase project
- Valid provider API credentials for the agent features
- Razorpay test credentials to use payments

Keep `.env` files and Firebase service-account credentials private.

## Start the project on Windows

1. Make sure the required `.env` files are populated. Do not use placeholder Razorpay keys when testing payments.
2. From the project root, run:

   ```powershell
   .\start-dev.ps1
   ```

3. Redis and a persistent local Qdrant instance start through Docker Compose. Separate PowerShell windows open for the frontend and backend services; keep them open to see logs.
4. Open `http://localhost:5178`.

The local ports are:

| Component | Port |
| --- | ---: |
| Frontend | 5178 |
| Gateway | 8100 |
| Auth | 8101 |
| Chat | 8102 |
| Agent | 8103 |
| Billing | 8104 |
| Redis | 6379 |
| Qdrant | 6333 |

Google sign-in requires the Google provider enabled and `localhost` authorized in Firebase Authentication. MongoDB must be reachable through the configured service URIs.

The Windows startup script configures the Agent service to use local Qdrant at `http://127.0.0.1:6333`; its data persists in the `qdrant_data` Docker volume. Development defaults to local Qdrant; set `QDRANT_MODE=cloud` in the agent service `.env` with a valid `QDRANT_URL` to use a cloud cluster.

Generated PDF, PPT, and image downloads use S3 when its bucket configuration is valid. In local development, failed S3 uploads fall back to an authenticated in-memory download that expires after 10 minutes and is lost if the agent service restarts. Production requires a valid S3 bucket. Set `GATEWAY_PUBLIC_URL` in the agent service environment if your gateway is not at `http://localhost:8100`.

The Vision agent uses Pollinations image generation. Without `POLLINATIONS_API_KEY`, it uses the free endpoint, which permits one image every 45 seconds per server IP. Add a Pollinations secret key to the agent service environment to use authenticated generation; keep the key server-side and never add it to the frontend environment.

## Frontend checks

```powershell
cd frontend
npm run lint
npm run build
```

## Free Render deployment

The included `render.yaml` deploys the complete application as a Render
Blueprint with a free static frontend, five free web services, and a free
Redis-compatible Key Value instance. The services communicate through their
generated public Render URLs because Render free services cannot accept private
network traffic.

Before creating the Blueprint, configure these Render secrets from the matching
local `.env` files or credential provider dashboards. Never commit any of them:

| Render service | Required secrets |
| --- | --- |
| `taskforce-auth` | `MONGODB_URI`, `FIREBASE_SERVICE_ACCOUNT_JSON` |
| `taskforce-chat` | `MONGODB_URI` |
| `taskforce-agent` | `MONGODB_URI`, `QDRANT_URL`, `QDRANT_API_KEY`, `GROQ_API_KEY`, `GOOGLE_API_KEY`, `TAVILY_API_KEY`, `OPENROUTER_API_KEY`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_KEY`, `AWS_BUCKET_NAME` |
| `taskforce-billing` | `MONGODB_URI`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| `taskforce-frontend` | `VITE_FIREBASE_API_KEY`, `VITE_RAZORPAY_KEY_ID` |

`FIREBASE_SERVICE_ACCOUNT_JSON` must contain the complete contents of the
Firebase Admin service-account JSON file as one valid JSON value. After Render
has created the frontend URL, add its host to Firebase Authentication → Settings
→ Authorized domains. Also allow the Render deployment IP ranges in MongoDB
Atlas network access (or use its recommended secure access method).

Render free services sleep after 15 minutes without traffic, so the first
request after idle can take about a minute. This is a platform limitation, not
an application error. Generated-file downloads need the configured S3 bucket;
the production service intentionally does not use the short-lived local fallback.
