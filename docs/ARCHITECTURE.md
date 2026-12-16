# Architecture

The deployment is split into a Vite React frontend and an Express TypeScript backend.

- Frontend: pages and components in `client/src`
- API: Express routers in `server/routes`
- Authorization: JWT middleware in `server/middleware/auth.ts`
- Persistence: Mongoose models in `server/models`
- Storage: `server/services/fileStorage.ts`
- Azure integration: `server/services/azureSASService.ts`
- Metrics: `server/routes/metrics.ts`

MongoDB stores users, files, access records, notifications, secure links, and short-link mappings. Uploaded file bytes use local storage during development and Azure Blob Storage in production.
