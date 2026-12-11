import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Toaster } from './Common.jsx';

const links = [
  ['/', 'Dashboard'], ['/appointments', 'Appointments'], ['/patients', 'Patients'],
  ['/doctors', 'Doctors'], ['/departments', 'Departments'],
];

export default function Layout() {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="shell">
      <header className="topbar">
        <button className="icon-btn menu" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        <strong>🏥 HMS</strong>
      </header>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">🏥 Hospital MS</div>
        <nav onClick={() => setOpen(false)}>
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>
        <button className="btn logout" onClick={logout}>Log out</button>
      </aside>
      <main className="content"><Outlet /></main>
      <Toaster />
    </div>
  );
}
