const router = require('express').Router();
const pool = require('../db');
const { ApiError, wrap } = require('../errors');
const { z, parse, text, optText, idField, dateStr, idParam } = require('../validate');
const { Where, like, paginated, mustExist } = require('../query');
const { SLOTS, todayStr, isPast, dayName } = require('../slots');
const { SELECT, FROM } = require('../appointmentSql');

const STATUSES = ['scheduled', 'completed', 'cancelled'];
const schema = z.object({
  patient_id: idField('Patient'),
  doctor_id: idField('Doctor'),
  appointment_date: dateStr('Date'),
  time_slot: z.enum(SLOTS, { errorMap: () => ({ message: 'Choose a valid time slot' }) }),
  reason: text('Reason', 255),
  notes: optText('Notes', 1000),
});

const fail = (field, message, status = 400, code = 'VALIDATION_ERROR') =>
  new ApiError(status, code, status === 400 ? 'Validation failed' : message, { [field]: message });

// Business rules: active doctor/patient, not in the past, doctor works that weekday.
// (Double booking is enforced by the DB unique index uq_doctor_slot_active -> 409.)
async function checkRules(b) {
  const doc = await mustExist('doctors', b.doctor_id, 'doctor_id', 'Doctor');
  await mustExist('patients', b.patient_id, 'patient_id', 'Patient', 'AND is_active');
  if (doc.status !== 'active') throw fail('doctor_id', 'This doctor is inactive and cannot take appointments');
  if (b.appointment_date < todayStr()) throw fail('appointment_date', 'Appointments cannot be booked in the past');
  if (isPast(b.appointment_date, b.time_slot)) throw fail('time_slot', 'This time slot has already passed');
  const day = dayName(b.appointment_date);
  if (!doc.available_days.includes(day)) {
    throw fail('appointment_date', `${doc.name} is not available on ${day}. Available days: ${doc.available_days.join(', ')}`);
  }
}

const fetchOne = async (id) => (await pool.query(`SELECT ${SELECT} FROM ${FROM} WHERE a.id=$1`, [id])).rows[0];

router.get('/', wrap(async (req, res) => {
  const { date, doctorId, status, search } = req.query;
  const w = new Where();
  if (date) { parse(z.object({ date: dateStr('Date') }), { date }); w.add('a.appointment_date = ?', date); }
  if (doctorId) w.add('a.doctor_id = ?', parseInt(doctorId, 10) || 0);
  if (status) {
    if (!STATUSES.includes(status)) throw fail('status', 'Status must be scheduled, completed or cancelled');
    w.add('a.status = ?', status);
  }
  if (search) w.add('(p.name ILIKE ? OR p.patient_code ILIKE ? OR d.name ILIKE ?)', like(search));
  res.json(await paginated({
    select: SELECT, from: FROM, where: w, query: req.query,
    sortable: {
      id: 'a.id', date: 'a.appointment_date {dir}, a.time_slot {dir}',
      patient: 'lower(p.name)', doctor: 'lower(d.name)', status: 'a.status',
    },
    defaultSort: 'date', defaultOrder: 'desc',
  }));
}));

router.get('/:id', wrap(async (req, res) => {
  const row = await fetchOne(idParam(req));
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
  res.json(row);
}));

router.post('/', wrap(async (req, res) => {
  const b = parse(schema, req.body);
  await checkRules(b);
  const { rows } = await pool.query(
    `INSERT INTO appointments (patient_id, doctor_id, appointment_date, time_slot, reason, notes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [b.patient_id, b.doctor_id, b.appointment_date, b.time_slot, b.reason, b.notes]);
  res.status(201).json(await fetchOne(rows[0].id));
}));

router.put('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const b = parse(schema, req.body);
  const cur = (await pool.query('SELECT * FROM appointments WHERE id=$1', [id])).rows[0];
  if (!cur) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
  const changed = cur.patient_id !== b.patient_id || cur.doctor_id !== b.doctor_id ||
    cur.appointment_date !== b.appointment_date || cur.time_slot !== b.time_slot;
  if (changed) {
    if (cur.status !== 'scheduled') throw new ApiError(409, 'CONFLICT', `A ${cur.status} appointment cannot be rescheduled`);
    await checkRules(b);
  }
  await pool.query(
    `UPDATE appointments SET patient_id=$1, doctor_id=$2, appointment_date=$3, time_slot=$4, reason=$5, notes=$6, updated_at=now() WHERE id=$7`,
    [b.patient_id, b.doctor_id, b.appointment_date, b.time_slot, b.reason, b.notes, id]);
  res.json(await fetchOne(id));
}));

// scheduled -> completed | cancelled (no other transitions)
router.patch('/:id/status', wrap(async (req, res) => {
  const id = idParam(req);
  const { status } = parse(z.object({
    status: z.enum(['completed', 'cancelled'], { errorMap: () => ({ message: 'Status must be completed or cancelled' }) }),
  }), req.body);
  const { rowCount } = await pool.query(`UPDATE appointments SET status=$1, updated_at=now() WHERE id=$2 AND status='scheduled'`, [status, id]);
  if (!rowCount) {
    const cur = await fetchOne(id);
    if (!cur) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    throw new ApiError(409, 'CONFLICT', `Only scheduled appointments can be changed (this one is ${cur.status})`);
  }
  res.json(await fetchOne(id));
}));

router.delete('/:id', wrap(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM appointments WHERE id=$1', [idParam(req)]);
  if (!rowCount) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
  res.json({ message: 'Appointment deleted' });
}));

module.exports = router;
