import { Routes, Route, Navigate, Link, NavLink } from 'react-router-dom';
import { useAuth } from './auth';
import Login from './pages/Login';
import MyTickets from './pages/MyTickets';
import TicketDetail from './pages/TicketDetail';
import AdminDashboard from './pages/AdminDashboard';
import Bell from './components/Bell';

function Shell({ children }) {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="top">
        <Link to="/" className="brand">Helpdesk</Link>
        <nav>
          <NavLink to="/tickets">My tickets</NavLink>
          {user.role === 'admin' && <NavLink to="/admin">All tickets</NavLink>}
        </nav>
        <div className="top-right">
          <Bell />
          <span className="who">{user.name} <em>{user.role}</em></span>
          <button className="btn ghost" onClick={logout}>Sign out</button>
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}

function Private({ children, admin }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/tickets" replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/tickets'} replace /> : <Login />} />
      <Route path="/tickets" element={<Private><MyTickets /></Private>} />
      <Route path="/tickets/:id" element={<Private><TicketDetail /></Private>} />
      <Route path="/admin" element={<Private admin><AdminDashboard /></Private>} />
      <Route path="*" element={<Navigate to="/tickets" replace />} />
    </Routes>
  );
}
