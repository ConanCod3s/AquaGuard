# AquaGuard

AquaGuard is an AI-integrated aquarium monitoring application developed as part of the University of Maryland Global Campus (UMGC) Computer Science Capstone. The application helps aquarium owners monitor water conditions, identify potential problems, and make informed aquarium care decisions. Approved users can view a shared dashboard of all team tanks, monitor simulated water parameters such as temperature, pH, and ammonia, and manage their own tank. An integrated AI assistant provides tank-specific explanations of water conditions and potential next steps. The application also supports anomaly warnings and human escalation through a ticketing feature.

**Live Application:** [AquaGuard](https://aquaguard-ai-worker.conancod3s.workers.dev/)

**Version:** [Pending final release confirmation]

## Project Scope

AquaGuard delivers a minimum viable product (MVP) focused on the following capabilities:

- A protected web application with Firebase Authentication and an email allowlist.
- A shared aquarium dashboard where approved users can view all team tanks but edit and simulate only their own tank.
- Simulated water parameter readings with real-time dashboard updates.
- Threshold-based anomaly detection and warning indicators.
- An AI chat assistant that uses the selected tank's current Firestore data to explain water conditions and warnings in plain language.
- Human escalation through a ticketing feature when additional assistance is needed.

The project scope does not include physical aquarium hardware integration, predictive analytics, autonomous maintenance, or a comprehensive species-specific database. These boundaries keep the application focused on aquarium monitoring, AI-assisted interpretation, and controlled user interactions.
## Architecture

| Area | Technology | Purpose |
| --- | --- | --- |
| User interface | React + Vite | Dashboard, tank cards, readings, and chat |
| Site hosting | Cloudflare Workers Static Assets | Public HTTPS website alongside the API |
| Backend | Cloudflare Worker | API endpoints, validation, threshold checks, AI escalation decisions, ticket creation, and secured data retrieval |
| AI | Cloudflare Workers AI with Gemma 4 26B A4B | Conversational explanations of tank readings |
| Database | Cloud Firestore | Tank data, current readings, reading history, user allowlist, and support tickets |
| User access | Firebase Authentication and Firestore Security Rules | Login, email allowlist, and per-user tank access, also enforced by the Cloudflare Worker |
| Source control and CI/CD | GitHub and GitHub Actions | Source control, checks, and automated deployment |

AquaGuard uses a serverless architecture that combines React and Cloudflare for the frontend, API, and AI layer, with Firebase providing authentication and Firestore database services. This approach eliminates the need to maintain a traditional application server or locally hosted language model. The rationale and tradeoffs behind these technology choices are discussed in the Design Alternatives Considered section.

### System Architecture Diagram

[Pending final architecture diagram verification]
## Design Alternatives Considered

| Option | Decision |
| --- | --- |
| Firestore vs. Realtime Database | Firestore supports structured tank and history documents while still supporting realtime listeners. |
| Workers AI vs. Gemini API | Workers AI keeps the AI integration inside Cloudflare. |
| OpenRouter free models | A possible alternative, but it adds another platform, key, and external quota. |
| Ollama or LM Studio | Useful locally, but a public demo would need an always-available model server. |
| River | Useful for streaming ML and anomaly detection, but unnecessary for this conversational MVP. |

## Data Flow

```text
React frontend
    ├── Firebase Authentication → user sign-in and ID token
    ├── Firebase SDK ↔ Cloud Firestore
    │       ├── Live tank subscriptions
    │       └── Authorized simulation writes
    └── Cloudflare Worker
            ├── Request, ID token, and allowlist validation
            ├── Authenticated Firestore retrieval
            ├── Threshold evaluation
            ├── Workers AI request and response
            ├── Escalation processing and support ticket creation
            └── Response returned to React frontend
```

The React frontend uses Firebase Authentication to establish the user's identity and the Firebase SDK for live dashboard subscriptions and authorized simulation writes. When a user sends a chat message, the Cloudflare Worker validates the request and uses the user's Firebase ID token to retrieve the selected tank's data from Firestore. The Worker prepares the AI request using the retrieved readings and detected warnings, and returns the generated response to the frontend. When escalation is required or confirmed by the user, the Worker processes the escalation and creates a support ticket in Firestore, subject to Firestore Security Rules. The AI model never receives unrestricted database access. The application determines whether readings exceed predefined thresholds, and the AI explains the results rather than deciding the warning status.

## Authentication and Authorization

The application requires login before any aquarium data is shown. Firebase Authentication handles email-and-password accounts, while a Firestore allowlist determines which authenticated email addresses may access AquaGuard.

Access controls are applied at three levels:

1. The frontend login flow.
2. Firestore Security Rules.
3. The Cloudflare Worker before processing AI chat and ticket requests.

The frontend login flow controls the user experience, while Firestore Security Rules and the Cloudflare Worker enforce access restrictions.

All approved users can view every tank. Only the owner of a tank can edit readings, start or stop its simulation, inject an anomaly, or change its details. Support ticket creation is also restricted by Firestore Security Rules, which permit approved tank owners to create validated tickets and prevent ticket updates or deletions.

## Simulated Readings

AquaGuard uses simulated water parameter readings and does not require physical aquarium hardware. When the tank owner starts a simulation:

- The application makes small changes to the current readings at a fixed interval.
- A low-probability event can create an ammonia spike, heater fault, or pH shift.
- An anomaly persists for several updates so it is visible on the dashboard.
- Firestore listeners automatically update the readings displayed to approved users.
- An **Inject Anomaly** button allows the tank owner to manually trigger an anomaly for testing and demonstration purposes.
- The simulation stops when its controlling browser session closes.

Only one session controls a tank simulation at a time. Other approved users can view the same readings but cannot write to another user's tank. Readings that exceed configured thresholds trigger warning indicators that can be explained by the AI assistant.
## AI Chat Flow

1. The user selects a tank and asks a question such as, "Why is my tank showing a warning?"
2. The Cloudflare Worker validates the request, the user's Firebase ID token, and allowlist status.
3. The Worker retrieves the authorized tank readings from Firestore.
4. The Worker evaluates the readings against configured thresholds.
5. The Worker sends the readings, detected warnings, and user question to the AI model through Cloudflare Workers AI.
6. The assistant generates a conversational explanation, possible next steps, and an escalation decision. The Worker validates the escalation decision and processes the response before returning it to the frontend.

AI chat runs only after user interaction and does not make automatic requests. AI output is informational and does not replace professional aquarium care guidance. When additional assistance is needed, the application supports ticket creation through the process described in the Human Escalation section.
## Human Escalation

AquaGuard supports human escalation through a ticketing feature integrated with the AI assistant. The interface provides **Chat** and **Tickets** tabs for AI interaction and access to ticket information.

### Escalation Decisions

The Worker requests a structured JSON escalation decision from the AI and validates the returned decision. The supported decision types are:

| Decision | Behavior |
| --- | --- |
| `none` | Continues the AI conversation without creating a support ticket. |
| `ai_required` | Automatically creates a support ticket for the tank owner, subject to authorization and validation. |
| `user_requested` | Prompts the user to confirm or decline escalation. |

When a user requests human assistance, the application displays **Yes, escalate** and **No, continue chat**. If the user confirms escalation, the application submits a request to `POST /tickets/confirm`.

### Ticket Creation and Management

The Worker uses the requesting user's verified Firebase ID token to retrieve current tank readings from Firestore. Tickets are stored at `supportTickets/{tankId}` using an atomic create operation rather than an upsert. Concurrent or repeated requests return the existing ticket, preventing duplicate ticket creation.

Firestore Security Rules permit approved tank owners to create bounded, validated tickets and prevent ticket updates or deletions.

**The current MVP retains one support ticket per tank rather than creating a new ticket for each incident.** Ticket closure and reopening remain future enhancements.

### Ticket Information

Each support ticket contains the following information:

- Tank ID and name
- Requester's Firebase UID and display name
- Creation date and time
- User question
- Escalation reason
- AI-generated answer
- Snapshot of tank readings

Ticket details appear in the selected tank's **Tickets** tab.

## Local Development

### Repository Setup

Clone the AquaGuard repository and navigate to the project root:

```bash
git clone https://github.com/ConanCod3s/animated-fishstick.git
cd animated-fishstick
```

### Dependency Installation

From the repository root, install the project dependencies:

```bash
npm run install:all
```

### Environment Configuration

Complete the Firebase and Cloudflare configuration described in the Installation Guide before running the application. Credentials must be stored securely and must never be committed to the repository.

### Running the Frontend

```bash
cd Frontend
npm run dev
```

### Development Commands

The following commands support code formatting, frontend testing, linting, and application builds:

```bash
npm run format
npm --prefix Frontend test
npm run lint
npm run build
```

### Installation Guide

For detailed prerequisites, environment configuration, external service setup, backend startup, and troubleshooting instructions, refer to the Installation Guide.

[Installation Guide link pending completion.]

## Team Roles and Contributions
### Gregory Chambers — Lead Architect and System Design

- Own the overall architecture diagram.
- Identify the frontend, backend, database, and AI modules.
- Show component communication, data flow, system boundaries, and external services.
- Coordinate with the other roles so the architecture remains consistent.
- Deliver the system architecture diagram.

### Joshua Cohen — Interface Designer and API Contracts

- Define how application components communicate.
- Specify API endpoints such as `GET /api/tanks`.
- Define JSON request and response formats.
- Document component methods, data types, validation rules, and error handling.
- Deliver the interface contracts and data structures.

### Rhyanna Bosch — Integration Lead and AI Architecture

- Plan how the AI feature connects to the system.
- Define what data is sent to the AI and what it returns.
- Document how AI failures or unavailable services are handled.
- Ensure AI integration does not interfere with normal application functions.
- Deliver the AI integration strategy in coordination with the architecture and interface contracts.

### Ronnie Allen — Interface Designer and API Contracts

- Define how application components communicate.
- Specify API endpoints such as `GET /api/tanks`.
- Define JSON request and response formats.
- Document component methods, data types, validation rules, and error handling.
- Deliver the interface contracts and data structures.

### Tiffany Mitchell — Integration Lead and Technical Documentation

- Developed and implemented an automated component test (`TankWarnings.test.cjs`) using Jest to verify warning visibility and owner-specific permissions for clearing warnings.
- Updated the Jest configuration to support component test discovery and verified successful execution of the full test suite (13 tests across four suites at the time of the change).
- Participated in collaborative software development through GitHub, including automated test implementation (PR #42) and Alpha Release peer review (PR #33).
- Identified and documented a temperature unit inconsistency between the tank dashboard and tank detail page during Alpha Release testing.
- Authored the System Design Specification (SDS), consolidating the team's technical inputs into a comprehensive document covering system architecture, interface contracts, data structures, component interactions, and AI integration.
- Created the system architecture diagram using Draw.io, illustrating system components, interfaces, external services, system boundaries, and data flow.
- Conducted a comprehensive review and revision of AquaGuard's README for the final release, ensuring alignment with the system implementation, architecture, technical specifications, and project requirements.
- Reviewed system integration and consistency between the system design, application implementation, and project requirements.
- Coordinated team deliverables, internal deadlines, documentation reviews, and technical verification requirements.
- Developed and maintained the final portfolio documentation checklist and Technical Fact Sheet to support documentation accuracy, consistency, and rubric compliance.

Peer review and collaboration were shared team responsibilities throughout the project, supporting consistency between the documentation, system architecture, code, and final application.

## References

- Cloudflare. (n.d.-a). *gemma-4-26b-a4b-it (Google).* Cloudflare Workers AI. Retrieved October 27, 2026, from <https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/>
- Cloudflare. (n.d.-b). *React + Vite.* Cloudflare Workers. Retrieved October 27, 2026, from <https://developers.cloudflare.com/workers/framework-guides/web-apps/react/>
- Cloudflare. (2026a, October 12). *Limits.* Cloudflare Workers. <https://developers.cloudflare.com/workers/platform/limits/>
- Cloudflare. (2026b, October 20). *Pricing.* Cloudflare Workers AI. <https://developers.cloudflare.com/workers-ai/platform/pricing/>
- Firebase. (n.d.-a). *Usage and limits.* Retrieved October 27, 2026, from <https://firebase.google.com/docs/firestore/quotas>
- Firebase. (n.d.-b). *Use the Cloud Firestore REST API.* Retrieved October 27, 2026, from <https://firebase.google.com/docs/firestore/use-rest-api>
- OpenRouter. (n.d.). *Models.* Retrieved October 27, 2026, from <https://openrouter.ai/models?order=top-weekly&output_modalities=text&variant=free>
