# Testing

## Build and lint

```bash
npm run build
npm run lint
```

The build command runs the Vite production build and backend TypeScript compiler. Lint runs the existing client ESLint configuration.

## API end-to-end smoke test

Start the backend first:

```bash
npm run dev
```

Then in a second terminal:

```bash
npm run test:e2e
```

The smoke test checks health, registration/login, invalid login, a protected route, upload, MIME mismatch rejection, and absence of public static access to uploaded files. It writes temporary test data under `server/uploads/`, which is ignored by Git.

## Isolated security smoke test

```bash
npm run test:security
```

This builds the API and starts a temporary MongoDB instance to verify revoked-link denial, authenticated short-link creation, and rejection of arbitrary blob paths.

## Provider-dependent checks

Azure Storage, MongoDB Atlas, Google OAuth, and external email delivery need credentials and provider services. They are not verified by local tests without those dependencies.
