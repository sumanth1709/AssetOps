import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { Loading, ErrorState, StatusBadge } from '../../components/common/UI';

export default function AssetDetailsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api
      .get(`/assets/${id}`)
      .then(({ data }) => setData(data.data))
      .catch(() => setError('Unable to load asset'));
  }, [id]);
  if (error) return <ErrorState message={error} />;
  if (!data) return <Loading />;
  const { asset, incidents, maintenance } = data;
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>{asset.name}</h1>
          <p>
            {asset.assetTag} · {asset.category}
          </p>
        </div>
        <Link className="button" to="/assets">
          Back to assets
        </Link>
      </div>
      <section className="panel detail-grid">
        <div>
          <span>Status</span>
          <StatusBadge status={asset.status} />
        </div>
        <div>
          <span>Location</span>
          <strong>{asset.location || '-'}</strong>
        </div>
        <div>
          <span>Assigned to</span>
          <strong>{asset.assignedEmployee?.name || 'Unassigned'}</strong>
        </div>
        <div>
          <span>Serial number</span>
          <strong>{asset.serialNumber || '-'}</strong>
        </div>
        <div>
          <span>Manufacturer / model</span>
          <strong>
            {asset.manufacturer || '-'} / {asset.model || '-'}
          </strong>
        </div>
        <div>
          <span>Purchase cost</span>
          <strong>${Number(asset.purchaseCost || 0).toLocaleString()}</strong>
        </div>
      </section>
      <div className="two-column">
        <section className="panel">
          <h2>Related incidents</h2>
          {incidents.length ? (
            incidents.map((x) => (
              <div className="list-row" key={x._id}>
                <strong>{x.referenceNumber}</strong>
                <span>{x.title}</span>
                <StatusBadge status={x.status} />
              </div>
            ))
          ) : (
            <p>No incidents recorded.</p>
          )}
        </section>
        <section className="panel">
          <h2>Maintenance history</h2>
          {maintenance.length ? (
            maintenance.map((x) => (
              <div className="list-row" key={x._id}>
                <strong>{x.title}</strong>
                <span>{new Date(x.scheduledDate).toLocaleDateString()}</span>
                <StatusBadge status={x.status} />
              </div>
            ))
          ) : (
            <p>No maintenance recorded.</p>
          )}
        </section>
      </div>
    </div>
  );
}
