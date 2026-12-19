# Known limitations

- Development assumes a real MongoDB connection. No in-memory or mock fallback is used by the running application.
- Maintenance and audit writes span multiple documents and are not fully transactional, so rare concurrent operations or a database failure can require manual reconciliation. A partial unique index blocks two simultaneous in-progress maintenance jobs for one asset.
- JWTs expire, and logout clears the browser cookie; previously issued tokens are not centrally revoked. Password reset/email verification and MFA are outside the assessment scope.
- The admin account is seeded; admins manage employee/technician roles only. Public registration cannot create an admin.
- Assignment forms load up to 100 matching records; large deployments would need searchable, paginated pickers.
- The dashboard trend uses UTC dates. Notifications, attachment upload, and private messaging are not implemented.
- Production deployment and GitHub publication are not performed here. Use a same-origin HTTPS deployment for cookie authentication; independent cross-site hosting is not configured.
- Code0 activities must be genuinely completed by the student. No usage history is invented.
- Existing demo data from an older two-role build may need to be reassigned manually to technicians. A new disposable demo database is recommended.
