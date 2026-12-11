import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorBox, Loading } from '../components/Common.jsx';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const load = () => { setError(''); api.get('/dashboard/summary').then(setS).catch((e) => setError(e.message)); };
  useEffect(load, []);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!s) return <Loading />;
  const max = Math.max(1, ...s.appointments_by_department.map((d) => d.appointments));
  const cards = [
    ['Total patients', s.total_patients, '/patients'],
    ['Active doctors', s.total_doctors, '/doctors'],
    ["Today's appointments", s.today_appointments, '/appointments'],
  ];
  return (
    <>
      <div className="page-head"><h1>Dashboard</h1><span className="muted">{s.date}</span></div>
      <div className="stats">
        {cards.map(([label, value, to]) => (
          <Link key={label} to={to} className="card stat"><span className="muted">{label}</span><strong>{value}</strong></Link>
        ))}
      </div>
      <div className="card">
        <h3>Appointments per department</h3>
        <p className="muted small">Scheduled and completed (cancelled excluded)</p>
        {s.appointments_by_department.map((d) => (
          <div className="bar-row" key={d.id}>
            <span className="bar-label">{d.department}</span>
            <div className="bar"><div style={{ width: `${(d.appointments / max) * 100}%` }} /></div>
            <b>{d.appointments}</b>
          </div>
        ))}
      </div>
    </>
  );
}
