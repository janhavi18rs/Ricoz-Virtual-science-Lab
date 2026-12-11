# Virtual Science Lab SaaS — Production Deployment Guide

## 1. Architecture Overview
- **Frontend**: Next.js 15 App Router (`frontend/`), deployable on Vercel, Render, or Docker.
- **Backend**: Node.js + Express 4 + Mongoose (`backend/`), deployable on Render, Cloud Run, Railway, or Docker.
- **Database**: MongoDB 7.0+ / MongoDB Atlas (`MONGODB_URI` with TLS).

---

## 2. Production Environment Variables

### Backend (`backend/.env` / Hosting Secrets)
| Variable | Required | Production Recommendation |
|---|---|---|
| `NODE_ENV` | Yes | `production` |
| `PORT` | Yes | `5000` (or platform-injected `PORT`) |
| `API_PREFIX` | No | `/api/v1` |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority` |
| `CORS_ORIGIN` | Yes | Comma-separated exact HTTPS origins, e.g. `https://app.yourschoollab.com` |
| `JWT_ACCESS_SECRET` | Yes | >= 32-byte cryptographically random secret (must match frontend `JWT_ACCESS_SECRET`) |
| `JWT_REFRESH_SECRET` | Yes | Distinct >= 32-byte cryptographically random secret |
| `TRUST_PROXY` | Yes (behind LB) | `true` when behind Vercel/Render/Cloudflare/Nginx so rate limiting tracks real client IPs |
| `COOKIE_SAME_SITE` | Conditional | `lax` if same-site/subdomain; `none` if frontend & API use different domains over HTTPS |
| `COOKIE_DOMAIN` | Optional | Shared root domain if sharing subdomain cookies (e.g. `.yourschoollab.com`) |
| `LOG_LEVEL` | No | `info` or `warn` |
| `AUTH_RATE_LIMIT_WINDOW_MS` | No | `900000` (15 min) |
| `AUTH_RATE_LIMIT_MAX` | No | `20` |
| `API_RATE_LIMIT_WINDOW_MS` | No | `60000` (1 min) |
| `API_RATE_LIMIT_MAX` | No | `300` |

### Frontend (`frontend/.env.local` / Hosting Secrets)
| Variable | Required | Production Recommendation |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Full HTTPS API base URL including prefix, e.g. `https://api.yourschoollab.com/api/v1` |
| `NEXT_PUBLIC_APP_NAME` | No | `Virtual Science Lab` |
| `JWT_ACCESS_SECRET` | Yes | Identical value to backend `JWT_ACCESS_SECRET` (used in `middleware.ts` on the server) |

> **Startup Guard**: In `NODE_ENV=production`, `backend/src/config/env.ts` refuses to boot if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` contains placeholder strings (`change-this`) or if both secrets are identical.

---

## 3. MongoDB Production Access Setup (MongoDB Atlas)
1. Provision an M10+ (or Atlas Serverless/Shared for staging) MongoDB 7.0 cluster.
2. Create a dedicated database user (`readWrite` on the `virtual_science_lab` database only — do not use Atlas admin credentials in runtime env vars).
3. Configure **Network Access**:
   - Prefer Private Endpoint / VPC Peering, or restrict IP Access List strictly to your backend hosting outbound IPs.
4. Ensure TLS (`mongodb+srv://...`) is enabled and set connection pool sizing cleanly (`maxPoolSize: 20`, `minPoolSize: 2` already configured in `backend/src/config/database.ts`).
5. **Initial Demo / Admin Bootstrap**:
   ```bash
   MONGODB_URI="mongodb+srv://..." npm --prefix backend run seed:platform
   ```
   *(Review and rotate seeded demo passwords immediately after initial verification in staging/production.)*

---

## 4. Hosting Options

### Option A: Render (`backend/`) + Vercel (`frontend/` with First-Party `/api/v1` Proxy)
1. Deploy `backend/` as a Web Service on Render (Root Directory `backend`, build `npm ci && npm run build`, start `npm run start`, health check `/api/v1/health`).
2. Deploy `frontend/` to Vercel (Root Directory `frontend`), setting:
   - `NEXT_PUBLIC_API_BASE_URL=/api/v1`
   - `BACKEND_INTERNAL_URL=https://<your-render-service>.onrender.com` (used by `next.config.ts` `rewrites()` to proxy `/api/v1/:path*` to Render)
   - `JWT_ACCESS_SECRET=<exact same secret as Render>`
3. On Render, set `COOKIE_SAME_SITE=lax`, `TRUST_PROXY=true`, and `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`. Because `/api/v1/*` is served through Vercel's origin, `HttpOnly` auth cookies stay first-party on `*.vercel.app` so both client API calls and Next.js `middleware.ts` work cleanly without a custom domain.

### Option B: Docker Containers
```bash
# Build & run backend
docker build -t vsl-backend ./backend
docker run -d -p 5000:5000 --env-file backend/.env vsl-backend

# Build & run frontend
docker build --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api/v1 -t vsl-frontend ./frontend
docker run -d -p 3000:3000 --env-file frontend/.env.local vsl-frontend
```

---

## 5. Logging, Health Checks & Error Monitoring
- **Structured JSON Logs**: `backend/src/utils/logger.ts` emits single-line JSON logs with `timestamp`, `level`, `requestId`, `method`, `path`, `statusCode`, and `durationMs`, compatible with Datadog, CloudWatch, Grafana Loki, and Render Log Streams.
- **Credential Safety**: `maskMongoUri()` automatically redacts database usernames/passwords from startup telemetry, and `errorHandler.ts` suppresses stack traces from API clients in `NODE_ENV=production`.
- **Correlation IDs**: Every HTTP response returns an `X-Request-Id` header for request tracing across load balancers and API logs.
- **Health & Readiness Endpoints**:
  - `GET /api/v1/health` — returns HTTP `200` when connected to MongoDB or `503` when disconnected.
  - `GET /api/v1/health?probe=db` — performs an active Mongoose write/read heartbeat probe.
