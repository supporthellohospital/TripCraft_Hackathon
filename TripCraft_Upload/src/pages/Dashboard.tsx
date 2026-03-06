import React from 'react';
import { useAuth } from '../hooks';

export const Dashboard: React.FC = () => {
  const { session } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-4xl font-bold text-primary mb-8">My Trips</h1>
      {session ? (
        <p className="text-gray-600">Dashboard for {session.user.email}</p>
      ) : (
        <p className="text-gray-600">Please log in to view your trips</p>
      )}
    </div>
  );
};
