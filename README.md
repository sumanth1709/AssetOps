# AssetOps — IT Asset & Incident Management System

A full-stack MERN application that centralizes IT equipment, support incidents and maintenance operations. It replaces fragmented spreadsheets and email with searchable records, role-based workflows and live dashboard counts.

## Features

- Registration, login, profile updates and JWT authentication via HttpOnly cookies
- Asset inventory CRUD, assignment, lifecycle status, pagination, filtering and history
- Incident reporting, technician assignment, priority, comments, status transitions and resolution notes
- Maintenance scheduling, assignment, completion/cancellation with asset status restoration
- Role management, account activation and activity logs
- Live MongoDB-backed dashboard and responsive React interface
- Request validation, centralized error handling, automated tests and CI

## Roles

| Role | Access |
|---|---|
| Administrator | Manage assets, incidents, maintenance, users and logs; full dashboard |
| Employee | View assigned assets, report issues, track own incidents, comment |
| Technician | View assigned incidents and maintenance, access related assets, update work and resolution notes |

## Technology stack

React, Vite, React Router, Axios, Recharts, Tailwind CSS, Lucide React; Node.js, Express, Mongoose, MongoDB, bcryptjs, JWT, express-validator; Jest, Supertest, MongoDB Memory Server, Vitest, React Testing Library; GitHub Actions.

## Architecture

```mermaid
flowchart LR
  UI[React pages and context] -->|Axios / JSON + cookie| API[Express REST API]
  API --> MW[Authentication / authorization / validation]
  MW --> CTRL[Controllers]
  CTRL --> M[Models / Mongoose]
  CTRL --> S[Activity service]
  S --> M
  M --> DB[(MongoDB)]
```

```mermaid
erDiagram
  USER ||--o{ ASSET : assigned
  USER ||--o{ INCIDENT : reports
  USER ||--o{ INCIDENT : assigned_technician
  ASSET ||--o{ INCIDENT : related
  ASSET ||--o{ MAINTENANCE : related
  USER ||--o{ MAINTENANCE : assigned_technician
  USER ||--o{ ACTIVITY_LOG : performs
```

```text
AssetOps/
├── backend/src/   Express app, controllers, models, routes, services, middleware
├── backend/tests/ Mocked API tests and real MongoDB integration tests
├── frontend/src/  React pages, components, context and API client
├── docs/         API, architecture, testing, limitations, Code0 log
├── postman/      API collection and environment
├── screenshots/  Application evidence (when captured)
├── .github/      Continuous integration
└── package.json  Root development scripts
```

## Setup (Windows / VS Code)

Prerequisites: Node.js 24 LTS, npm, Git, and MongoDB Community Server or MongoDB Atlas.

Open the extracted `AssetOps` folder in VS Code. In PowerShell:

```powershell
npm run install:all
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the generated random value into `backend/.env` as `JWT_SECRET`. Set `SEED_ADMIN_PASSWORD` to a strong password you choose. Keep `NODE_ENV=development`, `CLIENT_URL=http://localhost:5173`, and `SEED_ADMIN_EMAIL=admin@example.com` for local testing. The default local database is `mongodb://127.0.0.1:27017/assetops_demo`.

For MongoDB Atlas, create an account, database user and allow your IP in the cluster's network settings. Set MONGODB_URI to the connection URI and explicitly specify the `assetops_demo` database. Never commit the resulting .env. Start the local MongoDB service if using a local database.

```powershell
npm run seed
npm run dev
```

Frontend: http://localhost:5173  
API: http://localhost:5000/api/v1  
Health: http://localhost:5000/api/v1/health

Use **localhost** consistently for both frontend and API (not a mixture of localhost and 127.0.0.1).

### Demo accounts (development only)

| Role | Email | Password |
|---|---|---|
| Administrator | admin@example.com | Value you set as SEED_ADMIN_PASSWORD |
| Employee | asha@example.com | Employee123! |
| Employee | kiran@example.com | Employee123! |
| Technician | dev@example.com | Employee123! |
| Technician | nina@example.com | Employee123! |

Seeding creates fictional data (15 assets, 10 incidents, 5 maintenance records) without deleting existing records. Use a dedicated disposable demo database. The optional destructive `npm run reset` is restricted to development with database name `assetops_demo` and explicit `ALLOW_DEMO_RESET=yes`. Do not run reset on important data.

### Testing and development commands

```powershell
npm test
npm run test:integration
npm run lint
npm run build
```

See [testing notes](docs/TESTING.md) for results and the reviewer workflow. The separate integration suite uses an isolated MongoDB process and validates persisted records, authentication, asset management, incident workflows, maintenance, authorization and dashboard data.

## API

The base path is `/api/v1`. Routes cover auth, assets, incidents, maintenance, users, dashboard, activity-logs and health. See [complete API reference](docs/API_DOCUMENTATION.md). The Postman collection and environment can be imported for manual validation.

## Screenshots & demo

Captured from the running application connected to a seeded local MongoDB instance:

![Dashboard](screenshots/dashboard.png)

[Login screen](screenshots/login.png) · [Asset inventory](screenshots/assets.png) · [Incidents](screenshots/incidents.png) · [Resolved incident and comment](screenshots/incident-details.png) · [Maintenance](screenshots/maintenance.png)

Add a 3–5 minute demo video link here after recording your run.

## Code0 AI development experience

Code0 is a mandatory assessment requirement. The [Code0 activity log](docs/CODE0_USAGE.md) includes suggested development tasks and a template. Complete and document 3–5 actual Code0 activities yourself before submission, including what you verified and the result. No Code0 history is claimed on your behalf.

## Deployment (optional)

Build the frontend with `npm run build` (unset VITE_API_BASE_URL or set it to `/api/v1` for production). Deploy the complete repository to an HTTPS Node.js host and run `npm --prefix backend start`; the backend can serve `frontend/dist` from the same origin in production. Configure `NODE_ENV=production`, `CLIENT_URL` to the exact HTTPS origin, `MONGODB_URI`, and a unique production JWT secret. Configure the host's reverse proxy and use an appropriate database administrator provisioning process. Do not run the development seed against production. Independent cross-site cookie deployment is not configured.

## Known limitations

See [known limitations](docs/KNOWN_LIMITATIONS.md). This assessment project is not claimed to be production-ready.

## Author

Sumanth Reddy — B.Tech Computer Science and Engineering, GITAM University.
