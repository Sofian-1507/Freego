import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { State } from './ui';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Wait for the startup check, or a refresh would bounce a logged-in user to /login
  if (loading) return <State>Loading…</State>;

  // Remember where they wanted to go, so login can send them back
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return <Outlet />; // the matching child route
}
