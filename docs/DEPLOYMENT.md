# Deployment

`render.yaml` configures one Node backend service and one static Vite frontend service with repository-relative root directories.

## Backend configuration

Configure:
- `MONGO_URI` for a production MongoDB deployment.
- A unique, high-entropy `JWT_SECRET`.
- `STORAGE_TYPE=azure` and all Azure account/container credentials when Azure Blob Storage is used.
- `FRONTEND_URL` or `FRONTEND_URLS` with the exact deployed frontend origin(s).
- `BASE_URL`, `PUBLIC_URL`, and `CLIENT_BASE_URL` as required for generated links and email.
- SMTP or another supported email provider only if email features are required.
- Google OAuth credentials only if Google login is enabled.

The health endpoint is `/api/health`. Keep the Azure container private. Use TLS at the hosting provider and ensure persisted data is backed up according to your requirements.

## Frontend configuration

Set `VITE_API_URL` to the backend's public origin at frontend build time. The Vite proxy to `localhost:5000` is for local development only.

Build and publish the static frontend:

```bash
npm ci
npm run build
```

Build and start the backend from `server/`:

```bash
npm ci --include=dev
npm run build
npm start
```

Provider accounts, network access rules, quotas, secrets, TLS, logging, and backups must be configured outside this repository. No production service or provider credentials are included here.
