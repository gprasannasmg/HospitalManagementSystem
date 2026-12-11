import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useList } from '../hooks.js';
import { ConfirmDelete, DataTable, SearchInput, toast } from '../components/Common.jsx';
import EntityForm from '../components/EntityForm.jsx';
import { BLOOD_GROUPS, GENDERS, patientFields } from './patientFields.js';

export default function Patients() {
  const list = useList('/patients', { sort: 'patient_code', order: 'asc' });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const columns = [
    { key: 'patient_code', label: 'Code', sortKey: 'patient_code' },
    { key: 'name', label: 'Name', sortKey: 'name', render: (p) => <Link to={`/patients/${p.id}`}>{p.name}</Link> },
    { key: 'gender', label: 'Gender' },
    { key: 'blood_group', label: 'Blood' },
    { key: 'phone', label: 'Phone' },
    { key: 'created_at', label: 'Registered', sortKey: 'created_at', render: (p) => p.created_at.slice(0, 10) },
  ];
  const save = async (v) => {
    editing.id ? await api.put(`/patients/${editing.id}`, v) : await api.post('/patients', v);
    toast(editing.id ? 'Patient updated' : 'Patient registered');
    setEditing(null); list.reload();
  };

  return (
    <>
      <div className="page-head"><h1>Patients</h1><button className="btn primary" onClick={() => setEditing({})}>+ Add patient</button></div>
      <div className="toolbar">
        <SearchInput placeholder="Search name, phone or code…" onChange={(search) => list.update({ search })} />
        <select className="input" value={list.params.gender || ''} onChange={(e) => list.update({ gender: e.target.value })}>
          <option value="">All genders</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select className="input" value={list.params.bloodGroup || ''} onChange={(e) => list.update({ bloodGroup: e.target.value })}>
          <option value="">All blood groups</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable {...list} columns={columns} onPage={list.setPage} onRetry={list.reload}
          actions={(p) => (<div className="row-actions">
            <Link className="btn sm" to={`/patients/${p.id}`}>View</Link>
            <button className="btn sm" onClick={() => setEditing(p)}>Edit</button>
            <button className="btn sm danger" onClick={() => setDeleting(p)}>Delete</button></div>)} />
      </div>
      {editing && <EntityForm title={editing.id ? 'Edit patient' : 'Add patient'} fields={patientFields} initial={editing} onSubmit={save} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDelete title="Delete patient" message={`Delete ${deleting.name} (${deleting.patient_code})? The record is marked inactive, not erased.`} onClose={() => setDeleting(null)}
        onConfirm={async () => { await api.del(`/patients/${deleting.id}`); setDeleting(null); toast('Patient deleted'); list.reload(); }} />}
    </>
  );
}
