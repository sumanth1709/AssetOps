# Verification and testing

Run from the repository root:

```powershell
npm test
npm run test:integration
npm run lint
npm run build
```

The quick suite runs six Supertest tests against isolated model mocks and two React tests. The integration suite starts its own temporary MongoDB 7.0.28 process (downloaded on first run) and creates a separate database. It never reads `MONGODB_URI` or modifies a live database. On Debian 13 the test was executed with `MONGOMS_DISTRO=debian-12` to use MongoDB's compatible Debian build; Windows users need not set that variable. The temporary process uses an empty startup-argument list on Windows and retains the non-Windows diagnostic-collection and Unix-socket arguments on other platforms. The test timeout is five minutes in the Windows development copy.

## Verification matrix (17 December 2026)

| Check | Result |
|---|---|
| Six mocked API tests | Passed |
| Five real-MongoDB workflow tests | Passed |
| Two React tests | Passed |
| Frontend production build | Passed; bundle-size warning |
| Frontend lint | Completed with warnings; no blocking errors |

The real database tests verify password hashing, duplicate email rejection, public registration role restrictions, cookies, role changes, asset creation/persistence and duplicate tags, literal search, invalid IDs and pagination, unauthorized access, incident field allowlisting, technician assignment, comments, status transitions and mandatory resolution notes, maintenance start/cancel/complete, overlapping maintenance rejection, dashboard scope, retirement, origin validation and logout.

The first integration attempt failed with the original MongoDB driver handshake. Using Mongoose 8.19.4 corrected the compatibility issue; the real database suite passed. Frontend registration test selectors were corrected after adding the show-password control.

## Windows verification update

The first Windows integration run timed out while starting MongoMemoryServer. The developer set platform-specific startup arguments (empty on Windows) and increased the Jest timeout from 120,000 to 300,000 milliseconds. The next run reported 5/5 integration tests passed in 22.478 seconds. The earlier Windows quick suites passed 6/6 mocked API tests and 2/2 React tests; the production build succeeded with a bundle-size warning, and Oxlint reported seven warnings and zero errors. Total observed automated tests: 13/13 passed. The later Code0 review explained the tests and suggested further coverage; it did not perform the earlier fix.

## Manual workflow for reviewers

1. Seed a disposable development database; log in as administrator.
2. Create an available laptop, search for its tag, edit its location, and assign it to a seeded employee.
3. Log out, log in as that employee, confirm the assigned asset is visible, and report an incident.
4. Log in as administrator, assign the incident to a technician, and adjust priority.
5. Log in as the technician, move it to In Progress, add a comment, enter resolution notes and resolve it.
6. Schedule preventive maintenance as administrator, assign the technician, then start and complete/cancel it as technician. Confirm the asset returns to its correct status.
7. Verify another employee cannot retrieve the incident or asset by URL.
8. Inspect activity logs, search filters, dashboard counts, profile changes and logout.

Record any further manual results and screenshot evidence when performed.

## Live local smoke check

A real local MongoDB server was seeded twice, then both application servers were started. HTTP checks confirmed the React login route returned 200, the backend health endpoint responded, cookie login and logout worked, and the seeded dashboard/list APIs returned exactly 15 assets, 10 incidents, 5 maintenance records and 2 technician accounts. Re-running seed did not duplicate those records.

## Browser smoke check

Passed in headless Chromium with the real seeded database: login, dashboard display, assets, incidents, maintenance, employee incident reporting, administrator assignment to a technician, technician In Progress/Resolved transitions, resolution notes, commenting and logout. No uncaught JavaScript page errors were observed. Six genuine screenshots are in the screenshots directory.
