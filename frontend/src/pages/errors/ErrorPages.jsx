import { Link } from 'react-router-dom';

export function UnauthorizedPage() {
  return (
    <div className="error-page">
      <h1>Unauthorized</h1>
      <p>You do not have permission to view this page.</p>
      <Link className="button primary" to="/dashboard">
        Return to dashboard
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="error-page">
      <h1>404</h1>
      <p>The requested page could not be found.</p>
      <Link className="button primary" to="/dashboard">
        Return to dashboard
      </Link>
    </div>
  );
}
