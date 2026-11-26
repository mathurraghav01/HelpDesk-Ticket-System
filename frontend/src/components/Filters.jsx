const opt = (a) => a.map((v) => <option key={v} value={v}>{v.replace(/_/g, ' ')}</option>);

export default function Filters({ f, setF }) {
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });
  return (
    <div className="filters">
      <input placeholder="Search title or description" value={f.search} onChange={set('search')} aria-label="Search" />
      <select value={f.status} onChange={set('status')} aria-label="Status"><option value="">Any status</option>{opt(['open', 'in_progress', 'resolved', 'closed'])}</select>
      <select value={f.priority} onChange={set('priority')} aria-label="Priority"><option value="">Any priority</option>{opt(['low', 'medium', 'high', 'urgent'])}</select>
      <select value={f.sort} onChange={set('sort')} aria-label="Sort">
        <option value="createdAt:desc">Newest first</option><option value="createdAt:asc">Oldest first</option>
        <option value="priority:desc">Highest priority</option><option value="updatedAt:desc">Recently updated</option>
      </select>
    </div>
  );
}

export const toQuery = (f) => {
  const [sortBy, order] = f.sort.split(':');
  return { status: f.status, priority: f.priority, search: f.search, sortBy, order, page: f.page, limit: 10 };
};
export const initialFilters = { search: '', status: '', priority: '', sort: 'createdAt:desc', page: 1 };

export function Pager({ p, setF, f }) {
  if (!p || p.pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn ghost" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button>
      <span>Page {p.page} of {p.pages}</span>
      <button className="btn ghost" disabled={f.page >= p.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button>
    </div>
  );
}
