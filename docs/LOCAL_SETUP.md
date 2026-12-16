# Local setup

## Requirements
- Node.js 20+ and npm.
- Network access on first run if MongoDB Memory Server needs to download its binary.

## Recommended Ubuntu launch

From the repository root:

```bash
./scripts/dev-ubuntu.sh
```

The script installs dependencies from lockfiles if needed, builds the API, starts a temporary MongoDB-backed API and Vite frontend, and handles shutdown with `Ctrl+C`.

## Manual development commands

```bash
npm run install:all
npm run dev
```

Run the frontend separately in a second terminal:

```bash
npm run dev:client
```

The backend runs at port 5000 and the frontend at port 8080. The backend development command uses a temporary MongoDB Memory Server; its database is discarded when it stops.

For persistent MongoDB, copy `.env.example` to `server/.env`, set `MONGO_URI` and a unique `JWT_SECRET`, then use `npm --prefix server run dev` with `npm run dev:client`.

## Windows

Run `start-local.bat` from the repository root. It launches the same temporary local services and opens the frontend.
