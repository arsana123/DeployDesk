DeployDesk: Cloud Deployment & Engineering Operations Platform

A MERN application that lets a development team organise projects, track deployments, manage incidents and review engineering activity in one place.

Deployments are simulated. Status changes are made by hand and stored in MongoDB. Nothing is deployed to real infrastructure.

Problem

Project details, deployment results and incident follow-ups often end up in separate tools or chat threads. DeployDesk keeps them linked to the project they belong to.

Features and functionality
Authentication: registration, login, logout and saved sessions.
Roles: admins manage projects, users, assignments and deletions. Developers see projects they own or belong to, and work on their deployments and incidents.
Dashboard: project, deployment and incident counts, a deployment results chart, a severity chart and recent records.
Projects: create, view, edit, delete, search and filter. A project with deployments or incidents cannot be deleted.
Deployments: create, filter and move through controlled states.
Incidents: report, assign, update, resolve with notes, delete, search and filter.
Insights: failed deployments, unresolved critical incidents and recent history.
Admin: activity logs, role changes and user deletion.
Main workflow
An admin creates a project and adds developers.
A developer creates a deployment: pending → running → successful | failed. A successful one can be rolled_back.
A developer reports an incident and an admin assigns it.
The incident is resolved with resolution notes.
Technologies
Layer	Tools
Frontend	React 18, Vite 6, React Router 6, Tailwind CSS 4, Axios, Recharts, Lucide
Backend	Node.js, Express 5, Mongoose 8, JWT, bcryptjs, Helmet, CORS, express-rate-limit
Database	MongoDB
Testing	Vitest, Supertest, a Node end-to-end script
Architecture
React (Vite, :5173) → /api proxy → Express (:5000) → Mongoose → MongoDB

A request passes through Helmet, CORS and JSON parsing, then authentication (except /api/auth), a route handler, and a central error handler.

backend/
  config/       database connection
  models/       User, Project, Deployment, Incident, ActivityLog
  routes/       auth, projects, operations (deployments, incidents, dashboard, users)
  middleware/   authentication, admin check, errors
  services/     access rules, state transitions, pagination, activity logging
  tests/        unit/API tests and end-to-end script
frontend/src/
  api.js        Axios client and interceptors
  ui.jsx        shared table, form, pager and hooks
  resources.js  field and column configuration
  pages.jsx     list and detail screens
  views.jsx     dashboard, insights, users, login, profile
  main.jsx      routing and layout
Data relationships

A project has an owner and members (users). Deployments and incidents each reference one project. A deployment records who triggered it, an incident can have an assignee, and each activity log records the acting user.

Setup

Requirements: Node.js 20.6 or later, and MongoDB running locally or a MongoDB Atlas connection string.

git clone <YOUR_REPOSITORY_URL>
cd <REPOSITORY_FOLDER>/backend
npm install
cp .env.example .env
Variable	Purpose
PORT	API port. Keep 5000, which the frontend proxy expects
MONGODB_URI	MongoDB connection string
JWT_SECRET	Long random string
CLIENT_ORIGIN	Allowed frontend origin
ADMIN_EMAIL, ADMIN_PASSWORD	Admin account created by the seed script
Run

Terminal 1, from backend:

npm run seed
npm start

Terminal 2, from the repository root:

cd frontend
npm install
npm run dev

Open http://localhost:5173 and log in with your admin credentials. New registrations are developers.

API

All routes start with /api. All except auth need Authorization: Bearer <token>.

Method and path	Access
POST /auth/register, POST /auth/login	Public
GET /projects, GET /projects/:id	Admin, owner or member
POST /projects, PATCH and DELETE /projects/:id	Admin
GET, POST /deployments; GET /deployments/:id	Project access
PATCH /deployments/:id/status	Project access
GET, POST /incidents; GET, PATCH /incidents/:id	Project access (assigning: admin)
DELETE /incidents/:id	Admin
GET /dashboard	Signed in, scoped to own projects
GET /activities, GET /users; PATCH, DELETE /users/:id	Admin
Security notes

Passwords are hashed with bcrypt and never returned. Tokens expire after 8 hours and authentication routes are rate limited. The token is stored in localStorage, which is simple but exposed to XSS. Logout removes it from the browser; there is no server-side revocation.

Testing and debugging
cd backend
npm test

The 3 tests cover missing tokens, invalid registration and login input, and deployment transitions.

The end-to-end script makes 30 API checks. With both servers running, use a test database seeded with the admin credentials from .env.example, then run node tests/e2e.mjs from backend.

Results during development: 3/3 tests and 30/30 API checks passed, and npm run build succeeded.

Bug found and fixed: the user list returned HTTP 500 because pagination tried to populate an empty field path. The end-to-end script caught it, and population now runs only when a field is given.

Screenshots

TO ADD: dashboard, project details, deployment details and incident details, or a link to a short demo video.

AI development experience

The initial code and tests were generated with Claude (Anthropic).

TO ADD: two or three sentences on how you used Code0, what it did well and where you had to correct it.

Code0 tasks
Task	How Code0 helped	What I verified independently	Outcome
Understand the request flow	TO FILL	TO FILL	TO FILL
Review authentication and dependencies	TO FILL	TO FILL	TO FILL
Restrict incident assignees to project members	TO FILL	TO FILL	TO FILL
Add a test for unassigned developer access	TO FILL	TO FILL	TO FILL
Known limitations
The interface has not yet had a manual browser test, and there are no frontend tests.
No date-range filters or sorting controls, and the profile page is read-only.
Incidents can be assigned to users outside the project.
Assignment and resolution are logged as general incident updates.
Project and user dropdowns load at most 100 entries.
The frontend bundle is not code-split.