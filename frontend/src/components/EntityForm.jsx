import { useState } from 'react';
import { Field, Modal } from './Common.jsx';
import { today } from '../hooks.js';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9\s-]{6,14}$/;

// Frontend validation driven by the field config (the backend validates again)
export function validate(fields, v) {
  const e = {};
  for (const f of fields) {
    const val = v[f.name];
    const empty = f.type === 'days' ? !val?.length : val === '' || val == null;
    if (empty) { if (f.required) e[f.name] = f.type === 'select' ? `Select ${f.label.toLowerCase()}` : `${f.label} is required`; continue; }
    if (f.type === 'email' && !EMAIL.test(val)) e[f.name] = 'Enter a valid email address';
    else if (f.type === 'tel' && !PHONE.test(val)) e[f.name] = 'Enter a valid phone number (7–15 digits)';
    else if (f.type === 'number' && (Number.isNaN(Number(val)) || (f.min != null && Number(val) < f.min))) e[f.name] = `${f.label} must be a number${f.min != null ? ` ≥ ${f.min}` : ''}`;
    else if (f.type === 'date' && f.noFuture && val > today()) e[f.name] = `${f.label} cannot be in the future`;
    else if (f.maxLength && String(val).length > f.maxLength) e[f.name] = `${f.label} must be at most ${f.maxLength} characters`;
  }
  return e;
}

// fields: [{ name, label, type: text|email|tel|number|date|select|textarea|days, required, options, ... }]
export default function EntityForm({ title, fields, initial, onSubmit, onClose }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, initial?.[f.name] ?? (f.type === 'days' ? [] : f.default ?? '')])));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (n, v) => setValues((p) => ({ ...p, [n]: v }));

  async function submit(e) {
    e.preventDefault();
    const errs = validate(fields, values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setFormError('');
    const payload = Object.fromEntries(fields.map((f) => [f.name, f.type === 'number' && values[f.name] !== '' ? Number(values[f.name]) : values[f.name]]));
    try { await onSubmit(payload); }
    catch (err) { setErrors(err.details || {}); setFormError(err.message); setBusy(false); }
  }

  return (
    <Modal title={title} onClose={onClose} wide>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          {fields.map((f) => (
            <div key={f.name} className={f.full || f.type === 'textarea' || f.type === 'days' ? 'span2' : ''}>
              <Field label={f.label} required={f.required} error={errors[f.name]}>
                {f.type === 'select' ? (
                  <select className="input" value={values[f.name]} onChange={(e) => set(f.name, e.target.value)}>
                    <option value="">Select…</option>
                    {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea className="input" rows={3} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />
                ) : f.type === 'days' ? (
                  <div className="days">
                    {DAYS.map((d) => (
                      <button type="button" key={d} className={`chip ${values[f.name].includes(d) ? 'on' : ''}`}
                        onClick={() => set(f.name, values[f.name].includes(d) ? values[f.name].filter((x) => x !== d) : [...values[f.name], d])}>{d}</button>
                    ))}
                  </div>
                ) : (
                  <input className="input" type={f.type} value={values[f.name]} placeholder={f.placeholder}
                    min={f.min} max={f.noFuture ? today() : undefined} step={f.type === 'number' ? 'any' : undefined}
                    onChange={(e) => set(f.name, e.target.value)} />
                )}
              </Field>
            </div>
          ))}
        </div>
        {formError && !Object.keys(errors).length && <div className="form-error">{formError}</div>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
