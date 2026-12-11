// Seed data: 8 departments, 12 doctors, 15 patients, ~24 appointments (all fake)
const { SLOTS, todayStr, dayName } = require('../slots');

const departments = [
  ['Cardiology', 'Heart and blood vessel care'], ['Neurology', 'Brain and nervous system'],
  ['Orthopedics', 'Bones, joints and muscles'], ['Pediatrics', 'Child healthcare'],
  ['Dermatology', 'Skin, hair and nails'], ['General Medicine', 'Primary care and routine check-ups'],
  ['ENT', 'Ear, nose and throat'], ['Gynecology', "Women's health"],
];

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
// name, dept index, specialisation, fee, days, status
const doctors = [
  ['Dr. Arun Kumar', 0, 'Interventional Cardiologist', 800, WEEK, 'active'],
  ['Dr. Meera Nair', 0, 'Cardiac Electrophysiology', 900, ['Mon', 'Wed', 'Fri'], 'active'],
  ['Dr. Sanjay Rao', 1, 'Neurologist', 750, ['Tue', 'Thu', 'Sat'], 'active'],
  ['Dr. Priya Menon', 2, 'Orthopedic Surgeon', 700, WEEK, 'active'],
  ['Dr. Rahul Verma', 3, 'Pediatrician', 500, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], 'active'],
  ['Dr. Anita Desai', 4, 'Dermatologist', 600, ['Mon', 'Wed', 'Sat'], 'active'],
  ['Dr. Karthik Iyer', 5, 'General Physician', 400, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'active'],
  ['Dr. Lakshmi Pillai', 5, 'Family Medicine', 450, WEEK, 'active'],
  ['Dr. Vikram Singh', 6, 'ENT Specialist', 550, ['Tue', 'Thu', 'Fri'], 'active'],
  ['Dr. Sneha Kapoor', 7, 'Obstetrician', 850, ['Mon', 'Tue', 'Thu'], 'active'],
  ['Dr. Naveen Reddy', 2, 'Sports Medicine', 650, ['Wed', 'Fri', 'Sat'], 'active'],
  ['Dr. Farah Khan', 4, 'Cosmetic Dermatology', 700, ['Tue', 'Thu'], 'inactive'],
];

const patientNames = [
  ['Aarav Sharma', 'Male', 'O+'], ['Diya Patel', 'Female', 'A+'], ['Rohan Gupta', 'Male', 'B+'],
  ['Ananya Iyer', 'Female', 'AB+'], ['Vihaan Mehta', 'Male', 'O-'], ['Isha Reddy', 'Female', 'A-'],
  ['Kabir Joshi', 'Male', 'B-'], ['Saanvi Nair', 'Female', 'O+'], ['Arjun Das', 'Male', 'AB-'],
  ['Meera Krishnan', 'Female', 'A+'], ['Aditya Rao', 'Male', 'B+'], ['Kavya Menon', 'Female', 'O+'],
  ['Rahul Bose', 'Male', 'A+'], ['Neha Singh', 'Female', 'B+'], ['Sam Taylor', 'Other', 'O-'],
];
const reasons = ['General check-up', 'Follow-up visit', 'Chest pain', 'Headache', 'Joint pain', 'Skin rash', 'Fever and cold', 'Routine screening'];

const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

module.exports = async function seed(pool) {
  for (const [name, description] of departments) {
    await pool.query('INSERT INTO departments (name, description) VALUES ($1,$2)', [name, description]);
  }
  const dep = (await pool.query('SELECT id FROM departments ORDER BY id')).rows.map((r) => r.id);

  for (const [i, d] of doctors.entries()) {
    await pool.query(
      `INSERT INTO doctors (name, department_id, specialisation, phone, email, consultation_fee, available_days, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [d[0], dep[d[1]], d[2], `+91 90000 10${String(i + 1).padStart(3, '0')}`, `doctor${i + 1}@hospital.example`, d[3], d[4], d[5]]);
  }
  const docs = (await pool.query(`SELECT id, available_days FROM doctors WHERE status='active' ORDER BY id`)).rows;

  for (const [i, p] of patientNames.entries()) {
    await pool.query(
      `INSERT INTO patients (name, gender, date_of_birth, phone, email, address, blood_group, emergency_contact)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [p[0], p[1], `${1960 + ((i * 7) % 45)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i * 3) % 27 + 1).padStart(2, '0')}`,
        `+91 90000 20${String(i + 1).padStart(3, '0')}`, `patient${i + 1}@mail.example`,
        `${10 + i}, Sample Street, Chennai`, p[2], `+91 90000 30${String(i + 1).padStart(3, '0')}`]);
  }
  const pats = (await pool.query('SELECT id FROM patients ORDER BY id')).rows;

  const today = new Date();
  const todayS = todayStr(today);
  for (let i = 0; i < 26; i++) {
    const doc = docs[i % docs.length];
    let date = addDays(today, i < 4 ? 0 : (i % 13) - 6);
    for (let k = 0; k < 7 && !doc.available_days.includes(dayName(todayStr(date))); k++) date = addDays(date, 1);
    const ds = todayStr(date);
    const status = ds < todayS ? (i % 4 === 0 ? 'cancelled' : 'completed') : 'scheduled';
    await pool.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, time_slot, reason, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,
      [pats[i % pats.length].id, doc.id, ds, SLOTS[(i * 3) % SLOTS.length], reasons[i % reasons.length], status,
        status === 'completed' ? 'Consultation done. Advised follow-up if symptoms persist.' : null]);
  }
};
