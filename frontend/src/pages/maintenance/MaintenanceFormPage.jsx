import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Field, Loading } from '../../components/common/UI';

export default function MaintenanceFormPage() {
  const { id } = useParams();
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    relatedAsset: '',
    maintenanceType: 'Preventive',
    scheduledDate: '',
    assignedEmployee: '',
    estimatedCost: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  useEffect(() => {
    const requests = [
      api.get('/assets', { params: { limit: 100 } }),
      api.get('/users', { params: { limit: 100, role: 'technician' } }),
    ];
    if (id) requests.push(api.get(`/maintenance/${id}`));
    Promise.all(requests)
      .then(([assetsRes, usersRes, maintenanceRes]) => {
        setAssets(assetsRes.data.data.filter((x) => x.status !== 'Retired'));
        setEmployees(usersRes.data.data.filter((x) => x.isActive));
        if (maintenanceRes) {
          const item = maintenanceRes.data.data.maintenance;
          setForm({
            title: item.title,
            description: item.description || '',
            relatedAsset: item.relatedAsset?._id || '',
            maintenanceType: item.maintenanceType,
            scheduledDate: item.scheduledDate
              ? new Date(
                  new Date(item.scheduledDate).getTime() -
                    new Date(item.scheduledDate).getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 16)
              : '',
            assignedEmployee: item.assignedEmployee?._id || '',
            estimatedCost: item.estimatedCost || '',
          });
        }
      })
      .catch(() => setError('Unable to load form data'))
      .finally(() => setLoading(false));
  }, [id]);
  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        scheduledDate: new Date(form.scheduledDate).toISOString(),
        assignedEmployee: form.assignedEmployee || null,
      };
      if (id) await api.patch(`/maintenance/${id}`, payload);
      else await api.post('/maintenance', payload);
      toast.success(id ? 'Maintenance updated' : 'Maintenance scheduled');
      navigate('/maintenance');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to schedule maintenance');
    }
  };
  if (loading) return <Loading />;
  return (
    <div className="page narrow">
      <div className="page-heading">
        <div>
          <h1>{id ? 'Edit maintenance' : 'Schedule maintenance'}</h1>
          <p>
            {id
              ? 'Update the maintenance activity'
              : 'Create a maintenance activity for an asset'}
          </p>
        </div>
      </div>
      <form className="panel form-grid" onSubmit={submit}>
        {error && <div className="error-state">{error}</div>}
        <Field label="Maintenance title">
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <Field label="Related asset">
          <select
            required
            value={form.relatedAsset}
            onChange={(e) => setForm({ ...form, relatedAsset: e.target.value })}
          >
            <option value="">Select asset</option>
            {assets.map((x) => (
              <option value={x._id} key={x._id}>
                {x.name} ({x.assetTag})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Maintenance type">
          <select
            value={form.maintenanceType}
            onChange={(e) =>
              setForm({ ...form, maintenanceType: e.target.value })
            }
          >
            {['Preventive', 'Corrective', 'Routine', 'Emergency'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Scheduled date">
          <input
            required
            type="datetime-local"
            value={form.scheduledDate}
            onChange={(e) =>
              setForm({ ...form, scheduledDate: e.target.value })
            }
          />
        </Field>
        <Field label="Assigned technician">
          <select
            value={form.assignedEmployee}
            onChange={(e) =>
              setForm({ ...form, assignedEmployee: e.target.value })
            }
          >
            <option value="">Unassigned</option>
            {employees.map((x) => (
              <option value={x._id} key={x._id}>
                {x.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Estimated cost">
          <input
            type="number"
            min="0"
            value={form.estimatedCost}
            onChange={(e) =>
              setForm({ ...form, estimatedCost: e.target.value })
            }
          />
        </Field>
        <Field label="Description">
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <div className="form-actions">
          <button
            type="button"
            className="button"
            onClick={() => navigate('/maintenance')}
          >
            Cancel
          </button>
          <button className="button primary">
            {id ? 'Save changes' : 'Schedule'}
          </button>
        </div>
      </form>
    </div>
  );
}
