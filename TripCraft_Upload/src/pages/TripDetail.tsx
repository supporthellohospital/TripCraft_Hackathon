import React from 'react';
import { useParams } from 'react-router-dom';

export const TripDetail: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-4xl font-bold text-primary mb-8">Trip Details</h1>
      <p className="text-gray-600">Trip ID: {tripId}</p>
    </div>
  );
};
