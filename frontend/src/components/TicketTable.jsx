import { Link } from 'react-router-dom';
import { Status, Priority, label, when } from './Badges';

export default function TicketTable({ tickets, showOwner }) {
  if (!tickets.length) return <p className="empty">No tickets match these filters.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Title</th>{showOwner && <th>Requester</th>}<th>Category</th><th>Priority</th><th>Status</th><th>Created</th></tr></thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t._id}>
              <td><Link to={`/tickets/${t._id}`}>{t.title}</Link></td>
              {showOwner && <td>{t.createdBy?.name}</td>}
              <td>{label(t.category)}</td>
              <td><Priority value={t.priority} /></td>
              <td><Status value={t.status} /></td>
              <td>{when(t.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
