/**
 * Dashboard page - Redirect to /group (YApi style uses group page as homepage)
 */
import React from 'react';
import { Navigate } from 'react-router-dom';

const DashboardPage: React.FC = () => {
  return <Navigate to="/group" replace />;
};

export default DashboardPage;
