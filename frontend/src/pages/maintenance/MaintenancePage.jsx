import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import {
  Loading,
  ErrorState,
  EmptyState,
  StatusBadge,
} from '../../components/common/UI';
import { useAuth } from '../../context/AuthContext';

export default function MaintenancePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    setLoading(true);
    setError('');
    let active = true;
    api
      .get('/maintenance', { params: { status, page, limit: 10 } })
      .then(({ data }) => {
        if (active) {
          setItems(data.data);
          setPages(data.pagination.pages || 1);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load maintenance');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, page]);
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>Maintenance</h1>
          <p>Schedule and complete preventive or corrective work</p>
        </div>
        {user?.role === 'administrator' && (
          <Link className="button primary" to="/maintenance/new">
            <Plus /> Schedule maintenance
          </Link>
        )}
      </div>
      <div className="filters">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {error && <ErrorState message={error} />}
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState message="No maintenance records found." />
      ) : (
        <div className="panel table-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Asset</th>
                  <th>Type</th>
                  <th>Scheduled</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x._id}>
                    <td>
                      <strong>{x.title}</strong>
                    </td>
                    <td>{x.relatedAsset?.name}</td>
                    <td>{x.maintenanceType}</td>
                    <td>{new Date(x.scheduledDate).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={x.status} />
                    </td>
                    <td>
                      <button
                        className="link-button"
                        onClick={() => navigate(`/maintenance/${x._id}`)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <div className="pagination">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
