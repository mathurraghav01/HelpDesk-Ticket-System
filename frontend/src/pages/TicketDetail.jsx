import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { Status, Priority, when, label } from '../components/Badges';

export default function TicketDetail() {
  const { id } = useParams();
  const { call, user } = useAuth();
  const nav = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(null);

  const isAdmin = user.role === 'admin';
  const isOwner = ticket && ticket.createdBy._id === user._id;

  const load = async () => {
    try {
      const [t, c, a] = await Promise.all([call(`/tickets/${id}`), call(`/tickets/${id}/comments`), call(`/tickets/${id}/activity`)]);
      setTicket(t.ticket); setComments(c.comments); setActivity(a.activity);
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, [id]);

  const run = async (fn) => { setError(''); try { await fn(); await load(); } catch (e) { setError(e.message); } };
  const adminUpdate = (body) => run(() => call(`/admin/tickets/${id}`, { method: 'PATCH', body }));
  const send = (e) => { e.preventDefault(); run(async () => { await call(`/tickets/${id}/comments`, { method: 'POST', body: { message: msg } }); setMsg(''); }); };
  const save = (e) => { e.preventDefault(); run(async () => { await call(`/tickets/${id}`, { method: 'PATCH', body: edit }); setEdit(null); }); };
  const remove = () => confirm('Delete this ticket and its comments?') && run(async () => { await call(`/tickets/${id}`, { method: 'DELETE' }); nav(isAdmin ? '/admin' : '/tickets'); });

  if (!ticket) return error ? <p className="error">{error} <Link to="/tickets">Back to tickets</Link></p> : <p className="muted">Loading…</p>;
  const canEdit = isOwner && ticket.status === 'open';

  return (
    <>
      <Link to={isAdmin ? '/admin' : '/tickets'} className="back">Back to tickets</Link>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="detail">
        <section>
          <div className="panel">
            {edit ? (
              <form className="form" onSubmit={save}>
                <label>Title<input value={edit.title} minLength={3} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></label>
                <label>Description<textarea rows={5} minLength={10} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
                <div className="row"><button className="btn">Save changes</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button></div>
              </form>
            ) : (
              <>
                <h2>{ticket.title}</h2>
                <p className="meta"><Status value={ticket.status} /> <Priority value={ticket.priority} /> <span>{label(ticket.category)}</span> <span>by {ticket.createdBy.name}, {when(ticket.createdAt)}</span></p>
                <p className="body">{ticket.description}</p>
                <div className="row">
                  {canEdit && <button className="btn ghost" onClick={() => setEdit({ title: ticket.title, description: ticket.description })}>Edit</button>}
                  {(canEdit || isAdmin) && <button className="btn danger" onClick={remove}>Delete</button>}
                </div>
                {isOwner && !canEdit && <p className="muted">This ticket is {label(ticket.status)}, so it can no longer be edited or deleted.</p>}
              </>
            )}
          </div>

          <div className="panel">
            <h3>Comments</h3>
            {comments.length === 0 && <p className="muted">No comments yet.</p>}
            {comments.map((c) => (
              <div key={c._id} className={`comment ${c.authorRole}`}>
                <div><strong>{c.author.name}</strong>{c.authorRole === 'admin' && <em className="tag">support</em>}<small>{when(c.createdAt)}</small></div>
                <p>{c.message}</p>
              </div>
            ))}
            {ticket.status !== 'closed' ? (
              <form className="form" onSubmit={send}>
                <textarea required rows={3} maxLength={2000} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={isAdmin ? 'Reply to the requester' : 'Add more details or reply to support'} aria-label="Comment" />
                <button className="btn">Post comment</button>
              </form>
            ) : <p className="muted">This ticket is closed. Comments are disabled.</p>}
          </div>
        </section>

        <aside>
          {isAdmin && (
            <div className="panel form">
              <h3>Manage ticket</h3>
              <label>Status<select value={ticket.status} onChange={(e) => adminUpdate({ status: e.target.value })}>
                {['open', 'in_progress', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></label>
              <label>Priority<select value={ticket.priority} onChange={(e) => adminUpdate({ priority: e.target.value })}>
                {['low', 'medium', 'high', 'urgent'].map((s) => <option key={s}>{s}</option>)}</select></label>
            </div>
          )}
          <div className="panel">
            <h3>Activity</h3>
            <ul className="timeline">
              {activity.map((a) => (<li key={a._id}>{a.message}<small>{a.actor?.name} · {when(a.createdAt)}</small></li>))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
