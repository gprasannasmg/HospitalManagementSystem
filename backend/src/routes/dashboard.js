const router = require('express').Router();
const pool = require('../db');
const { wrap } = require('../errors');
const { todayStr } = require('../slots');

router.get('/summary', wrap(async (req, res) => {
  const today = todayStr();
  const totals = (await pool.query(
    `SELECT (SELECT COUNT(*) FROM patients WHERE is_active) AS total_patients,
            (SELECT COUNT(*) FROM doctors WHERE status='active') AS total_doctors,
            (SELECT COUNT(*) FROM appointments WHERE appointment_date=$1 AND status<>'cancelled') AS today_appointments`, [today])).rows[0];
  const byDept = (await pool.query(
    `SELECT dep.id, dep.name AS department, COUNT(a.id) AS appointments
       FROM departments dep
       LEFT JOIN doctors d ON d.department_id = dep.id
       LEFT JOIN appointments a ON a.doctor_id = d.id AND a.status <> 'cancelled'
      GROUP BY dep.id, dep.name ORDER BY appointments DESC, dep.name`)).rows;
  res.json({ ...totals, date: today, appointments_by_department: byDept });
}));

module.exports = router;
