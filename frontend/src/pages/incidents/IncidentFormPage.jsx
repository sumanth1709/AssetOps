import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Field, Loading } from '../../components/common/UI';

export default function IncidentFormPage() {
  const [assets, setAssets] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    relatedAsset: '',
    category: 'Hardware',
    priority: 'Medium',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  useEffect(() => {
    api
      .get('/assets', { params: { limit: 100 } })
      .then(({ data }) =>
        setAssets(data.data.filter((x) => x.status !== 'Retired')),
      )
      .catch(() => setError('Unable to load assets'))
      .finally(() => setLoading(false));
  }, []);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await api.post('/incidents', form);
      toast.success('Incident reported');
      navigate('/incidents');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to report incident');
    }
  };
  if (loading) return <Loading />;
  return (
    <div className="page narrow">
      <div className="page-heading">
        <div>
          <h1>Report incident</h1>
          <p>Describe the issue and related asset</p>
        </div>
      </div>
      <form className="panel form-grid" onSubmit={submit}>
        {error && <div className="error-state">{error}</div>}
        <Field label="Incident title">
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
        <Field label="Category">
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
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
        </Field>
        <Field label="Priority">
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
          >
            {['Low', 'Medium', 'High', 'Critical'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Description">
          <textarea
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <div className="form-actions">
          <button
            type="button"
            className="button"
            onClick={() => navigate('/incidents')}
          >
            Cancel
          </button>
          <button className="button primary">Submit incident</button>
        </div>
      </form>
    </div>
  );
}
