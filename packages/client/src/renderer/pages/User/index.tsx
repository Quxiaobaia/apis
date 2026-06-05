/**
 * User layout - wraps profile and list pages
 * Migrated from yapi/client/containers/User/User.js
 */
import React from 'react';
import { Outlet } from 'react-router-dom';

const UserLayout: React.FC = () => {
  return (
    <div>
      <Outlet />
    </div>
  );
};

export default UserLayout;
