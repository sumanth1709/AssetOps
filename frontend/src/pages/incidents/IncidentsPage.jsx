import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Loading,
  ErrorState,
  EmptyState,
  StatusBadge,
} from '../../components/common/UI';

export default function IncidentsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    priority: '',
    status: '',
    category: '',
  });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const navigate = useNavigate();
  const { user } = useAuth();
  useEffect(() => {
    setLoading(true);
    setError('');
    let active = true;
    api
      .get('/incidents', { params: { ...filters, page, limit: 10 } })
      .then(({ data }) => {
        if (active) {
          setItems(data.data);
          setPages(data.pagination.pages || 1);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load incidents');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, page]);
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>Incidents</h1>
          <p>Report and track technical issues</p>
        </div>
        {user?.role !== 'technician' && (
          <Link className="button primary" to="/incidents/new">
            <Plus /> Report incident
          </Link>
        )}
      </div>
      <div className="filters">
        <input
          placeholder="Search incidents"
          value={filters.search}
          onChange={(e) => {
            setPage(1);
            setFilters({ ...filters, search: e.target.value });
          }}
        />
        <select
          value={filters.priority}
          onChange={(e) => {
            setPage(1);
            setFilters({ ...filters, priority: e.target.value });
          }}
        >
          <option value="">All priorities</option>
          {['Low', 'Medium', 'High', 'Critical'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => {
            setPage(1);
            setFilters({ ...filters, status: e.target.value });
          }}
        >
          <option value="">All statuses</option>
          {['Open', 'In Progress', 'Resolved', 'Closed'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          value={filters.category}
          onChange={(e) => {
            setPage(1);
            setFilters({ ...filters, category: e.target.value });
          }}
        >
          <option value="">All categories</option>
          {[
            'Hardware',
            'Software',
            'Network',
            'Security',
            'Performance',
            'Other',
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {error && <ErrorState message={error} />}
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState message="No incidents found." />
      ) : (
        <div className="panel table-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title</th>
                  <th>Asset</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x._id}>
                    <td>{x.referenceNumber}</td>
                    <td>
                      <strong>{x.title}</strong>
                    </td>
                    <td>{x.relatedAsset?.name || '-'}</td>
                    <td>
                      <StatusBadge status={x.priority} />
                    </td>
                    <td>
                      <StatusBadge status={x.status} />
                    </td>
                    <td>
                      <button
                        className="link-button"
                        onClick={() => navigate(`/incidents/${x._id}`)}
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
