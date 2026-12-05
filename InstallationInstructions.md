# AquaGuard Installation and Deployment

## Prerequisites

- Git
- Node.js 24
- npm
- Firebase project
- Cloudflare account
- Firebase CLI
- Cloudflare Wrangler

Install and authenticate the CLIs:

npm install --global firebase-tools
npm install --global wrangler
firebase login
wrangler login

## Install

git clone https://github.com/ConanCod3s/AquaGuard.git
cd AquaGuard
npm run install:all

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
project, update `Frontend/src/firebase/Config.js`, then run:

firebase use <your-firebase-project-id>

In Firebase Console:

- Enable Email/Password authentication.
- Create the Cloud Firestore database.
- Add approved addresses under `allowlist/{email}`.
- Deploy the `createUserProfile` Function and Firestore rules.

The Function creates `users/{uid}` with `approved: true` for allowlisted
emails and deletes accounts that are not allowlisted.

For local credentials, set Application Default Credentials outside the
repository:

$env:GOOGLE_APPLICATION_CREDENTIALS="C:\secure-path\service-account.json"

### Cloudflare Worker

`AI-Worker/wrangler.jsonc` provides:

- Worker name: `aquaguard-ai-worker`
- Entry file: `src/index.js`
- Workers AI binding: `AI`
- Analytics Engine binding: `AI_USAGE`

Create `AI-Worker/.dev.vars` for local development:

AQUAGUARD_SYSTEM_PROMPT="You are AquaGuard's aquarium assistant. Use the supplied tank readings, remain factual, and explain warnings without replacing aquarium-specific professional advice."

Set the prompt for a deployed Worker:

npx wrangler secret put AQUAGUARD_SYSTEM_PROMPT --config AI-Worker/wrangler.jsonc

### Frontend environment

The frontend uses `VITE_AI_WORKER_URL`. It defaults to:

http://localhost:8787

For a local override, create `Frontend/.env.local`:

VITE_AI_WORKER_URL=http://localhost:8787

`Frontend/.env.production` currently contains:

VITE_AI_WORKER_URL=https://aquaguard-ai-worker.conancod3s.workers.dev

Update it if the deployed Worker uses another URL.

## Start locally

### Frontend and Cloudflare Worker

Start both services from the repository root:

npm run dev

This starts Vite at `http://localhost:5173` and Wrangler at
`http://localhost:8787`.

Run them separately if needed:

npm --prefix Frontend run dev
npm --prefix AI-Worker run dev

Run the Worker in local-only mode:

npm --prefix AI-Worker run dev -- --local

Workers AI may still require authenticated Cloudflare access.

Check the Worker:

Invoke-WebRequest http://localhost:8787/health

Stop running services with Ctrl+C.

### Firebase backend

Firebase Functions are not started by `npm run dev`. Start the emulator in a
separate terminal:

npm --prefix Backend-JavaScript run serve

This runs:

firebase emulators:start --only functions

Run backend checks in another terminal:

npm --prefix Backend-JavaScript test
npm --prefix Backend-JavaScript run lint

## Verify locally

npm --prefix Frontend test
npm --prefix Frontend run lint
npm --prefix Frontend run build
npm --prefix Backend-JavaScript test
npm --prefix Backend-JavaScript run lint
npm --prefix AI-Worker run check
npm --prefix Frontend run preview

## Deploy Firebase

firebase use <your-firebase-project-id>
firebase deploy --only functions,firestore

Deploy individual components:

firebase deploy --only functions
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes

Firebase Functions deployment runs the backend lint predeploy hook. Fix lint
errors before deploying.

View logs:

npm --prefix Backend-JavaScript run logs

## Deploy the Cloudflare Worker

Set the required secret, dry-run, and deploy:

npx wrangler secret put AQUAGUARD_SYSTEM_PROMPT --config AI-Worker/wrangler.jsonc
npm --prefix AI-Worker run check
npm --prefix AI-Worker run deploy

Check the deployed Worker:

Invoke-WebRequest https://aquaguard-ai-worker.conancod3s.workers.dev/health

Replace the example URL with the URL returned by Wrangler.

## Deploy the frontend

npm --prefix Frontend run build

The output is written to `Frontend/dist`. Deploy this directory with
Cloudflare Pages or another static host and provide
`VITE_AI_WORKER_URL` at build time.

## Troubleshooting

### Sign-in is unauthorized

- Confirm the email is in `allowlist/{email}`.
- Confirm Email/Password sign-in is enabled.
- Confirm `.firebaserc` and `Frontend/src/firebase/Config.js` use the same project.
- Confirm the `createUserProfile` Function is deployed.

### The AI chat is unauthorized or unreachable

- Confirm `AQUAGUARD_SYSTEM_PROMPT` is configured.
- Confirm `VITE_AI_WORKER_URL` points to the running or deployed Worker.
- Confirm the user is signed in and approved in Firestore.
- Run `npm --prefix AI-Worker run dev -- --local`.
- Check logs with `npx wrangler tail --config AI-Worker/wrangler.jsonc`.
