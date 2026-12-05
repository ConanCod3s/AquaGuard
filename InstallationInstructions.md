# Run AquaGuard Locally

Use this guide to open AquaGuard on a Windows computer and run it in a local
browser.

## Prerequisites

Install the following before continuing:

- Git
- Node.js 24
- npm
- Internet access

## 1. Clone the repository

Powershell:

git clone https://github.com/ConanCod3s/AquaGuard.git
cd AquaGuard


## 2. Install dependencies

From the repository root, install dependencies for the frontend and backend:

Powershell:

npm run install:all


This command installs everything AquaGuard needs.

## 3. Start and open AquaGuard

From the repository root, start AquaGuard:

Powershell:

npm run dev


Wait until the terminal shows the local website address. Open:

http://localhost:5173


Sign in with an email account that has been approved for AquaGuard.

To stop AquaGuard, return to the terminal and press **Ctrl+C**.

## Troubleshooting

### User cannot sign in

- Confirm the email belongs to an account approved for AquaGuard.
- Confirm that the account can use Email/Password sign-in.
- Confirm that the email and password are correct.

### The AI chat reports `Unauthorized` or `Agent Cannot Be Reached`

- Confirm the user is signed in.
- Confirm the Firebase user profile is approved.
- Confirm that both AquaGuard services are still running in the terminal.
