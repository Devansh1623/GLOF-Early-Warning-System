import React from 'react';
import { useAuth } from '../utils/AuthContext';

/** Shown across the dashboard during a read-only demo session. */
export default function DemoBanner() {
  const { user, logout } = useAuth();
  if (!user?.demo) return null;

  return (
    <div className="demo-banner" role="status">
      <span><strong>Demo mode.</strong> You can explore everything here, but changes are turned off.</span>
      <button type="button" className="btn btn-outline" onClick={logout}>Exit demo</button>
    </div>
  );
}
