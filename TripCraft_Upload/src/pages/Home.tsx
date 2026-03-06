import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks';
import { Button } from '../components';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { session, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-secondary">
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl font-bold text-white mb-6">TripCraft</h1>
        <p className="text-xl text-gray-300 mb-12">Create amazing travel itineraries powered by AI</p>
        <div className="flex gap-4 justify-center">
          {session ? (
            <Button onClick={() => navigate('/dashboard')} size="lg">
              Go to Dashboard
            </Button>
          ) : (
            <>
              <Button onClick={() => navigate('/auth')} size="lg">
                Sign In
              </Button>
              <Button onClick={() => navigate('/auth')} variant="outline" size="lg">
                Sign Up
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
