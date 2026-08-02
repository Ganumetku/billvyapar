import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return (
      <Navigate 
        to="/login" 
        state={{ 
          from: location.pathname, 
          message: 'Please sign in or register your free account to create invoices and manage your business.' 
        }} 
        replace 
      />
    );
  }

  return children;
}
