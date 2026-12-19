import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Loading, ErrorState, EmptyState } from '../../components/common/UI';

export default function ActivityPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api
      .get('/activity-logs', { params: { limit: 100 } })
      .then(({ data }) => setItems(data.data))
      .catch(() => setError('Unable to load activity logs'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>Activity logs</h1>
          <p>Backend-generated operational audit trail</p>
        </div>
      </div>
      {error && <ErrorState message={error} />}
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState message="No activity recorded." />
      ) : (
        <div className="panel table-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x._id}>
                    <td>{new Date(x.createdAt).toLocaleString()}</td>
                    <td>{x.user?.name || '-'}</td>
                    <td>{x.action}</td>
                    <td>{x.entityType}</td>
                    <td>{x.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
