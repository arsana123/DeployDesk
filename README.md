# DeployDesk

DeployDesk is a MERN application for organizing projects, simulated deployments, incidents, and engineering activity. Deployment status changes are stored in MongoDB; the app does not deploy to real infrastructure.

## Features

- Admin-managed projects, team membership, users, and activity history
- Developer access to projects they own or belong to, with project-scoped deployments and incidents
- Dashboard metrics, deployment and incident insights, search, filters, and pagination
- Deployment workflow: pending, running, successful or failed; successful deployments can be rolled back
- Incident reporting, status updates, resolution notes, and admin assignment

## Architecture

React (Vite) calls the Express API through the `/api` development proxy. Express applies security middleware and authentication, route handlers use Mongoose models, and MongoDB stores users, projects, deployments, incidents, and activity logs.

## Technology

| Layer | Stack |
|---|---|
| Frontend | React 18.3, Vite 6.4, React Router 6, Tailwind CSS 4, Axios, Recharts, Lucide |
| Backend | Node.js 20.19+, Express 5, Mongoose 9.13.6, MongoDB Node driver 7.9.1, JWT, bcryptjs, Helmet, CORS, express-rate-limit |
| Testing | Vitest 5.1.2, Supertest 7.3.2, Node.js E2E script |

## Setup

Requirements: Node.js 20.19.0 or later and MongoDB local or Atlas.

From the repository root, configure and start the backend:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
npm run seed
npm start
```

Set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env`. The example values are for local development and tests. In production, the API refuses to start if the JWT secret or admin credentials are missing or still set to their example values. The seed script does not perform this production check, so do not run it with example credentials in a production environment.

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. New registrations receive the developer role.

## API and access

All API paths are under `/api`; all routes except registration and login require a bearer token. Project reads and project operations are scoped to projects the signed-in user owns or belongs to. Project and user administration is admin-only. Only admins may assign incidents, and the assignee must exist and own or belong to the incident's project.

## Security and verification

Passwords are bcrypt-hashed, JWTs expire after eight hours, and authentication routes are rate-limited. The browser stores its token in `localStorage`, which is exposed to XSS, and logout does not revoke tokens server-side.

Run backend tests with:

```powershell
npm --prefix backend test
```

Latest verified result: **3 test files and 12 tests passed**. The E2E script is `backend/tests/e2e.mjs`; it needs MongoDB, the API, Vite, and a seeded local admin. No E2E result or manual browser test is claimed.

## AI development experience

Claude generated the initial application and tests. CodeZero was used to trace the frontend-to-database request flow, review authentication and dependencies, add production environment validation and tests, and update vulnerable dependency versions. The latest recorded backend test run passed; no browser test or E2E run is recorded.

## CodeZero activity

| Work | CodeZero contribution | Verification evidence / current status |
|---|---|---|
| Understand request flow and architecture | Traced the React API client, Express middleware/routes, services, Mongoose models, and database connection. | Reviewed the current source; no runtime workflow result is claimed. |
| Review authentication and dependencies | Reviewed JWT/password handling, access checks, package manifests, lockfile, and reported audit findings. | Current manifests and lockfile specify Mongoose 9.13.6, MongoDB driver 7.9.1, and Vitest 5.1.2; no post-upgrade audit result is claimed. |
| Restrict incident assignments to project members | Added admin-only assignment checks, user existence validation, and project owner/member validation. | The API tests cover owner, member, outsider, unknown user, and non-admin cases; all 12 backend tests pass. |
| Add access-control test coverage | Added automated API cases for incident assignment authorization and E2E checks for project owner/member/outsider assignment. | The backend suite passes 3 files and 12 tests. The E2E script has not been run. |
| Add production environment validation | Added production checks for missing/example JWT and admin credentials, called before API startup, with configuration tests. | The backend suite passes 3 files and 12 tests, including the configuration and assignment API tests. |
| Upgrade vulnerable dependencies | Updated backend Mongoose/Vitest versions and lockfile, replaced the deprecated Mongoose update-result option, and updated the Node.js requirement. | The current dependency versions are recorded above; no post-upgrade audit or E2E result is claimed. |

## Known limitations

- No frontend test suite, date-range filters, or sorting controls; the profile page is read-only.
- Project and user selectors load at most 100 entries.
- Assignment and resolution are recorded as general incident updates.
- The frontend bundle is not code-split.
- The browser workflow has not been manually tested, and the E2E script has not been run in this verification.

## Screenshots

**Screenshots not added yet.** Add dashboard, project, deployment, and incident screenshots here before submission.
