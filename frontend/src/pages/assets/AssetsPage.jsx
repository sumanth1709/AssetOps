import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Loading,
  ErrorState,
  EmptyState,
  StatusBadge,
} from '../../components/common/UI';

export default function AssetsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1 });
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setError('');
    let active = true;
    api
      .get('/assets', { params: { search, category, status, page, limit: 10 } })
      .then(({ data }) => {
        if (active) {
          setItems(data.data);
          setPagination(data.pagination);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load assets');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, status, page]);

  const remove = async (id) => {
    if (!window.confirm('Delete or retire this asset?')) return;
    try {
      const { data } = await api.delete(`/assets/${id}`);
      const response = await api.get('/assets', {
        params: { search, category, status, page, limit: 10 },
      });
      setItems(response.data.data);
      setPagination(response.data.pagination);
      if (!response.data.data.length && page > 1) setPage(page - 1);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete asset');
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>IT assets</h1>
          <p>Manage equipment, assignments and lifecycle status</p>
        </div>
        {user?.role === 'administrator' && (
          <Link className="button primary" to="/assets/new">
            <Plus /> Add asset
          </Link>
        )}
      </div>
      <div className="filters">
        <label>
          <Search />
          <input
            aria-label="Search assets"
            placeholder="Search name, tag or serial"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {[
            'Laptop',
            'Desktop',
            'Server',
            'Network Equipment',
            'Printer',
            'Monitor',
            'Storage Device',
            'Other',
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {['Available', 'Assigned', 'Under Maintenance', 'Retired'].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
      </div>
      {error && <ErrorState message={error} />}
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState message="No assets match your filters." />
      ) : (
        <div className="panel table-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Tag</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>
                        {item.manufacturer} {item.model}
                      </small>
                    </td>
                    <td>{item.assetTag}</td>
                    <td>{item.category}</td>
                    <td>{item.location || '-'}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <button
                        className="link-button"
                        onClick={() => navigate(`/assets/${item._id}`)}
                      >
                        View
                      </button>
                      {user?.role === 'administrator' && (
                        <>
                          <button
                            className="link-button"
                            onClick={() => navigate(`/assets/${item._id}/edit`)}
                          >
                            Edit
                          </button>
                          <button
                            className="link-button danger"
                            onClick={() => remove(item._id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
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
          Page {page} of {pagination.pages || 1}
        </span>
        <button
          disabled={page >= (pagination.pages || 1)}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
