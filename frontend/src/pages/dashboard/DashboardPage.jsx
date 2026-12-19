import { useEffect, useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Link } from 'react-router-dom';
import { AlertTriangle, Box, Wrench, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Loading, ErrorState, StatusBadge } from '../../components/common/UI';

const colors = {
  Available: '#16a34a',
  Assigned: '#1d4ed8',
  'Under Maintenance': '#f59e0b',
  Retired: '#64748b',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [charts, setCharts] = useState(null);
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/dashboard/charts'),
      api.get('/dashboard/recent-activity'),
    ])
      .then(([stats, chart, recent]) => {
        setData(stats.data.data);
        setCharts(chart.data.data);
        setActivity(recent.data.data.items);
      })
      .catch(() => setError('Unable to load dashboard data'));
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!data || !charts) return <Loading label="Loading dashboard..." />;
  const cards = [
    ['Total assets', data.totalAssets, Box],
    ['Active assets', data.activeAssets, CheckCircle],
    ['Open incidents', data.openIncidents, AlertTriangle],
    ['Upcoming maintenance', data.upcomingMaintenance, Wrench],
  ];
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>Operations dashboard</h1>
          <p>Live IT asset and incident overview</p>
        </div>
        <div className="quick-actions">
          {user?.role !== 'technician' && (
            <Link className="button" to="/incidents/new">
              Report incident
            </Link>
          )}
          <Link className="button primary" to="/assets">
            View assets
          </Link>
        </div>
      </div>
      <div className="summary-grid">
        {cards.map(([label, value, Icon]) => (
          <article className="summary-card" key={label}>
            <Icon />
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </div>
      <div className="chart-grid">
        <section className="panel">
          <h2>Asset status</h2>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={charts.assetsByStatus}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={85}
                isAnimationActive={false}
              >
                {charts.assetsByStatus.map((item) => (
                  <Cell key={item.name} fill={colors[item.name] || '#64748b'} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </section>
        <section className="panel">
          <h2>Incident priority</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={charts.incidentsByPriority}>
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="value"
                fill="#1d4ed8"
                isAnimationActive={false}
                name="Incidents"
              />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
      <section className="panel">
        <h2>Incident trend — last 7 days</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={charts.incidentTrend}>
            <XAxis dataKey="date" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="count"
              stroke="#1d4ed8"
              strokeWidth={3}
              isAnimationActive={false}
              name="Incidents"
            />
          </LineChart>
        </ResponsiveContainer>
      </section>
      <section className="panel table-panel">
        <h2>Recent incidents</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {charts.recentIncidents.map((item) => (
                <tr key={item._id}>
                  <td>{item.referenceNumber}</td>
                  <td>
                    <Link className="link-button" to={`/incidents/${item._id}`}>
                      {item.title}
                    </Link>
                  </td>
                  <td>
                    <StatusBadge status={item.priority} />
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="two-column">
        <section className="panel">
          <h2>Upcoming maintenance</h2>
          {charts.upcomingMaintenance.length ? (
            charts.upcomingMaintenance.map((item) => (
              <div className="list-row" key={item._id}>
                <strong>{item.title}</strong>
                <span>{item.relatedAsset?.name}</span>
                <StatusBadge status={item.status} />
              </div>
            ))
          ) : (
            <p>No upcoming maintenance.</p>
          )}
        </section>
        <section className="panel">
          <h2>Recent activity</h2>
          {activity.length ? (
            activity.map((item) => (
              <div className="list-row" key={item._id}>
                <strong>{item.action}</strong>
                <span>{item.description}</span>
                <small>{new Date(item.createdAt).toLocaleDateString()}</small>
              </div>
            ))
          ) : (
            <p>No recent activity.</p>
          )}
        </section>
      </div>
    </div>
  );
}
