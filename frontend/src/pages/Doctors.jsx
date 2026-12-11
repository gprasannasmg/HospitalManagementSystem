import { useState } from 'react';
import { api } from '../api.js';
import { useList, useOptions } from '../hooks.js';
import { Badge, ConfirmDelete, DataTable, SearchInput, toast } from '../components/Common.jsx';
import EntityForm from '../components/EntityForm.jsx';

export default function Doctors() {
  const list = useList('/doctors', { sort: 'name', order: 'asc' });
  const departments = useOptions('/departments', {}, (d) => ({ value: d.id, label: d.name }));
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const fields = [
    { name: 'name', label: 'Name', type: 'text', required: true, maxLength: 100 },
    { name: 'department_id', label: 'Department', type: 'select', required: true, options: departments },
    { name: 'specialisation', label: 'Specialisation', type: 'text', required: true, maxLength: 100 },
    { name: 'phone', label: 'Phone', type: 'tel', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'consultation_fee', label: 'Consultation fee (₹)', type: 'number', required: true, min: 0 },
    { name: 'available_days', label: 'Available days', type: 'days', required: true },
    { name: 'status', label: 'Status', type: 'select', required: true, default: 'active',
      options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] },
  ];
  const columns = [
    { key: 'name', label: 'Name', sortKey: 'name' },
    { key: 'department_name', label: 'Department', sortKey: 'department' },
    { key: 'specialisation', label: 'Specialisation' },
    { key: 'consultation_fee', label: 'Fee', sortKey: 'fee', render: (d) => `₹${d.consultation_fee}` },
    { key: 'available_days', label: 'Days', render: (d) => d.available_days.join(', ') },
    { key: 'status', label: 'Status', sortKey: 'status', render: (d) => <Badge value={d.status} /> },
  ];
  const save = async (v) => {
    editing.id ? await api.put(`/doctors/${editing.id}`, v) : await api.post('/doctors', v);
    toast(editing.id ? 'Doctor updated' : 'Doctor created');
    setEditing(null); list.reload();
  };

  return (
    <>
      <div className="page-head"><h1>Doctors</h1><button className="btn primary" onClick={() => setEditing({})}>+ Add doctor</button></div>
      <div className="toolbar">
        <SearchInput placeholder="Search name, specialisation, email…" onChange={(search) => list.update({ search })} />
        <select className="input" value={list.params.departmentId || ''} onChange={(e) => list.update({ departmentId: e.target.value })}>
          <option value="">All departments</option>
          {departments.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select className="input" value={list.params.status || ''} onChange={(e) => list.update({ status: e.target.value })}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
      </div>
      <div className="card">
        <DataTable {...list} columns={columns} onPage={list.setPage} onRetry={list.reload}
          actions={(d) => (<div className="row-actions">
            <button className="btn sm" onClick={() => setEditing(d)}>Edit</button>
            <button className="btn sm danger" onClick={() => setDeleting(d)}>Delete</button></div>)} />
      </div>
      {editing && <EntityForm title={editing.id ? 'Edit doctor' : 'Add doctor'} fields={fields} initial={editing} onSubmit={save} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDelete title="Delete doctor" message={`Delete ${deleting.name}? The doctor will be marked inactive and their appointment history is kept.`} onClose={() => setDeleting(null)}
        onConfirm={async () => { await api.del(`/doctors/${deleting.id}`); setDeleting(null); toast('Doctor marked inactive'); list.reload(); }} />}
    </>
  );
}
