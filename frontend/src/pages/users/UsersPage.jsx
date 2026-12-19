import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import {
  Loading,
  ErrorState,
  EmptyState,
  StatusBadge,
} from '../../components/common/UI';

export default function UsersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [details, setDetails] = useState(null);
  useEffect(() => {
    setLoading(true);
    api
      .get('/users', { params: { search, limit: 100 } })
      .then(({ data }) => setItems(data.data))
      .catch(() => setError('Unable to load employees'))
      .finally(() => setLoading(false));
  }, [search]);
  const toggle = async (employee) => {
    try {
      await api.patch(`/users/${employee._id}/status`, {
        isActive: !employee.isActive,
      });
      setItems((all) =>
        all.map((x) =>
          x._id === employee._id ? { ...x, isActive: !x.isActive } : x,
        ),
      );
      toast.success('Employee status updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update employee');
    }
  };
  const changeRole = async (employee, role) => {
    try {
      await api.patch(`/users/${employee._id}/role`, { role });
      setItems((all) =>
        all.map((x) => (x._id === employee._id ? { ...x, role } : x)),
      );
      toast.success('User role updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to change role');
    }
  };
  const viewDetails = async (employee) => {
    try {
      const { data } = await api.get(`/users/${employee._id}`);
      setDetails(data.data);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to load employee details',
      );
    }
  };
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>User management</h1>
          <p>Manage employee and technician accounts</p>
        </div>
      </div>
      <div className="filters">
        <input
          placeholder="Search employees"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <ErrorState message={error} />}
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState message="No employees found." />
      ) : (
        <div className="panel table-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x._id}>
                    <td>
                      <strong>{x.name}</strong>
                    </td>
                    <td>{x.email}</td>
                    <td>{x.department || '-'}</td>
                    <td>
                      <select
                        aria-label={`Role for ${x.name}`}
                        value={x.role}
                        onChange={(e) => changeRole(x, e.target.value)}
                      >
                        <option value="employee">Employee</option>
                        <option value="technician">Technician</option>
                      </select>
                    </td>
                    <td>
                      <StatusBadge
                        status={x.isActive ? 'Active' : 'Inactive'}
                      />
                    </td>
                    <td>
                      <button
                        className="link-button"
                        onClick={() => viewDetails(x)}
                      >
                        View
                      </button>
                      <button
                        className="button small"
                        onClick={() => toggle(x)}
                      >
                        {x.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {details && (
        <section className="panel">
          <h2>{details.employee.name}</h2>
          <p>
            {details.employee.email} ·{' '}
            {details.employee.department || 'No department'}
          </p>
          <div className="two-column">
            <div>
              <h3>Assigned assets</h3>
              {details.assets.map((x) => (
                <p key={x._id}>
                  {x.name} ({x.assetTag})
                </p>
              ))}
            </div>
            <div>
              <h3>Related incidents</h3>
              {details.incidents.map((x) => (
                <p key={x._id}>
                  {x.referenceNumber}: {x.title}
                </p>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
