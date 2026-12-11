import { useState } from 'react';
import { api } from '../api.js';
import { useList, useOptions } from '../hooks.js';
import { DataTable, SearchInput, toast } from '../components/Common.jsx';
import AppointmentForm from '../components/AppointmentForm.jsx';
import { appointmentColumns, useAppointmentActions } from '../components/appointmentActions.jsx';

export default function Appointments() {
  const list = useList('/appointments', { sort: 'date', order: 'desc' });
  const doctors = useOptions('/doctors', {}, (d) => ({ value: d.id, label: d.name }));
  const [booking, setBooking] = useState(false);
  const { actions, dialogs } = useAppointmentActions(list.reload);

  return (
    <>
      <div className="page-head"><h1>Appointments</h1><button className="btn primary" onClick={() => setBooking(true)}>+ Book appointment</button></div>
      <div className="toolbar">
        <SearchInput placeholder="Search patient or doctor…" onChange={(search) => list.update({ search })} />
        <input className="input" type="date" value={list.params.date || ''} onChange={(e) => list.update({ date: e.target.value })} title="Filter by date" />
        <select className="input" value={list.params.doctorId || ''} onChange={(e) => list.update({ doctorId: e.target.value })}>
          <option value="">All doctors</option>
          {doctors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select className="input" value={list.params.status || ''} onChange={(e) => list.update({ status: e.target.value })}>
          <option value="">All statuses</option><option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option><option value="cancelled">Cancelled</option>
        </select>
        {list.params.date && <button className="btn" onClick={() => list.update({ date: '' })}>Clear date</button>}
      </div>
      <div className="card">
        <DataTable {...list} columns={appointmentColumns} onPage={list.setPage} onRetry={list.reload} actions={actions} />
      </div>
      {dialogs}
      {booking && <AppointmentForm onClose={() => setBooking(false)}
        onSubmit={async (v) => { await api.post('/appointments', v); setBooking(false); toast('Appointment booked'); list.reload(); }} />}
    </>
  );
}
