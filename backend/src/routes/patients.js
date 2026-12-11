const router = require('express').Router();
const pool = require('../db');
const { ApiError, wrap } = require('../errors');
const { z, parse, text, optText, phone, optEmail, dateStr, idParam } = require('../validate');
const { Where, like, paginated } = require('../query');
const { todayStr } = require('../slots');
const appt = require('../appointmentSql');

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const enumMsg = (m) => ({ errorMap: () => ({ message: m }) });
const schema = z.object({
  name: text('Name'),
  gender: z.enum(['Male', 'Female', 'Other'], enumMsg('Select a gender')),
  date_of_birth: dateStr('Date of birth').refine((d) => d <= todayStr(), 'Date of birth cannot be in the future'),
  phone: phone('Phone'),
  email: optEmail,
  address: text('Address', 500),
  blood_group: z.enum(BLOOD, enumMsg('Select a blood group')),
  emergency_contact: phone('Emergency contact'),
});
const COLS = 'id, patient_code, name, gender, date_of_birth, phone, email, address, blood_group, emergency_contact, created_at';

router.get('/', wrap(async (req, res) => {
  const w = new Where().add('is_active = ?', true);
  if (req.query.search) w.add(`(name ILIKE ? OR phone ILIKE ? OR patient_code ILIKE ?)`, like(req.query.search));
  if (req.query.gender) w.add('gender = ?', req.query.gender);
  if (req.query.bloodGroup) w.add('blood_group = ?', req.query.bloodGroup);
  res.json(await paginated({
    select: COLS, from: 'patients', where: w, query: req.query,
    sortable: { id: 'id', patient_code: 'patient_code', name: 'lower(name)', date_of_birth: 'date_of_birth', created_at: 'created_at' },
    defaultSort: 'patient_code',
  }));
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await pool.query(`SELECT ${COLS} FROM patients WHERE id=$1 AND is_active`, [idParam(req)]);
  if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Patient not found');
  res.json(rows[0]);
}));

router.get('/:id/appointments', wrap(async (req, res) => {
  const id = idParam(req);
  const p = await pool.query('SELECT 1 FROM patients WHERE id=$1 AND is_active', [id]);
  if (!p.rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Patient not found');
  const { rows } = await pool.query(
    `SELECT ${appt.SELECT} FROM ${appt.FROM} WHERE a.patient_id=$1 ORDER BY a.appointment_date DESC, a.time_slot DESC`, [id]);
  res.json({ data: rows });
}));

router.post('/', wrap(async (req, res) => {
  const b = parse(schema, req.body);
  const { rows } = await pool.query(
    `INSERT INTO patients (name, gender, date_of_birth, phone, email, address, blood_group, emergency_contact)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${COLS}`,
    [b.name, b.gender, b.date_of_birth, b.phone, b.email, b.address, b.blood_group, b.emergency_contact]);
  res.status(201).json(rows[0]);
}));

router.put('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const b = parse(schema, req.body);
  const { rows } = await pool.query(
    `UPDATE patients SET name=$1, gender=$2, date_of_birth=$3, phone=$4, email=$5, address=$6, blood_group=$7, emergency_contact=$8
     WHERE id=$9 AND is_active RETURNING ${COLS}`,
    [b.name, b.gender, b.date_of_birth, b.phone, b.email, b.address, b.blood_group, b.emergency_contact, id]);
  if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Patient not found');
  res.json(rows[0]);
}));

// Soft delete: is_active = false. Blocked while the patient still has scheduled appointments.
router.delete('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const cur = (await pool.query('SELECT id FROM patients WHERE id=$1 AND is_active', [id])).rows[0];
  if (!cur) throw new ApiError(404, 'NOT_FOUND', 'Patient not found');
  const n = (await pool.query(`SELECT COUNT(*) FROM appointments WHERE patient_id=$1 AND status='scheduled'`, [id])).rows[0].count;
  if (n > 0) throw new ApiError(409, 'CONFLICT', `Cannot delete: patient has ${n} scheduled appointment(s). Cancel or complete them first.`);
  await pool.query('UPDATE patients SET is_active=false WHERE id=$1', [id]);
  res.json({ message: 'Patient deleted (marked inactive)' });
}));

module.exports = router;
