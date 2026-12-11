import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useOptions, today } from '../hooks.js';
import { Field, Modal } from './Common.jsx';

// Booking form with a live time-slot grid (booked / past slots are disabled)
export default function AppointmentForm({ initial, onSubmit, onClose }) {
  const patients = useOptions('/patients', {}, (p) => ({ value: p.id, label: `${p.patient_code} — ${p.name}` }));
  const doctors = useOptions('/doctors', { status: 'active' }, (d) => ({ value: d.id, label: `${d.name} (${d.department_name})` }));
  const [v, setV] = useState({
    patient_id: initial?.patient_id ?? '', doctor_id: initial?.doctor_id ?? '', appointment_date: initial?.appointment_date ?? '',
    time_slot: initial?.time_slot ?? '', reason: initial?.reason ?? '', notes: initial?.notes ?? '',
  });
  const [slots, setSlots] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (n, val) => setV((p) => ({ ...p, [n]: val }));

  useEffect(() => {
    if (!v.doctor_id || !v.appointment_date) { setSlots(null); return; }
    let live = true;
    api.get(`/doctors/${v.doctor_id}/slots`, { date: v.appointment_date, excludeId: initial?.id })
      .then((r) => live && setSlots(r)).catch((e) => live && setSlots({ error: e.message }));
    return () => { live = false; };
  }, [v.doctor_id, v.appointment_date, initial?.id]);

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!v.patient_id) errs.patient_id = 'Select a patient';
    if (!v.doctor_id) errs.doctor_id = 'Select a doctor';
    if (!v.appointment_date) errs.appointment_date = 'Date is required';
    else if (v.appointment_date < today()) errs.appointment_date = 'Appointments cannot be booked in the past';
    if (!v.time_slot) errs.time_slot = 'Choose a time slot';
    if (!v.reason.trim()) errs.reason = 'Reason is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setFormError('');
    try { await onSubmit(v); }
    catch (err) { setErrors(err.details || {}); setFormError(err.message); setBusy(false); }
  }

  return (
    <Modal title={initial?.id ? 'Edit appointment' : 'Book appointment'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Patient" required error={errors.patient_id}>
            <select className="input" value={v.patient_id} onChange={(e) => set('patient_id', e.target.value)}>
              <option value="">Select…</option>
              {patients.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Doctor" required error={errors.doctor_id}>
            <select className="input" value={v.doctor_id} onChange={(e) => { set('doctor_id', e.target.value); set('time_slot', ''); }}>
              <option value="">Select…</option>
              {doctors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Date" required error={errors.appointment_date}>
            <input className="input" type="date" min={today()} value={v.appointment_date}
              onChange={(e) => { set('appointment_date', e.target.value); set('time_slot', ''); }} />
          </Field>
          <Field label="Reason" required error={errors.reason}>
            <input className="input" value={v.reason} onChange={(e) => set('reason', e.target.value)} />
          </Field>
          <div className="span2">
            <Field label="Time slot" required error={errors.time_slot}>
              {!slots ? <small className="muted">Select a doctor and date to see available slots.</small>
                : slots.error ? <small className="err">{slots.error}</small>
                : !slots.works_on_day ? <small className="err">Doctor is not available on {slots.day}. Available days: {slots.available_days.join(', ')}</small>
                : (
                  <div className="slots">
                    {slots.slots.map((s) => (
                      <button type="button" key={s.time} disabled={s.booked || s.past}
                        className={`slot ${v.time_slot === s.time ? 'on' : ''} ${s.booked ? 'booked' : ''}`}
                        title={s.booked ? 'Already booked' : s.past ? 'Time has passed' : 'Available'}
                        onClick={() => set('time_slot', s.time)}>{s.time}</button>
                    ))}
                  </div>
                )}
            </Field>
          </div>
          <div className="span2">
            <Field label="Notes" error={errors.notes}>
              <textarea className="input" rows={2} value={v.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
            </Field>
          </div>
        </div>
        {formError && !Object.keys(errors).length && <div className="form-error">{formError}</div>}
        {formError && errors.time_slot && <div className="form-error">{formError}</div>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
