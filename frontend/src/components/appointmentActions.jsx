import { useState } from 'react';
import { api } from '../api.js';
import { printSlip } from '../slip.js';
import AppointmentForm from './AppointmentForm.jsx';
import { Badge, ConfirmDelete, toast } from './Common.jsx';

export const appointmentColumns = [
  { key: 'appointment_date', label: 'Date', sortKey: 'date' },
  { key: 'time_slot', label: 'Time' },
  { key: 'patient_name', label: 'Patient', sortKey: 'patient', render: (a) => `${a.patient_name} (${a.patient_code})` },
  { key: 'doctor_name', label: 'Doctor', sortKey: 'doctor', render: (a) => `${a.doctor_name} · ${a.department_name}` },
  { key: 'reason', label: 'Reason' },
  { key: 'status', label: 'Status', sortKey: 'status', render: (a) => <Badge value={a.status} /> },
];

// Shared row actions + dialogs for the Appointments page and the Patient details page
export function useAppointmentActions(reload) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const setStatus = async (a, status) => {
    if (!window.confirm(`Mark this appointment as ${status}?`)) return;
    try { await api.patch(`/appointments/${a.id}/status`, { status }); toast(`Appointment ${status}`); reload(); }
    catch (e) { toast(e.message, 'error'); }
  };

  const actions = (a) => (
    <div className="row-actions">
      {a.status === 'scheduled' && <>
        <button className="btn sm" onClick={() => setStatus(a, 'completed')}>Complete</button>
        <button className="btn sm" onClick={() => setStatus(a, 'cancelled')}>Cancel</button>
      </>}
      <button className="btn sm" onClick={() => printSlip(a)}>Slip</button>
      <button className="btn sm" onClick={() => setEditing(a)}>Edit</button>
      <button className="btn sm danger" onClick={() => setDeleting(a)}>Delete</button>
    </div>
  );

  const dialogs = (
    <>
      {editing && (
        <AppointmentForm initial={editing} onClose={() => setEditing(null)}
          onSubmit={async (v) => { await api.put(`/appointments/${editing.id}`, v); setEditing(null); toast('Appointment updated'); reload(); }} />
      )}
      {deleting && (
        <ConfirmDelete title="Delete appointment" onClose={() => setDeleting(null)}
          message={`Delete the appointment of ${deleting.patient_name} on ${deleting.appointment_date} at ${deleting.time_slot}? This cannot be undone.`}
          onConfirm={async () => { await api.del(`/appointments/${deleting.id}`); setDeleting(null); toast('Appointment deleted'); reload(); }} />
      )}
    </>
  );
  return { actions, dialogs };
}
