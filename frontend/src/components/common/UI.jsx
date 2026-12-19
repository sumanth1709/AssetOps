import { LoaderCircle } from 'lucide-react';

export function Loading({ label = 'Loading...' }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" /> {label}
    </div>
  );
}

export function ErrorState({ message }) {
  return (
    <div className="error-state" role="alert">
      {message}
    </div>
  );
}

export function EmptyState({ message }) {
  return <div className="empty-state">{message}</div>;
}

export function StatusBadge({ status }) {
  const key = status?.toLowerCase().replace(/\s+/g, '-');
  return <span className={`badge badge-${key}`}>{status}</span>;
}

export function Field({ label, children, error }) {
  return (
    <label className="field">
      {label}
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
