import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ children }) {
  const { user, needsAccountTypeSelection, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent-red"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (needsAccountTypeSelection && location.pathname !== "/select-account-type") {
    return <Navigate to="/select-account-type" replace />;
  }

  return children;
}

export function StationRoute({ children }) {
  const { user, userDoc, needsAccountTypeSelection, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent-red"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (needsAccountTypeSelection) {
    return <Navigate to="/select-account-type" replace />;
  }

  if (userDoc?.accountType !== "station") {
    return <Navigate to="/opportunities" replace />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { user, needsAccountTypeSelection, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent-red"></div>
      </div>
    );
  }

  if (user) {
    if (needsAccountTypeSelection) {
      return <Navigate to="/select-account-type" replace />;
    }
    return <Navigate to="/opportunities" replace />;
  }

  return children;
}
