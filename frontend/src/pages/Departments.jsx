import { useState } from 'react';
import { api } from '../api.js';
import { useList } from '../hooks.js';
import { ConfirmDelete, DataTable, SearchInput, toast } from '../components/Common.jsx';
import EntityForm from '../components/EntityForm.jsx';

const fields = [
  { name: 'name', label: 'Name', type: 'text', required: true, maxLength: 100 },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 500 },
];

export default function Departments() {
  const list = useList('/departments', { sort: 'name', order: 'asc' });
  const [editing, setEditing] = useState(null);   // {} = new
  const [deleting, setDeleting] = useState(null);

  const columns = [
    { key: 'name', label: 'Name', sortKey: 'name' },
    { key: 'description', label: 'Description', render: (d) => d.description || '—' },
    { key: 'doctor_count', label: 'Doctors', sortKey: 'doctor_count' },
  ];
  const save = async (v) => {
    editing.id ? await api.put(`/departments/${editing.id}`, v) : await api.post('/departments', v);
    toast(editing.id ? 'Department updated' : 'Department created');
    setEditing(null); list.reload();
  };

  return (
    <>
      <div className="page-head"><h1>Departments</h1><button className="btn primary" onClick={() => setEditing({})}>+ Add department</button></div>
      <div className="toolbar"><SearchInput placeholder="Search by name…" onChange={(search) => list.update({ search })} /></div>
      <div className="card">
        <DataTable {...list} columns={columns} onPage={list.setPage} onRetry={list.reload}
          actions={(d) => (<div className="row-actions">
            <button className="btn sm" onClick={() => setEditing(d)}>Edit</button>
            <button className="btn sm danger" onClick={() => setDeleting(d)}>Delete</button></div>)} />
      </div>
      {editing && <EntityForm title={editing.id ? 'Edit department' : 'Add department'} fields={fields} initial={editing} onSubmit={save} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDelete title="Delete department" message={`Delete the "${deleting.name}" department?`} onClose={() => setDeleting(null)}
        onConfirm={async () => { await api.del(`/departments/${deleting.id}`); setDeleting(null); toast('Department deleted'); list.reload(); }} />}
    </>
  );
}
