const router = require('express').Router();
const pool = require('../db');
const { ApiError, wrap } = require('../errors');
const { z, parse, text, phone, emailField, num, idField, dateStr, idParam } = require('../validate');
const { Where, like, paginated, mustExist } = require('../query');
const { SLOTS, isPast, dayName } = require('../slots');

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const schema = z.object({
  name: text('Name'),
  department_id: idField('Department'),
  specialisation: text('Specialisation'),
  phone: phone('Phone'),
  email: emailField,
  consultation_fee: num('Consultation fee').pipe(z.number().min(0, 'Fee cannot be negative').max(1000000, 'Fee is too large')),
  available_days: z.array(z.enum(DAYS), { required_error: 'Select at least one day', invalid_type_error: 'Select at least one day' })
    .min(1, 'Select at least one day').transform((a) => [...new Set(a)]),
  status: z.enum(['active', 'inactive'], { errorMap: () => ({ message: 'Status must be active or inactive' }) }).default('active'),
});

const SELECT = `d.id, d.name, d.department_id, dep.name AS department_name, d.specialisation, d.phone, d.email,
  d.consultation_fee, d.available_days, d.status`;
const FROM = 'doctors d JOIN departments dep ON dep.id = d.department_id';

const scheduledCount = async (doctorId) =>
  (await pool.query(`SELECT COUNT(*) FROM appointments WHERE doctor_id=$1 AND status='scheduled'`, [doctorId])).rows[0].count;

router.get('/', wrap(async (req, res) => {
  const w = new Where();
  if (req.query.search) w.add(`(d.name ILIKE ? OR d.specialisation ILIKE ? OR d.email ILIKE ?)`, like(req.query.search));
  if (req.query.departmentId) w.add('d.department_id = ?', parseInt(req.query.departmentId, 10) || 0);
  if (req.query.status) {
    if (!['active', 'inactive'].includes(req.query.status)) throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', { status: 'Status must be active or inactive' });
    w.add('d.status = ?', req.query.status);
  }
  res.json(await paginated({
    select: SELECT, from: FROM, where: w, query: req.query,
    sortable: { id: 'd.id', name: 'lower(d.name)', department: 'lower(dep.name)', fee: 'd.consultation_fee', status: 'd.status' },
    defaultSort: 'name',
  }));
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await pool.query(`SELECT ${SELECT} FROM ${FROM} WHERE d.id = $1`, [idParam(req)]);
  if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Doctor not found');
  res.json(rows[0]);
}));

// Time-slot grid for a doctor on a date (used by the booking form / daily schedule view)
router.get('/:id/slots', wrap(async (req, res) => {
  const id = idParam(req);
  const { date } = parse(z.object({ date: dateStr('Date') }), req.query);
  const doc = (await pool.query('SELECT id, name, available_days FROM doctors WHERE id=$1', [id])).rows[0];
  if (!doc) throw new ApiError(404, 'NOT_FOUND', 'Doctor not found');
  const excludeId = parseInt(req.query.excludeId, 10) || null;
  const booked = new Set((await pool.query(
    `SELECT time_slot FROM appointments WHERE doctor_id=$1 AND appointment_date=$2 AND status<>'cancelled' AND ($3::int IS NULL OR id<>$3)`,
    [id, date, excludeId])).rows.map((r) => r.time_slot));
  const day = dayName(date);
  res.json({
    date, day, available_days: doc.available_days, works_on_day: doc.available_days.includes(day),
    slots: SLOTS.map((time) => ({ time, booked: booked.has(time), past: isPast(date, time) })),
  });
}));

router.post('/', wrap(async (req, res) => {
  const b = parse(schema, req.body);
  await mustExist('departments', b.department_id, 'department_id', 'Department');
  const { rows } = await pool.query(
    `INSERT INTO doctors (name, department_id, specialisation, phone, email, consultation_fee, available_days, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [b.name, b.department_id, b.specialisation, b.phone, b.email, b.consultation_fee, b.available_days, b.status]);
  res.status(201).json((await pool.query(`SELECT ${SELECT} FROM ${FROM} WHERE d.id=$1`, [rows[0].id])).rows[0]);
}));

router.put('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const b = parse(schema, req.body);
  await mustExist('departments', b.department_id, 'department_id', 'Department');
  const cur = (await pool.query('SELECT status FROM doctors WHERE id=$1', [id])).rows[0];
  if (!cur) throw new ApiError(404, 'NOT_FOUND', 'Doctor not found');
  if (b.status === 'inactive' && cur.status === 'active') {
    const n = await scheduledCount(id);
    if (n > 0) throw new ApiError(409, 'CONFLICT', `Cannot deactivate: doctor has ${n} scheduled appointment(s)`, { status: 'Doctor has scheduled appointments' });
  }
  await pool.query(
    `UPDATE doctors SET name=$1, department_id=$2, specialisation=$3, phone=$4, email=$5, consultation_fee=$6, available_days=$7, status=$8 WHERE id=$9`,
    [b.name, b.department_id, b.specialisation, b.phone, b.email, b.consultation_fee, b.available_days, b.status, id]);
  res.json((await pool.query(`SELECT ${SELECT} FROM ${FROM} WHERE d.id=$1`, [id])).rows[0]);
}));

// Soft delete: mark inactive (history of appointments is kept)
router.delete('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const cur = (await pool.query('SELECT id FROM doctors WHERE id=$1', [id])).rows[0];
  if (!cur) throw new ApiError(404, 'NOT_FOUND', 'Doctor not found');
  const n = await scheduledCount(id);
  if (n > 0) throw new ApiError(409, 'CONFLICT', `Cannot delete: doctor has ${n} scheduled appointment(s). Cancel or complete them first.`);
  await pool.query(`UPDATE doctors SET status='inactive' WHERE id=$1`, [id]);
  res.json({ message: 'Doctor marked as inactive' });
}));

module.exports = router;
