import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Field, Loading } from '../../components/common/UI';

const initial = {
  name: '',
  assetTag: '',
  category: 'Laptop',
  manufacturer: '',
  model: '',
  serialNumber: '',
  purchaseDate: '',
  purchaseCost: '',
  location: '',
  assignedEmployee: '',
  status: 'Available',
  description: '',
};

export default function AssetFormPage() {
  const { id } = useParams();
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(Boolean(id));
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    api
      .get(`/assets/${id}`)
      .then(({ data }) =>
        setForm({
          ...data.data.asset,
          assignedEmployee: data.data.asset.assignedEmployee?._id || '',
          purchaseDate: data.data.asset.purchaseDate?.slice(0, 10) || '',
        }),
      )
      .catch(() => setError('Unable to load asset'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    api
      .get('/users', { params: { limit: 100, role: 'employee' } })
      .then(({ data }) => setEmployees(data.data.filter((x) => x.isActive)))
      .catch(() => setError('Unable to load employees'));
  }, []);

  const [saving, setSaving] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (id) await api.patch(`/assets/${id}`, form);
      else await api.post('/assets', form);
      toast.success(id ? 'Asset updated' : 'Asset created');
      navigate('/assets');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save asset');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  return (
    <div className="page narrow">
      <div className="page-heading">
        <div>
          <h1>{id ? 'Edit asset' : 'Add asset'}</h1>
          <p>Provide accurate equipment information</p>
        </div>
      </div>
      <form className="panel form-grid" onSubmit={submit}>
        {error && <div className="error-state">{error}</div>}
        <Field label="Asset name">
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="Asset tag">
          <input
            required
            value={form.assetTag}
            onChange={(e) => setForm({ ...form, assetTag: e.target.value })}
          />
        </Field>
        <Field label="Category">
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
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
        </Field>
        <Field label="Status">
          <select
            value={form.status}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value,
                assignedEmployee:
                  e.target.value === 'Retired' ? '' : form.assignedEmployee,
              })
            }
          >
            {(form.status === 'Under Maintenance'
              ? ['Under Maintenance']
              : form.status === 'Retired' && id
                ? ['Retired']
                : ['Available', 'Assigned', 'Retired']
            ).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Assigned employee">
          <select
            disabled={
              form.status === 'Retired' || form.status === 'Under Maintenance'
            }
            value={form.assignedEmployee}
            onChange={(e) =>
              setForm({
                ...form,
                assignedEmployee: e.target.value,
                status: e.target.value ? 'Assigned' : 'Available',
              })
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
        <Field label="Manufacturer">
          <input
            value={form.manufacturer}
            onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
          />
        </Field>
        <Field label="Model">
          <input
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
          />
        </Field>
        <Field label="Serial number">
          <input
            value={form.serialNumber}
            onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
          />
        </Field>
        <Field label="Purchase date">
          <input
            type="date"
            value={form.purchaseDate}
            onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
          />
        </Field>
        <Field label="Purchase cost">
          <input
            type="number"
            min="0"
            value={form.purchaseCost}
            onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })}
          />
        </Field>
        <Field label="Location">
          <input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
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
            onClick={() => navigate('/assets')}
          >
            Cancel
          </button>
          <button disabled={saving} className="button primary">
            {id ? 'Save changes' : 'Create asset'}
          </button>
        </div>
      </form>
    </div>
  );
}
