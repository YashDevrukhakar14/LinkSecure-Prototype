# LinkSecure

LinkSecure is a web application for storing files and sharing them through controlled links. This consolidated repository retains the existing React application and Express/MongoDB API, including its analytics, account settings, and short-link workflows.

> LinkSecure is an application prototype, not a certified end-to-end encrypted storage service. Files are processed by the backend and storage provider. Use HTTPS and a private Azure Blob container in production.

## Table of Contents

- [Features](#features)
- [Technology](#technology)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Quick start](#ubuntu-quick-start)
- [Environment configuration](#environment-configuration)
- [Build, lint, and tests](#build-lint-and-tests)
- [API overview](#api-overview)
- [Security notes](#security-notes)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)

## Features

- Email/password authentication, optional Google OAuth, email verification, and optional two-factor authentication.
- Authenticated file upload, listing, preview/download, sharing, trash, and activity history.
- Short links with optional password protection, expiry, revocation, and access counts.
- Analytics dashboards for file and sharing activity.
- User profile, account/privacy/notification settings, team access requests, and notifications.
- Local filesystem storage for development or private Azure Blob Storage for deployments.
- Health and performance endpoint, protected local file routes, and access controls.

## Technology

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Radix UI, Lucide, Recharts.
- **Backend:** Node.js 20+, Express 5, TypeScript, Mongoose.
- **Database:** MongoDB.
- **Storage:** Local filesystem for development; Azure Blob Storage is optional for deployments.
- **Authentication:** JWT, bcrypt, optional Google OAuth.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite client] -->|/api proxy in development| API[Express API]
  API --> Auth[JWT auth and access checks]
  API --> DB[(MongoDB via Mongoose)]
  API --> Local[Private local file storage]
  API --> Azure[Azure Blob Storage, optional]
  API --> Email[SMTP or email provider, optional]
```

The client source is in `client/src`. Express routes are in `server/routes`, models are in `server/models`, auth and upload middleware are in `server/middleware`, and persistence integrations are in `server/services`. `server/scripts/start-local.js` starts the API with a temporary MongoDB Memory Server for local development.

```mermaid
sequenceDiagram
  autonumber
  actor Owner
  actor Visitor
  participant API as Express API
  participant DB as MongoDB
  participant Store as Local / Azure Storage

  Owner->>API: POST /api/v1/links/create (Bearer JWT)
  API->>DB: Verify file ownership & save LinkMapping
  API-->>Owner: 201 Created (short_code)
  Visitor->>API: POST /api/links/verify/:shortCode (password)
  API->>DB: Check status != revoked, expiry, bcrypt hash
  API-->>Visitor: 200 OK (downloadToken)
  Visitor->>API: GET /api/links/:shortCode/verify-token
  API->>Store: Stream file or 302 redirect to SAS URL
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for component details and storage modes.

## Repository layout

```text
client/       React application, routes/pages, components, Vite config
server/       Express API, Mongoose models, middleware, services and scripts
docs/         Architecture, setup, deployment, testing and feature notes
scripts/      Local Ubuntu launcher
.env.example  Safe configuration template
render.yaml   Optional Render service configuration
start-local.bat  Existing Windows local launcher
```

## Prerequisites

- Node.js 20 or newer and npm.
- Internet access on first local startup if MongoDB Memory Server needs to download its MongoDB binary.
- For persistent database use: a local MongoDB service or a MongoDB connection string.
- For Azure storage, OAuth, and email: credentials from the respective providers. These are optional for the temporary local demo.

## Ubuntu quick start

From the project directory:

```bash
./scripts/dev-ubuntu.sh
```

The launcher checks Node/npm and ports, installs dependencies from the lockfiles when absent, builds the backend, starts the API with a temporary MongoDB instance, and starts Vite. It waits for the frontend and connected database health check and shuts down both services on `Ctrl+C`.

- Frontend: <http://127.0.0.1:8080>
- Backend: <http://127.0.0.1:5000>
- Health: <http://127.0.0.1:5000/api/health>

The temporary database is discarded when the backend stops. Local file bytes are stored below `server/uploads/`; that runtime directory is git-ignored.

### Install and run commands

```bash
npm run install:all
npm run build
```

For two-terminal development after installation:

```bash
# Terminal 1: API with temporary MongoDB (builds the API before launch)
npm run dev
```

```bash
# Terminal 2: Vite frontend
npm run dev:client
```

The frontend is served on port 8080 and proxies `/api` requests to port 5000. `npm run dev` and the Ubuntu launcher use a temporary development database; stopping the backend discards its database contents.

## Windows quick start

From the repository folder, run `start-local.bat`. It checks Node/npm, installs missing dependencies, builds the backend, starts the backend and frontend with a temporary MongoDB instance, and opens the frontend in a browser. Keep its terminal windows open while using the app.

## Environment configuration

The root `.env.example` documents backend and optional provider settings without containing real credentials. For persistent MongoDB development:

```bash
cp .env.example server/.env
```

Set `JWT_SECRET` to a unique random value, for example:

```bash
openssl rand -hex 32
```

Never commit `server/.env`, any other populated `.env` file, or provider credentials. The Ubuntu launcher and `dev:local` generate a per-run JWT secret and use a temporary database; they do not need a configured `.env`.

Important values:

| Variable | Required when | Purpose |
|---|---|---|
| `MONGO_URI` | Running the API directly | MongoDB connection string |
| `JWT_SECRET` | Running the API directly | JWT signing and verification secret |
| `PORT` | Optional | API port (default `5000`) |
| `FRONTEND_URL` / `FRONTEND_URLS` | Production/browser clients | Allowed client origins |
| `STORAGE_TYPE` | Optional | `local` (default) or `azure` |
| `AZURE_STORAGE_ACCOUNT_NAME`, `AZURE_STORAGE_ACCOUNT_KEY`, `AZURE_STORAGE_CONTAINER_NAME` | Azure storage | Credentials and private container settings |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `OAUTH_REDIRECT_URI` | Google OAuth | OAuth client configuration |
| `SMTP_*`, `EMAIL_SERVICE`, `EMAIL_FROM`, provider API keys | Email features | Email delivery configuration |
| `VITE_API_URL` | Deployed frontend | Public API origin; blank uses the Vite development proxy |
| `BASE_URL`, `PUBLIC_BASE_URL`, `CLIENT_BASE_URL` | Link/email generation | Public API/client base URLs |

See [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) for the full list and [server/CONFIGURATION.md](server/CONFIGURATION.md) for backend details.

### Run against a persistent MongoDB

Copy and configure `server/.env`, then run:

```bash
npm --prefix server run dev
```

In another terminal:

```bash
npm run dev:client
```

The backend validates that `MONGO_URI` and `JWT_SECRET` are set before starting.

## Build, lint, and tests

```bash
npm run build
npm run lint
```

`npm run build` creates the Vite production bundle and compiles the backend TypeScript. `npm run lint` runs the existing client ESLint configuration.

The end-to-end smoke test expects a development API already running:

```bash
npm run dev
# In a second terminal:
npm run test:e2e
```

The isolated security smoke test starts a temporary MongoDB itself:

```bash
npm run test:security
```

If the local MongoDB binary starts slowly, set `MONGOMS_STARTUP_TIMEOUT` to a higher
number of milliseconds (default: `60000`) before running the security smoke or local
development launcher.

Session JWT checks can be run independently without MongoDB:

```bash
npm run test:session
```

### Observed Local Validation Results

| Check | Command | Result |
|---|---|---|
| Production build (client + server) | `npm run build` | **PASS** — Vite bundle and `tsc --skipLibCheck` succeed |
| Session JWT unit checks | `npm run test:session` | **PASS** — issuer, audience, subject, secret-length, and signature checks pass |
| Isolated security smoke test | `MONGOMS_STARTUP_TIMEOUT=120000 npm run test:security` | **PASS** — 4/4 checks (`revokedLinkRejected`, `unauthenticatedLinkCreationRejected`, `arbitraryBlobPathRejected`, `passwordAttemptsRateLimited`) |
| Client ESLint | `npm run lint` | **FAIL (84 problems)** — 52 errors, 32 warnings in `client/src/` (mostly `@typescript-eslint/no-explicit-any` and `react-hooks/exhaustive-deps`) |

Provider-specific checks such as Azure upload, SMTP delivery, Google OAuth, and Atlas connectivity require valid credentials and are not exercised by the local smoke tests.

## API overview

- `/api/auth` — registration, login, verification, and optional OAuth.
- `/api/files` — authenticated upload, file management, sharing, and analytics.
- `/api/secure` — password/expiry-controlled file access links.
- `/api/links` and `/api/v1/links` — short-link management and access.
- `/api/user`, `/api/team`, `/api/notifications` — account, team, and notification workflows.
- `/api/health`, `/health`, `/metrics` — service status and process/database metrics.

Detailed endpoint references are in `server/API_DOCUMENTATION.md`, `server/SECURE_LINK_API.md`, and `server/SHORTLINK_API_DOCUMENTATION.md`.

## Security notes

- Production must use a unique secret, HTTPS, a private Azure container (if enabled), and explicit production frontend origins.
- JWT fallback secrets were removed; the API exits when its required database or JWT configuration is absent.
- Local file data is no longer served through a public `/uploads` directory. Only profile images are exposed under `/uploads/profiles`; file routes check authentication and access.
- Upload validation requires the extension and MIME type to agree. Active document types are stored with a non-executable content type.
- Short-link creation verifies that the referenced file belongs to the authenticated user; revoked links are rejected before SAS URL generation.
- Authentication and password-verification attempts have per-process rate limits. They are not a distributed limiter for multi-instance production deployments.
- Profile images are intentionally public. Do not upload sensitive images as profile photos.
- The application has not undergone external penetration testing or formal security certification. Review privacy, retention, backup, and incident-response requirements before production use.

## Deployment

`render.yaml` describes separate backend and static frontend services, with paths adjusted for this repository root. Before deploying, configure a MongoDB service, unique `JWT_SECRET`, Azure settings when using Azure storage, public API/client URLs, `FRONTEND_URL(S)`, and `VITE_API_URL`. Review provider quotas, network access, and TLS configuration. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Troubleshooting

- **Port 5000 or 8080 is occupied:** Stop the existing process and rerun the launcher; it refuses to start duplicate listeners.
- **MongoDB binary download fails:** Check network access to MongoDB's download host; a locally installed MongoDB can instead be used with `server/.env` and the direct backend command.
- **API fails to start:** Confirm `MONGO_URI` and `JWT_SECRET` exist when running the API directly.
- **Browser API requests fail:** In production, set the exact public frontend origin in `FRONTEND_URL` or comma-separated `FRONTEND_URLS`. Development localhost origins are enabled only outside production.
- **Azure operations fail:** Confirm all Azure variables are set and the container is private; Azure functionality cannot be verified without credentials.
- **Email/OAuth unavailable:** Configure their provider-specific credentials. These are not required for local email/password testing.

## Known limitations

- The local MongoDB Memory Server database is temporary and is not suitable for persistent or production data.
- Analytics and collaboration behavior depends on stored application activity; no demo statistics are fabricated.
- Rate limiting uses an in-memory store per API process and needs a shared store if deployed across multiple instances.
- Azure, MongoDB Atlas, external email delivery, and Google OAuth require independently configured services.
- Legacy feature notes under `docs/` may describe the implementation history; the source code and this README are the current operational reference.
