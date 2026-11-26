import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { when } from './Badges';

export default function Bell() {
  const { call } = useAuth();
  const [data, setData] = useState({ unread: 0, notifications: [] });
  const [open, setOpen] = useState(false);

  const load = () => call('/notifications').then(setData).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, []);

  const readAll = async () => { await call('/notifications/read-all', { method: 'PATCH' }); load(); };

  return (
    <div className="bell">
      <button className="btn ghost" onClick={() => setOpen(!open)} aria-expanded={open}>
        Notifications{data.unread > 0 && <b className="count">{data.unread}</b>}
      </button>
      {open && (
        <div className="drop">
          <div className="drop-head"><strong>Notifications</strong>{data.unread > 0 && <button className="link" onClick={readAll}>Mark all read</button>}</div>
          {data.notifications.length === 0 && <p className="muted pad">Nothing yet. You'll see ticket updates here.</p>}
          {data.notifications.map((n) => (
            <Link key={n._id} to={`/tickets/${n.ticket}`} className={`note ${n.read ? '' : 'unread'}`}
              onClick={() => { setOpen(false); call(`/notifications/${n._id}/read`, { method: 'PATCH' }).then(load); }}>
              {n.message}<small>{when(n.createdAt)}</small>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
