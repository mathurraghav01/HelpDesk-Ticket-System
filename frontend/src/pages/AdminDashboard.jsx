import { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { qs } from '../api';
import TicketTable from '../components/TicketTable';
import Filters, { toQuery, initialFilters, Pager } from '../components/Filters';
import { label } from '../components/Badges';

const Stat = ({ name, value }) => <div className="stat"><span>{name}</span><strong>{value ?? '–'}</strong></div>;

export default function AdminDashboard() {
  const { call } = useAuth();
  const [stats, setStats] = useState(null);
  const [f, setF] = useState(initialFilters);
  const [data, setData] = useState(null);

  useEffect(() => { call('/admin/stats').then((r) => setStats(r.stats)).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => call('/admin/tickets' + qs(toQuery(f))).then(setData).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [f]);

  return (
    <>
      <h2>All tickets</h2>
      {stats && (
        <div className="stats">
          <Stat name="Total" value={stats.total} />
          {['open', 'in_progress', 'resolved', 'closed'].map((s) => <Stat key={s} name={label(s)} value={stats.byStatus[s] || 0} />)}
          <Stat name="Urgent" value={stats.byPriority.urgent || 0} />
          <Stat name="Avg. time to resolve" value={stats.avgResolutionHours != null ? `${stats.avgResolutionHours} h` : null} />
        </div>
      )}
      <Filters f={f} setF={setF} />
      {data ? <><TicketTable tickets={data.data} showOwner /><Pager p={data.pagination} f={f} setF={setF} /></> : <p className="muted">Loading…</p>}
    </>
  );
}
