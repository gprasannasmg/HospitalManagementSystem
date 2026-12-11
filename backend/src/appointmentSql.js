const SELECT = `a.id, a.patient_id, p.name AS patient_name, p.patient_code,
  a.doctor_id, d.name AS doctor_name, dep.name AS department_name,
  a.appointment_date, a.time_slot, a.reason, a.status, a.notes`;
const FROM = `appointments a
  JOIN patients p ON p.id = a.patient_id
  JOIN doctors d ON d.id = a.doctor_id
  JOIN departments dep ON dep.id = d.department_id`;
module.exports = { SELECT, FROM };
