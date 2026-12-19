# AssetOps — IT Asset & Incident Management System

AssetOps is a full-stack MERN application that centralizes IT equipment, support incidents and maintenance operations. It replaces fragmented spreadsheets and email with searchable records, role-based workflows and a dashboard backed by MongoDB.

## Problem statement

Organizations need a reliable way to track who uses each IT asset, report and resolve technical problems, and plan maintenance. Managing these workflows separately makes it difficult to see asset availability, follow incident progress and maintain an audit trail. AssetOps provides a single application for these activities.

## Features

- Registration, login, profile updates and JWT authentication via HttpOnly cookies
- Asset inventory CRUD, assignment, lifecycle status, pagination, filtering and history
- Incident reporting, technician assignment, priority, comments, status transitions and resolution notes
- Maintenance scheduling, assignment, completion/cancellation with asset status restoration
- Role management, account activation and activity logs
- Live MongoDB-backed dashboard and responsive React interface
- Request validation, centralized error handling, automated tests and a GitHub Actions workflow

## User roles

| Role | Access |
|---|---|
| Administrator | Manage assets, incidents, maintenance, users and logs; view the full dashboard |
| Employee | View assigned assets, report issues, track own incidents and comment |
| Technician | View assigned incidents and maintenance, access related assets, update work and resolution notes |

### Example workflow

1. An administrator creates an asset and assigns it to an employee.
2. The employee reports an incident associated with that asset.
3. The administrator reviews the incident and assigns a technician.
4. The technician updates its status, adds comments and resolves it with resolution notes.
5. Maintenance can be scheduled for the asset and tracked to completion. Authorized users can see the updated records and dashboard.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Axios, Recharts, Tailwind CSS, Lucide React |
| Backend | Node.js, Express, Mongoose, express-validator |
| Database | MongoDB (Community Server or Atlas) |
| Authentication and security | JWT, bcryptjs, HttpOnly cookies, Helmet, rate limiting, CORS and request-origin validation |
| Testing | Jest, Supertest, MongoDB Memory Server, Vitest, React Testing Library |
| Tooling | Oxlint, npm, Git, GitHub Actions, Code0 (VS Code extension) |

## Application architecture

The application follows a three-tier architecture. React handles the presentation layer; Express middleware and controllers handle authorization, validation and operations; Mongoose models communicate with MongoDB.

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

### Data model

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

These are conceptual relationships implemented through Mongoose references; they are not SQL foreign-key constraints. The application validates access and referenced records in its backend workflows.

### Project structure

```text
AssetOps/
├── backend/src/   Express app, controllers, models, routes, services, middleware
├── backend/tests/ Mocked API tests and real-MongoDB integration tests
├── frontend/src/  React pages, components, context and API client
├── docs/         API, architecture, testing, limitations and AI activity log
├── postman/      API collection and environment
├── screenshots/  Application screenshots
├── .github/      Continuous integration workflow
└── package.json  Root development scripts
```

For more detail, see [architecture documentation](docs/ARCHITECTURE.md).

## Setup and installation (Windows / VS Code)

### Prerequisites

- Node.js 24 LTS and npm
- Git (to clone the repository)
- MongoDB Community Server or MongoDB Atlas
- VS Code (recommended)

### 1. Open the project

Clone this repository using its GitHub URL, or download and extract it. Open the AssetOps root folder in VS Code. Run every command below from the project root in PowerShell.

```powershell
npm run install:all
```

### 2. Configure environment variables

For a new installation, create local configuration files from the supplied examples. If you already configured your project, do not overwrite your existing configuration.

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

In `backend/.env`, replace the example JWT secret with the newly generated random value and choose a strong administrator password.

| Backend variable | Local development value or purpose |
|---|---|
| PORT | 5000 |
| NODE_ENV | development |
| MONGODB_URI | Local MongoDB URI or your private Atlas connection URI |
| JWT_SECRET | Fresh random secret generated above |
| JWT_EXPIRES_IN | 1d |
| CLIENT_URL | http://localhost:5173 |
| SEED_ADMIN_EMAIL | admin@example.com |
| SEED_ADMIN_PASSWORD | A strong password you choose |
| ALLOW_DEMO_RESET | no |

The default local MongoDB connection is `mongodb://127.0.0.1:27017/assetops_demo`. If using a local server, start the MongoDB service.

For MongoDB Atlas, create a database user, allow your current IP address in the project's IP access list, and use the connection string from Atlas. Specify the `assetops_demo` database before the URI query parameters. Use a dedicated disposable development database.

In `frontend/.env`, use:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Real credentials, connection strings and JWT secrets belong only in private environment files. Commit the example files, not the actual `.env` files.

### 3. Initialize fictional demonstration data

```powershell
npm run seed
```

Seeding creates 15 fictional assets, 10 incidents and 5 maintenance records in a fresh demo database. It is designed not to duplicate or delete existing records. Do not use the demo seed against a production database.

### 4. Run the application

```powershell
npm run dev
```

| Service | Local URL |
|---|---|
| Frontend | http://localhost:5173 |
| API base | http://localhost:5000/api/v1 |
| Health endpoint | http://localhost:5000/api/v1/health |

Use **localhost** consistently for the frontend and API to avoid mismatched cookie origins. Open the frontend and sign in with a demo account. Press Ctrl+C in the terminal to stop the servers.

### Demo accounts (development only)

| Role | Email | Password |
|---|---|---|
| Administrator | admin@example.com | Value chosen as SEED_ADMIN_PASSWORD |
| Employee | asha@example.com | Employee123! |
| Employee | kiran@example.com | Employee123! |
| Technician | dev@example.com | Employee123! |
| Technician | nina@example.com | Employee123! |

These fictional seeded employee and technician credentials are for local demonstration only. Never reuse them in a production deployment. If the administrator email or password was previously changed, use the actual configured account.

The optional destructive `npm run reset` is restricted to development with database name `assetops_demo` and explicit `ALLOW_DEMO_RESET=yes`. Keep this flag disabled unless you intentionally want to erase a disposable demo database.

## REST API

The API base path is `/api/v1`.

| Resource | Purpose |
|---|---|
| /auth | Registration, login, session, profile and password management |
| /assets | Inventory, assignment and lifecycle operations |
| /incidents | Issue reporting, assignment, comments and resolution |
| /maintenance | Scheduling, status updates and completion |
| /users | Role and account management |
| /dashboard | Role-scoped statistics and chart data |
| /activity-logs | Administrative activity history |
| /health | API availability check |

See the [complete API reference](docs/API_DOCUMENTATION.md). Import the collection and environment in the `postman/` directory for manual API validation.

## Screenshots and demonstration

The following screenshots are included in the project archive and show the application running with fictional seeded data.

### Operations dashboard

![Operations dashboard](screenshots/dashboard.png)

### Login

![Login](screenshots/login.png)

### Asset inventory

![Asset inventory](screenshots/assets.png)

### Incident management

![Incident management](screenshots/incidents.png)

### Incident details and resolution

![Incident details and resolution](screenshots/incident-details.png)

### Maintenance management

![Maintenance management](screenshots/maintenance.png)

## Testing and debugging

### Run automated tests and checks

```powershell
npm test
npm run test:integration
npm run lint
npm run build
```

### Observed Windows development results

| Check | Result |
|---|---|
| Backend API tests (mocked models) | 6/6 passed |
| Frontend tests | 2/2 passed |
| Database integration tests | 5/5 passed |
| **Total automated tests** | **13/13 passed** |
| Frontend production build | Successful; bundle-size warning |
| Frontend lint (Oxlint) | Seven warnings, zero errors |

The backend and frontend quick tests were run using Jest/Supertest and Vitest respectively. The integration suite runs against a separate temporary MongoDB process and a dedicated test database rather than Atlas. The five integration cases cover registration and password hashing, duplicate records, asset assignment and authorization, incident workflow and scoped access, maintenance transitions and uniqueness, dashboard scoping, origin validation and logout.

### Windows debugging experience

The first integration run timed out during MongoMemoryServer startup. The existing configuration included non-Windows startup options. The startup arguments were made platform-specific (an empty list on Windows), and the Jest timeout was increased from 120,000 to 300,000 milliseconds. The pinned MongoDB binary remained version 7.0.28.

The subsequent Windows run completed with all five integration tests passing in approximately 22.5 seconds. These changes were made and tested before the subsequent Code0 testing review. The isolated integration tests do not require the live Atlas cluster to be accessible.

The test results describe observed runs, not a guarantee that every possible workflow is defect-free. Additional coverage and lint cleanup are listed below.

See [testing notes](docs/TESTING.md) for the reviewer workflow and other checks.

## Code0 AI development experience

The [Code0 VS Code extension by Frigga Cloud](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was installed and used with OpenRouter for four genuine review activities. Code0 analyzed the existing application and suggested improvements. The reviews were performed after the core project was developed; Code0 is not credited with generating or fixing code that was completed independently or with other tools.

### Activity 1 — Application architecture and maintainability

- **Task:** Review the React and Express project structure and explain the architecture.
- **Code0 assistance:** Suggested feature-based grouping of routes, controllers and models, a more consistent error strategy, and stronger client state management as the project grows.
- **Independent verification:** The documented folder structure, observed startup of both development servers, working React dashboard and successful API/database test runs provide evidence for the basic full-stack architecture. These checks do not prove every suggested restructuring is necessary.
- **Outcome:** Retained the existing maintainable structure and lightweight React AuthContext rather than adding unnecessary complexity. Feature grouping and larger state-management tools remain possible future improvements.

### Activity 2 — Authentication and authorization review

- **Task:** Review the authentication controller, middleware, token utilities, user model and React authentication context.
- **Code0 assistance:** Explained bcryptjs password hashing, signed JWTs, HttpOnly cookies, role checks, scoped data access and the existing SameSite/JSON/origin-based CSRF mitigations. Suggested explicit CSRF tokens, shorter token lifetimes/revocation and stricter login controls.
- **Independent verification:** The integration suite passed cases for hashed passwords, duplicate email rejection, prevention of public registration role elevation, unauthorized access, origin validation and logout.
- **Outcome:** Documented the tested security workflows and identified future enhancements. No new token revocation or CSRF-token mechanism is claimed to have been implemented by this review.

### Activity 3 — MongoDB model and index review

- **Task:** Review the User, Asset, Incident, Maintenance and ActivityLog models.
- **Code0 assistance:** Analyzed schema types, ObjectId references, enum constraints, unique fields, search indexes and the partial unique index preventing simultaneous in-progress maintenance for an asset. Suggested indexes for frequent compound queries and possible soft-delete support.
- **Independent verification:** The integration suite passed database persistence, duplicate email and asset-tag rejection, literal search, assignment and overlapping maintenance checks.
- **Outcome:** Confirmed the tested database operations; documented indexing and lifecycle improvements as future considerations rather than making unmeasured schema changes.

### Activity 4 — Integration testing and debugging review

- **Task:** Review `backend/tests/database.integration.test.js`, explain its five integration cases and identify missing coverage.
- **Code0 assistance:** Explained the isolated MongoDB test process, pinned binary, Windows-compatible startup arguments and Jest timeout. Identified gaps such as profile/password change, user status, more filter and pagination cases, activity logs and other error paths.
- **Independent verification:** Before this review, the Windows startup issue was corrected and `npm run test:integration` was rerun successfully (5/5). The quick backend and frontend suites had also passed (6/6 and 2/2).
- **Outcome:** Documented 13 passing tests and identified a targeted list of additional tests. The Code0 review provided understanding and test-planning assistance, not the original Windows fix or new test implementation.

Code0 suggestions were assessed against the current application scope and the observed verification results. Suggestions that were not necessary for this assessment were retained as future improvements.

See the [detailed Code0 activity log](docs/CODE0_USAGE.md).

## Deployment (optional)

A local demonstration is provided; a production deployment is not claimed.

Build the frontend with `npm run build` (unset VITE_API_BASE_URL or set it to `/api/v1` for production). The backend can serve `frontend/dist` from the same origin in production. An HTTPS Node.js host can run `npm --prefix backend start` with secure configuration, including `NODE_ENV=production`, `CLIENT_URL` set to the exact HTTPS origin, a private MongoDB URI and a fresh JWT secret. Configure a suitable administrator provisioning process and reverse proxy. Do not run the development seed against production. Independent cross-site cookie deployment is not configured.

## Known limitations and future enhancements

- JWT logout clears the browser cookie; previously issued tokens are not centrally revoked.
- Existing request-origin, JSON-content and cookie mitigations are in place; an explicit CSRF token mechanism is not implemented.
- Some multi-document maintenance and audit operations are not fully transactional.
- Some API endpoints and edge cases need more automated test coverage.
- Frontend lint still reports seven warnings, and the build reports a bundle-size warning.
- Notifications, attachments, password reset, email verification and MFA are outside the current scope.
- Large deployments may require paginated assignment pickers and additional query-performance improvements.
- The application has been demonstrated locally; production readiness and a deployed URL are not claimed.

Potential enhancements include email notifications, QR-code asset tracking, exportable operational reports, additional authentication improvements, AI-assisted predictive maintenance and cloud deployment.

See [known limitations](docs/KNOWN_LIMITATIONS.md) for additional technical context.

## Author

**Sumanth Reddy** — B.Tech Computer Science and Engineering, GITAM University.

GitHub: [sumanth1709](https://github.com/sumanth1709)
