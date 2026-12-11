import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { ConfirmDelete, DataTable, ErrorBox, Loading, toast } from '../components/Common.jsx';
import EntityForm from '../components/EntityForm.jsx';
import AppointmentForm from '../components/AppointmentForm.jsx';
import { appointmentColumns, useAppointmentActions } from '../components/appointmentActions.jsx';
import { patientFields } from './patientFields.js';

const age = (dob) => Math.floor((Date.now() - new Date(dob)) / 3.15576e10);

export default function PatientDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [appts, setAppts] = useState([]);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // 'edit' | 'book' | 'delete'

  const load = useCallback(async () => {
    setError('');
    try {
      const [pat, ap] = await Promise.all([api.get(`/patients/${id}`), api.get(`/patients/${id}/appointments`)]);
      setP(pat); setAppts(ap.data);
    } catch (e) { setError(e.message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const { actions, dialogs } = useAppointmentActions(load);

  if (error) return <><Link to="/patients">← Patients</Link><ErrorBox message={error} onRetry={load} /></>;
  if (!p) return <Loading />;

  const info = [['Patient code', p.patient_code], ['Gender', p.gender], ['Date of birth', `${p.date_of_birth} (${age(p.date_of_birth)} yrs)`],
    ['Blood group', p.blood_group], ['Phone', p.phone], ['Email', p.email || '—'], ['Emergency contact', p.emergency_contact], ['Address', p.address]];

  return (
    <>
      <Link to="/patients">← Patients</Link>
      <div className="page-head">
        <h1>{p.name}</h1>
        <div className="row-actions">
          <button className="btn primary" onClick={() => setDialog('book')}>+ Book appointment</button>
          <button className="btn" onClick={() => setDialog('edit')}>Edit</button>
          <button className="btn danger" onClick={() => setDialog('delete')}>Delete</button>
        </div>
      </div>
      <div className="card info-grid">
        {info.map(([k, v]) => <div key={k}><span className="muted small">{k}</span><div>{v}</div></div>)}
      </div>
      <h3>Appointments ({appts.length})</h3>
      <div className="card">
        <DataTable rows={appts} columns={appointmentColumns} actions={actions} emptyText="No appointments yet" />
      </div>
      {dialogs}
      {dialog === 'edit' && <EntityForm title="Edit patient" fields={patientFields} initial={p} onClose={() => setDialog(null)}
        onSubmit={async (v) => { await api.put(`/patients/${id}`, v); setDialog(null); toast('Patient updated'); load(); }} />}
      {dialog === 'book' && <AppointmentForm initial={{ patient_id: p.id }} onClose={() => setDialog(null)}
        onSubmit={async (v) => { await api.post('/appointments', v); setDialog(null); toast('Appointment booked'); load(); }} />}
      {dialog === 'delete' && <ConfirmDelete title="Delete patient" message={`Delete ${p.name}? The record is marked inactive, not erased.`} onClose={() => setDialog(null)}
        onConfirm={async () => { await api.del(`/patients/${id}`); toast('Patient deleted'); nav('/patients'); }} />}
    </>
  );
}
