// Appointment slip: opens a print window. Use "Save as PDF" in the print dialog to download it.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function printSlip(a) {
  const w = window.open('', '_blank', 'width=600,height=700');
  if (!w) return alert('Please allow pop-ups to print the slip.');
  w.document.write(`<!doctype html><title>Appointment slip #${a.id}</title>
  <style>body{font-family:Arial,sans-serif;padding:32px;max-width:520px;margin:auto}
  h1{margin:0;font-size:22px;color:#0f766e}h2{font-size:15px;color:#555;margin:4px 0 24px;font-weight:normal}
  table{width:100%;border-collapse:collapse}td{padding:9px 6px;border-bottom:1px solid #ddd;font-size:14px}
  td:first-child{color:#666;width:36%}.foot{margin-top:28px;font-size:12px;color:#777}</style>
  <h1>Hospital Management System</h1><h2>Appointment slip</h2>
  <table>
  <tr><td>Slip no.</td><td>APT-${String(a.id).padStart(5, '0')}</td></tr>
  <tr><td>Patient</td><td>${esc(a.patient_name)} (${esc(a.patient_code)})</td></tr>
  <tr><td>Doctor</td><td>${esc(a.doctor_name)}</td></tr>
  <tr><td>Department</td><td>${esc(a.department_name)}</td></tr>
  <tr><td>Date</td><td>${esc(a.appointment_date)}</td></tr>
  <tr><td>Time</td><td>${esc(a.time_slot)}</td></tr>
  <tr><td>Reason</td><td>${esc(a.reason)}</td></tr>
  <tr><td>Status</td><td>${esc(a.status)}</td></tr></table>
  <p class="foot">Please arrive 10 minutes early and carry this slip.</p>`);
  w.document.close();
  w.focus();
  w.print();
}
