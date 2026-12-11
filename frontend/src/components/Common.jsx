import { useEffect, useState } from 'react';

export const Loading = () => <div className="state"><div className="spinner" />Loading…</div>;
export const Empty = ({ text = 'No records found' }) => <div className="state">{text}</div>;
export const ErrorBox = ({ message, onRetry }) => (
  <div className="state error">
    <span>{message}</span>
    {onRetry && <button className="btn" onClick={onRetry}>Retry</button>}
  </div>
);

export const Badge = ({ value }) => <span className={`badge ${value}`}>{value}</span>;

export function Field({ label, error, required, children }) {
  return (
    <label className="field">
      <span className="label">{label}{required && <b className="req"> *</b>}</span>
      {children}
      {error && <span className="err">{error}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

// Delete confirmation. Shows server errors (e.g. 409 "has dependent records") inside the dialog.
export function ConfirmDelete({ title = 'Delete', message, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true); setError('');
    try { await onConfirm(); } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p>{message}</p>
      {error && <div className="form-error">{error}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn danger" onClick={go} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</button>
      </div>
    </Modal>
  );
}

export function SearchInput({ onChange, placeholder = 'Search…' }) {
  const [v, setV] = useState('');
  useEffect(() => {
    const t = setTimeout(() => onChange(v.trim()), 300);   // debounce
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  return <input className="input search" type="search" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />;
}

export function Pagination({ meta, onPage }) {
  if (!meta) return null;
  const { page, totalPages, total, limit } = meta;
  const from = total ? (page - 1) * limit + 1 : 0;
  return (
    <div className="pagination">
      <span>{from}–{Math.min(page * limit, total)} of {total}</span>
      <div>
        <button className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹ Prev</button>
        <span className="page-no">Page {page} / {totalPages}</span>
        <button className="btn" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next ›</button>
      </div>
    </div>
  );
}

// columns: [{ key, label, sortKey?, render?(row) }]
export function DataTable({ columns, rows: rowsProp, data, loading, error, onRetry, meta, onPage, params, onSort, actions, emptyText }) {
  const rows = rowsProp ?? data ?? [];
  if (error) return <ErrorBox message={error} onRetry={onRetry} />;
  if (loading && !rows.length) return <Loading />;
  if (!rows.length) return <Empty text={emptyText} />;
  return (
    <>
      <div className={`table-wrap ${loading ? 'dim' : ''}`}>
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.sortKey ? 'sortable' : ''} onClick={() => c.sortKey && onSort(c.sortKey)}>
                  {c.label}{params?.sort === c.sortKey && (params.order === 'desc' ? ' ▼' : ' ▲')}
                </th>
              ))}
              {actions && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {columns.map((c) => <td key={c.key} data-label={c.label}>{c.render ? c.render(r) : r[c.key]}</td>)}
                {actions && <td className="actions-cell">{actions(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {meta && <Pagination meta={meta} onPage={onPage} />}
    </>
  );
}

// Tiny toast: call toast('Saved') from anywhere; <Toaster /> is mounted once in Layout
export const toast = (message, type = 'ok') => window.dispatchEvent(new CustomEvent('toast', { detail: { message, type } }));
export function Toaster() {
  const [t, setT] = useState(null);
  useEffect(() => {
    let timer;
    const h = (e) => { setT(e.detail); clearTimeout(timer); timer = setTimeout(() => setT(null), 3000); };
    window.addEventListener('toast', h);
    return () => { window.removeEventListener('toast', h); clearTimeout(timer); };
  }, []);
  return t ? <div className={`toast ${t.type}`}>{t.message}</div> : null;
}
