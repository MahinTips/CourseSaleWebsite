import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, isSuperAdminEmail } from '../context/AuthContext';
import PageLoader from './PageLoader';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { currentUser, userProfile, loading } = useAuth();

  if (loading) {
    return <PageLoader text="নিরাপত্তা যাচাই করা হচ্ছে..." />;
  }

  if (!currentUser && !userProfile) {
    // Unauthorized direct access -> Access Denied (keeps /mahinerp secret)
    return <Navigate to="/access-denied" replace />;
  }

  const role = (
    userProfile?.role ||
    (isSuperAdminEmail(currentUser?.email) ? 'super_admin' : 'client_admin')
  ).toLowerCase();

  const isAllowed =
    (role === 'super_admin' && !allowedRoles.includes('client_only')) ||
    allowedRoles.map((r) => r.toLowerCase()).includes(role);

  if (!isAllowed) {
    return <Navigate to="/access-denied" replace />;
  }

  return children;
};

export default ProtectedRoute;
