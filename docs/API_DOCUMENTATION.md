# REST API reference

Base URL: `http://localhost:5000/api/v1`. JSON payloads. Login/registration set an HttpOnly cookie; Postman retains it in its cookie jar. Requests from the React origin include credentials.

| Method | Endpoint | Access |
|---|---|---|
| GET | /health | Public (process liveness) |
| POST | /auth/register | Public; creates employee only |
| POST | /auth/login | Public |
| POST | /auth/logout | Public |
| GET | /auth/me | Authenticated |
| PATCH | /auth/profile | Own profile |
| PATCH | /auth/change-password | Own account |
| GET | /assets | Role-scoped |
| POST | /assets | Administrator |
| GET | /assets/:id | Role-scoped |
| PATCH | /assets/:id | Administrator |
| DELETE | /assets/:id | Administrator; retires if referenced |
| PATCH | /assets/:id/assign | Administrator; employeeId or null |
| GET | /incidents | Role-scoped |
| POST | /incidents | Administrator or employee with assigned asset |
| GET | /incidents/:id | Role-scoped |
| PATCH | /incidents/:id | Administrator; title, description, priority, category, notes |
| PATCH | /incidents/:id/assign | Administrator; assignedTo technician ID or null |
| PATCH | /incidents/:id/status | Administrator or assigned technician |
| POST | /incidents/:id/comments | Role-scoped; message |
| GET | /maintenance | Role-scoped |
| POST | /maintenance | Administrator |
| GET | /maintenance/:id | Administrator or assigned technician |
| PATCH | /maintenance/:id | Administrator; scheduled records only |
| PATCH | /maintenance/:id/status | Administrator or assigned technician |
| GET | /users | Administrator |
| GET | /users/:id | Administrator |
| PATCH | /users/:id/status | Administrator; isActive boolean |
| PATCH | /users/:id/role | Administrator; employee/technician only |
| GET | /dashboard/stats | Role-scoped |
| GET | /dashboard/charts | Role-scoped |
| GET | /dashboard/recent-activity | Role-scoped |
| GET | /activity-logs | Administrator |

List endpoints return `{success,message,data,pagination:{total,page,limit,pages}}`. Page ≥ 1; limit 1–100. Assets support search, category, status and sort=name; incidents support search, status, priority, category; maintenance supports status; users support search and role. Errors have `{success:false,message,errors:[]}`; common statuses 400, 401, 403, 404, 409, 429 and 500.

Incident transitions: Open → In Progress or Closed; In Progress → Resolved or Closed; Resolved → Closed. Resolution notes are required when resolving. Maintenance: Scheduled → In Progress/Cancelled; In Progress → Completed/Cancelled. Only one active maintenance record per asset.

Import the supplied Postman collection and environment, set credentials, log in and supply resource IDs in the environment when necessary.
