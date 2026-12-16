# Environment variables

Copy the safe root `.env.example` to `server/.env` for direct backend development. Never commit populated environment files. The Ubuntu launcher uses temporary development MongoDB and a per-run JWT secret and does not require `server/.env`.

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | No | Runtime mode |
| `PORT` | No | API port; default `5000` |
| `APP_VERSION` | No | Health/metrics version label |
| `MONGO_URI` | Yes for direct API startup | MongoDB connection string |
| `JWT_SECRET` | Yes for direct API startup | JWT signing and verification key |
| `FRONTEND_URL`, `FRONTEND_URLS` | Production/browser use | Explicit allowed frontend origin(s) |
| `CLIENT_BASE_URL`, `CLIENT_URL` | Optional | Client URLs in OAuth, links, and email |
| `BASE_URL`, `PUBLIC_BASE_URL`, `PUBLIC_URL` | Optional | Public backend/link base URLs |
| `VITE_API_URL` | Deployed frontend | API origin; blank uses Vite proxy in development |
| `STORAGE_TYPE` | No | `local` by default, or `azure` |
| `AZURE_STORAGE_ACCOUNT_NAME` | Azure only | Azure storage account |
| `AZURE_STORAGE_ACCOUNT_KEY` | Azure only | Azure account key |
| `AZURE_STORAGE_CONTAINER_NAME` | Azure only | Private container name |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `OAUTH_REDIRECT_URI` | Google OAuth only | OAuth credentials and callback |
| `AUTH_GOOGLE_ONLY` | No | Optional Google-only auth mode |
| `EMAIL_SERVICE`, `EMAIL_FROM` | Email only | Provider selection and sender |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | SMTP only | SMTP transport settings |
| `RESEND_API_KEY`, `SENDGRID_API_KEY` | Corresponding provider only | Email API credentials |
| `MAILGUN_API_KEY`, `MAILGUN_DOMAIN` | Mailgun only | Mailgun credentials |
| `SAS_DEFAULT_EXPIRY_HOURS`, `SAS_MAX_EXPIRY_HOURS`, `SAS_MIN_EXPIRY_HOURS`, `SAS_PERMISSIONS` | No | Optional Azure SAS policy configuration |

Generate a secret rather than using the placeholder:

```bash
openssl rand -hex 32
```
