import { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { qs } from '../api';
import TicketTable from '../components/TicketTable';
import Filters, { toQuery, initialFilters, Pager } from '../components/Filters';

const blank = { title: '', description: '', category: 'technical', priority: 'medium' };

export default function MyTickets() {
  const { call } = useAuth();
  const [f, setF] = useState(initialFilters);
  const [data, setData] = useState(null);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = () => call('/tickets' + qs(toQuery(f))).then(setData).catch((e) => setError(e.message));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [f]);

  const create = async (e) => {
    e.preventDefault(); setError('');
    try { await call('/tickets', { method: 'POST', body: form }); setForm(blank); setShow(false); load(); }
    catch (err) { setError(err.message); }
  };

  return (
    <>
      <div className="page-head">
        <h2>My tickets</h2>
        <button className="btn" onClick={() => setShow(!show)}>{show ? 'Cancel' : 'New ticket'}</button>
      </div>

      {show && (
        <form className="panel form" onSubmit={create}>
          <label>Title<input required minLength={3} maxLength={120} value={form.title} onChange={set('title')} /></label>
          <label>What's happening?<textarea required minLength={10} rows={4} value={form.description} onChange={set('description')} placeholder="Describe the problem and what you expected to happen." /></label>
          <div className="row">
            <label>Category<select value={form.category} onChange={set('category')}>
              {['technical', 'billing', 'account', 'feature_request', 'other'].map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></label>
            <label>Priority<select value={form.priority} onChange={set('priority')}>
              {['low', 'medium', 'high', 'urgent'].map((c) => <option key={c}>{c}</option>)}</select></label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn">Submit ticket</button>
        </form>
      )}

      <Filters f={f} setF={setF} />
      {!show && error && <p className="error">{error}</p>}
      {data ? (
        data.pagination.total === 0 && !f.search && !f.status && !f.priority
          ? <p className="empty">You haven't raised any tickets yet. Select "New ticket" to get help.</p>
          : <><TicketTable tickets={data.data} /><Pager p={data.pagination} f={f} setF={setF} /></>
      ) : <p className="muted">Loading…</p>}
    </>
  );
}
