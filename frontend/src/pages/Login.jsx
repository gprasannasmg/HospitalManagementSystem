import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Field } from '../components/Common.jsx';

export default function Login() {
  const { token, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (token) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!f.username.trim()) errs.username = 'Username is required';
    if (!f.password) errs.password = 'Password is required';
    setErrors(errs); setError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await login(f.username.trim(), f.password); nav('/', { replace: true }); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="login-page">
      <form className="card login" onSubmit={submit} noValidate>
        <h2>🏥 Hospital Management</h2>
        <p className="muted">Sign in to continue</p>
        <Field label="Username" error={errors.username}>
          <input className="input" autoFocus value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        </Field>
        <Field label="Password" error={errors.password}>
          <input className="input" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </Field>
        {error && <div className="form-error">{error}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="muted hint">Demo: admin / admin123</p>
      </form>
    </div>
  );
}
