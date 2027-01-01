# Architecture

LinkSecure is split into a React 18 + Vite TypeScript frontend (`client/`) and an Express 5 + TypeScript backend (`server/`) backed by MongoDB via Mongoose.

## System Topology

```mermaid
flowchart LR
  Browser["Browser (React 18 + Vite SPA)"] -->|"/api/* (Vite proxy in dev)"| API["Express 5 API (:5000)"]
  API --> Auth["Session JWT (issuer/audience) + Rate Limiter"]
  API --> DB[("MongoDB (Mongoose)")]
  API --> Local["Private Local Storage (server/uploads/)"]
  API -.->|"Optional (STORAGE_TYPE=azure)"| Azure["Azure Blob Storage (Private Container + SAS)"]
  API -.->|"Optional (SMTP / Provider)"| Email["Email Service"]
  API -.->|"Optional (GOOGLE_CLIENT_ID)"| Google["Google OAuth 2.0"]
```

## Component Breakdown

- **Frontend (`client/src`)**: HashRouter SPA with protected routes (`Dashboard`, `Settings`), public sharing routes (`SecureAccess`, `ShortLinkAccess`), and Recharts analytics views.
- **API Routers (`server/routes`)**:
  - `auth.ts` & `googleAuth.ts` — registration, login, email verification, optional 2FA, and optional Google OAuth.
  - `files.ts` — authenticated upload, MIME/extension validation, download, trash, sharing, and analytics.
  - `secure.ts` — token-based secure links with optional `scrypt` password (`timingSafeEqual`), visitor email gate, and preview control.
  - `links.ts` — short-link creation, revocation, password verification, and `/s/:shortCode` redirection.
  - `metrics.ts` — `/api/health`, `/health`, and `/metrics` reporting heap/RSS memory, event-loop lag, active requests, and MongoDB ping latency.
- **Authorization (`server/middleware/auth.ts`, `server/config/sessionAuth.ts`)**: Enforces `HS256` session JWTs bound to `issuer: "linksecure"` and `audience: "linksecure-api"`.
- **Storage (`server/services/fileStorage.ts`, `server/services/azureSASService.ts`)**: Uses local filesystem storage in development (`server/uploads/`, never served statically except public profile avatars under `/uploads/profiles`) and optional private Azure Blob Storage with short-lived SAS URLs in production.

## Short-Link Verification & Access Sequence

```mermaid
sequenceDiagram
  autonumber
  actor Owner
  actor Visitor
  participant API as Express API
  participant DB as MongoDB
  participant Store as Local / Azure Storage

  Owner->>API: POST /api/v1/links/create (Bearer JWT, blob_path)
  API->>API: verifySessionToken (iss=linksecure, aud=linksecure-api)
  API->>DB: Verify file ownership & create LinkMapping
  API-->>Owner: 201 Created (short_code)

  Visitor->>API: POST /api/links/verify/:shortCode (password)
  API->>DB: Check status != revoked, expiry, bcrypt password
  API-->>Visitor: 200 OK (short-lived downloadToken)

  Visitor->>API: GET /api/links/:shortCode/verify-token
  API->>DB: Re-check revocation & expiry, increment access_count
  API->>Store: Stream local file or 302 redirect to Azure SAS URL
```

## Development vs. Persistent Database Modes

- **Temporary Local Mode (`npm run dev`, `./scripts/dev-ubuntu.sh`)**: Starts `mongodb-memory-server` with an ephemeral per-run `JWT_SECRET`. All database state is discarded on exit.
- **Persistent Mode (`npm --prefix server run dev`)**: Requires `MONGO_URI` and a `>=32`-character `JWT_SECRET` in `server/.env`.
