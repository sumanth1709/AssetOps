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

export default function IncidentDetailsPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [employees, setEmployees] = useState([]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const load = () =>
    api
      .get(`/incidents/${id}`)
      .then(({ data }) => {
        setIncident(data.data.incident);
        setStatus(data.data.incident.status);
        setNotes(data.data.incident.resolutionNotes || '');
        setPriority(data.data.incident.priority);
        setAssignedTo(data.data.incident.assignedTo?._id || '');
      })
      .catch(() => setError('Unable to load incident'));
  useEffect(() => {
    load();
  }, [id]);
  useEffect(() => {
    if (user?.role === 'administrator')
      api
        .get('/users', { params: { limit: 100, role: 'technician' } })
        .then(({ data }) => setEmployees(data.data.filter((x) => x.isActive)))
        .catch(() => toast.error('Unable to load technicians'));
  }, [user]);
  const update = async () => {
    try {
      await api.patch(`/incidents/${id}/status`, {
        status,
        resolutionNotes: notes,
      });
      toast.success('Incident status updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update incident');
    }
  };
  const updateAdminDetails = async () => {
    try {
      await api.patch(`/incidents/${id}`, { priority });
      await api.patch(`/incidents/${id}/assign`, {
        assignedTo: assignedTo || null,
      });
      toast.success('Incident details updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update incident');
    }
  };
  const addComment = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post(`/incidents/${id}/comments`, { message: comment });
      setComment('');
      await load();
      toast.success('Comment added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add comment');
    } finally {
      setBusy(false);
    }
  };
  if (error) return <ErrorState message={error} />;
  if (!incident) return <Loading />;
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>{incident.title}</h1>
          <p>
            {incident.referenceNumber} · {incident.category}
          </p>
        </div>
        <Link className="button" to="/incidents">
          Back
        </Link>
      </div>
      <section className="panel detail-grid">
        <div>
          <span>Priority</span>
          <StatusBadge status={incident.priority} />
        </div>
        <div>
          <span>Status</span>
          <StatusBadge status={incident.status} />
        </div>
        <div>
          <span>Asset</span>
          <strong>{incident.relatedAsset?.name}</strong>
        </div>
        <div>
          <span>Reported by</span>
          <strong>{incident.reportedBy?.name}</strong>
        </div>
        <div>
          <span>Assigned to</span>
          <strong>{incident.assignedTo?.name || 'Unassigned'}</strong>
        </div>
        <div>
          <span>Created</span>
          <strong>{new Date(incident.createdAt).toLocaleString()}</strong>
        </div>
      </section>
      <section className="panel">
        <h2>Description</h2>
        <p>{incident.description}</p>
        <h2>Resolution notes</h2>
        <p>{incident.resolutionNotes || 'No resolution notes yet.'}</p>
      </section>
      {user?.role === 'administrator' && (
        <section className="panel form-grid">
          <h2>Assign and prioritize</h2>
          <Field label="Priority">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {['Low', 'Medium', 'High', 'Critical'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Assigned technician">
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              <option value="">Unassigned</option>
              {employees.map((x) => (
                <option value={x._id} key={x._id}>
                  {x.name}
                </option>
              ))}
            </select>
          </Field>
          <button className="button primary" onClick={updateAdminDetails}>
            Save assignment
          </button>
        </section>
      )}
      {(user?.role === 'administrator' ||
        incident.assignedTo?._id === user?.id) && (
        <section className="panel form-grid">
          <h2>Update incident</h2>
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {[
                incident.status,
                ...({
                  Open: ['In Progress', 'Closed'],
                  'In Progress': ['Resolved', 'Closed'],
                  Resolved: ['Closed'],
                  Closed: [],
                }[incident.status] || []),
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Resolution notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          <button
            disabled={
              status === incident.status ||
              (status === 'Resolved' && !notes.trim())
            }
            className="button primary"
            onClick={update}
          >
            Save status
          </button>
        </section>
      )}
      <section className="panel">
        <h2>Comments</h2>
        {(incident.comments || []).map((c) => (
          <div className="list-row" key={c._id}>
            <strong>{c.user?.name || 'User'}</strong>
            <span>{c.message}</span>
            <small>{new Date(c.createdAt).toLocaleString()}</small>
          </div>
        ))}
        <form onSubmit={addComment} className="form-grid">
          <Field label="Add comment">
            <textarea
              required
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </Field>
          <button disabled={busy || !comment.trim()} className="button primary">
            Post comment
          </button>
        </form>
      </section>
    </div>
  );
}
