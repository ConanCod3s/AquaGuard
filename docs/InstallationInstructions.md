# AquaGuard Installation and Deployment

Run commands from the repository root unless otherwise noted. Examples use standard shell commands, with Windows PowerShell and macOS/Linux alternatives identified where needed. Use only service accounts and projects you are authorized to access. The configuration examples are not a record of production secrets, and a clean end-to-end local installation has not been independently verified.

## Prerequisites

- Git
- Node.js 24
- npm
- Firebase project
- Cloudflare account
- Firebase CLI
- Cloudflare Wrangler

Install and authenticate the CLIs:

```bash
npm install --global firebase-tools
npm install --global wrangler
firebase login
wrangler login
```

## Install

```bash
git clone https://github.com/ConanCod3s/AquaGuard.git
cd AquaGuard
npm run install:all
```

`npm run install:all` installs the root project, frontend, Firebase backend,
and Cloudflare Worker.

## Configuration

### Required files

| File | Purpose |
| --- | --- |
| `.firebaserc` | Default Firebase project |
| `firebase.json` | Firebase Functions and Firestore configuration |
| `firestore.rules` | Firestore authorization rules |
| `firestore.indexes.json` | Firestore indexes |
| `Frontend/src/firebase/Config.js` | Browser Firebase configuration |
| `Frontend/.env.production` | Production AI Worker URL |
| `AI-Worker/wrangler.jsonc` | Worker name, entry point, and bindings |

Do not commit service-account keys or local secret files.

### Firebase

The repository currently uses project `animated-fishstick`. To use another
project, update `Frontend/src/firebase/Config.js` with that project’s client configuration, ensure the AI Worker and backend target the same project, and select the authorized Firebase project using the following command.

Replace 'YOUR_FIREBASE_PROJECT_ID' with your authorized Firebase project ID.

```bash
firebase use YOUR_FIREBASE_PROJECT_ID
```

In Firebase Console:

- Enable Email/Password authentication.
- Create the Cloud Firestore database.
- Add approved addresses as documents under `allowlist/{normalizedEmail}` (trimmed, lowercase email addresses).
- Deploy the `createUserProfile` Function and Firestore rules.

The Function creates `users/{uid}` with `approved: true` for allowlisted
emails and deletes accounts that are not allowlisted.

If authorized local backend execution requires a service-account key, keep it outside the repository. The following are examples of setting Application Default Credentials through a local environment variable; the project’s runtime credential configuration has not been verified.

Windows PowerShell:

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\secure-path\service-account.json"
```

macOS/Linux:

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/secure-path/service-account.json"
```

### Cloudflare Worker

`AI-Worker/wrangler.jsonc` provides:

- Worker name: `aquaguard-ai-worker`
- Entry file: `src/index.js`
- Workers AI binding: `AI`
- Analytics Engine binding: `AI_USAGE`

The Worker requires `AQUAGUARD_SYSTEM_PROMPT`. For local development, one possible configuration is a local `AI-Worker/.dev.vars` file containing the approved project prompt. For example:

```dotenv
AQUAGUARD_SYSTEM_PROMPT="<approved AquaGuard system prompt>"
```

The exact runtime prompt and its configured storage location have not been verified. Do not substitute an example prompt for the approved prompt when evaluating the application. Keep local secret files out of source control.

For a deployed Worker you are authorized to manage, configure the approved prompt as a secret:

```bash
npx wrangler secret put AQUAGUARD_SYSTEM_PROMPT --config AI-Worker/wrangler.jsonc
```

### Frontend environment

The frontend uses `VITE_AI_WORKER_URL`. It defaults to `http://localhost:8787`.

For a local override, create `Frontend/.env.local`:

```dotenv
VITE_AI_WORKER_URL=http://localhost:8787
```

`Frontend/.env.production` currently contains:

```dotenv
VITE_AI_WORKER_URL=https://aquaguard-ai-worker.conancod3s.workers.dev
```

Update it if the deployed Worker uses another URL.

## Start locally

### Frontend and Cloudflare Worker

Start both services from the repository root:

```bash
npm run dev
```

This starts the React frontend and Cloudflare Worker concurrently. The expected development URLs are `http://localhost:5173` and `http://localhost:8787`; use the addresses reported in the terminal.

Run them separately in two terminal windows if needed:

```bash
npm --prefix Frontend run dev
npm --prefix AI-Worker run dev
```

For troubleshooting, Wrangler also supports local-only mode (local Workers AI connectivity has not been verified for this project):

```bash
npm --prefix AI-Worker run dev -- --local
```

Workers AI may still require authenticated Cloudflare access.

Check the Worker (this health endpoint does not verify Firebase or AI model connectivity).

Windows PowerShell:

```powershell
Invoke-WebRequest http://localhost:8787/health
```

macOS/Linux:

```bash
curl http://localhost:8787/health
```

Open the frontend in a browser and sign in with an approved AquaGuard account. Stop running services with Ctrl+C.

### Firebase backend

Firebase Functions are not started by `npm run dev`. Start the emulator in a
separate terminal:

```bash
npm --prefix Backend-JavaScript run serve
```

This starts the Firebase Functions emulator. Emulator configuration and connectivity between the local application and Firebase services have not been independently verified. Starting the emulator alone does not establish that the frontend uses it.

Run backend checks in another terminal:

```bash
npm --prefix Backend-JavaScript test
npm --prefix Backend-JavaScript run lint
```

## Verify locally

Run the application-specific tests, lint, build, and Worker validation commands:

```bash
npm --prefix Frontend test
npm --prefix Frontend run lint
npm --prefix Frontend run build
npm --prefix Backend-JavaScript test
npm --prefix Backend-JavaScript run lint
npm --prefix AI-Worker test
npm --prefix AI-Worker run check
```

After building the frontend, preview the build if needed:

```bash
npm --prefix Frontend run preview
```

## Deploy Firebase

Deploy only to an authorized project. The repository also provides `npm --prefix Backend-JavaScript run deploy` for backend deployment. To deploy functions and Firestore configuration using the Firebase CLI:

```bash
firebase use YOUR_FIREBASE_PROJECT_ID
firebase deploy --only functions,firestore
```

Deploy individual components:

```bash
firebase deploy --only functions
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

Firebase Functions deployment runs the backend lint predeploy hook. Fix lint
errors before deploying.

View logs:

```bash
npm --prefix Backend-JavaScript run logs
```

## Deploy the frontend and Cloudflare Worker

The AquaGuard production application uses Cloudflare Workers Static Assets to serve the compiled React frontend from `Frontend/dist` together with the AI Worker. Production deployment is managed through Cloudflare Git integration; GitHub Actions handles automated validation separately.

For authorized manual deployment, configure the required secret if needed, build and validate the Worker, and use the repository’s root deployment command:

```bash
npx wrangler secret put AQUAGUARD_SYSTEM_PROMPT --config AI-Worker/wrangler.jsonc
npm --prefix Frontend run build
npm --prefix AI-Worker run check
npm run deploy
```

The root deployment command builds the frontend and deploys the Worker. Firebase Functions are deployed separately. Ensure `VITE_AI_WORKER_URL` is correct before building.

Check the deployed Worker.

Windows PowerShell:

```powershell
Invoke-WebRequest https://aquaguard-ai-worker.conancod3s.workers.dev/health
```

macOS/Linux:

```bash
curl https://aquaguard-ai-worker.conancod3s.workers.dev/health
```

Replace the example URL with the URL returned by Wrangler.

## Troubleshooting

### Sign-in is unauthorized

- Confirm the normalized email is in `allowlist/{normalizedEmail}`.
- Confirm Email/Password sign-in is enabled.
- Confirm `.firebaserc` and `Frontend/src/firebase/Config.js` use the same project.
- Confirm the `createUserProfile` Function is deployed.

### The AI chat is unauthorized or unreachable

- Confirm `AQUAGUARD_SYSTEM_PROMPT` is configured.
- Confirm `VITE_AI_WORKER_URL` points to the running or deployed Worker.
- Confirm the user is signed in and approved in Firestore.
- Confirm the local Worker is running. If troubleshooting with local-only mode, use `npm --prefix AI-Worker run dev -- --local`; this does not guarantee Workers AI connectivity.
- Check logs with `npx wrangler tail --config AI-Worker/wrangler.jsonc`.
