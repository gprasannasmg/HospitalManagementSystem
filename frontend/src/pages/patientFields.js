export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GENDERS = ['Male', 'Female', 'Other'];
const opts = (a) => a.map((x) => ({ value: x, label: x }));

export const patientFields = [
  { name: 'name', label: 'Name', type: 'text', required: true, maxLength: 100 },
  { name: 'gender', label: 'Gender', type: 'select', required: true, options: opts(GENDERS) },
  { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true, noFuture: true },
  { name: 'blood_group', label: 'Blood group', type: 'select', required: true, options: opts(BLOOD_GROUPS) },
  { name: 'phone', label: 'Phone', type: 'tel', required: true },
  { name: 'emergency_contact', label: 'Emergency contact (phone)', type: 'tel', required: true },
  { name: 'email', label: 'Email', type: 'email', full: true },
  { name: 'address', label: 'Address', type: 'textarea', required: true, maxLength: 500 },
];
