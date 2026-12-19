import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import {
  Loading,
  ErrorState,
  StatusBadge,
  Field,
} from '../../components/common/UI';
import { useAuth } from '../../context/AuthContext';

export default function MaintenanceDetailsPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const { user } = useAuth();
  const load = () =>
    api
      .get(`/maintenance/${id}`)
      .then(({ data }) => {
        setItem(data.data.maintenance);
        setStatus(data.data.maintenance.status);
        setNotes(data.data.maintenance.completionNotes || '');
      })
      .catch(() => setError('Unable to load maintenance'));
  useEffect(() => {
    load();
  }, [id]);
  const update = async () => {
    try {
      await api.patch(`/maintenance/${id}/status`, {
        status,
        completionNotes: notes,
      });
      toast.success('Maintenance status updated');
      load();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to update maintenance',
      );
    }
  };
  if (error) return <ErrorState message={error} />;
  if (!item) return <Loading />;
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>{item.title}</h1>
          <p>
            {item.maintenanceType} · {item.relatedAsset?.name}
          </p>
        </div>
        <div className="quick-actions">
          {user?.role === 'administrator' && item.status === 'Scheduled' && (
            <Link className="button" to={`/maintenance/${id}/edit`}>
              Edit
            </Link>
          )}
          <Link className="button" to="/maintenance">
            Back
          </Link>
        </div>
      </div>
      <section className="panel detail-grid">
        <div>
          <span>Status</span>
          <StatusBadge status={item.status} />
        </div>
        <div>
          <span>Scheduled</span>
          <strong>{new Date(item.scheduledDate).toLocaleString()}</strong>
        </div>
        <div>
          <span>Assigned to</span>
          <strong>{item.assignedEmployee?.name || 'Unassigned'}</strong>
        </div>
        <div>
          <span>Estimated cost</span>
          <strong>${item.estimatedCost || 0}</strong>
        </div>
      </section>
      <section className="panel">
        <h2>Description</h2>
        <p>{item.description || 'No description.'}</p>
      </section>
      <section className="panel form-grid">
        <h2>Update status</h2>
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {[
              item.status,
              ...({
                Scheduled: ['In Progress', 'Cancelled'],
                'In Progress': ['Completed', 'Cancelled'],
                Completed: [],
                Cancelled: [],
              }[item.status] || []),
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Completion notes">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <button
          disabled={status === item.status}
          className="button primary"
          onClick={update}
        >
          Save status
        </button>
      </section>
    </div>
  );
}
