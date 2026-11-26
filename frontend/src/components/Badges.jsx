export const label = (s) => s.replace(/_/g, ' ');
export const Status = ({ value }) => <span className={`pill s-${value}`}>{label(value)}</span>;
export const Priority = ({ value }) => <span className={`prio p-${value}`}>{label(value)}</span>;
export const when = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
