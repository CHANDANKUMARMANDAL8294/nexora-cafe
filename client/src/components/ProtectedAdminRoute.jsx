import { Navigate, useLocation } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';
import { LoadingSpinner } from './LoadingSpinner';

export function ProtectedAdminRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAdmin();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying credentials..." />;
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/verify" replace />;
  }

  return children;
}
