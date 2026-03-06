import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Calendar, MapPin, Sparkles } from 'lucide-react';
import { Button } from '../components';
import { useAuth } from '../hooks';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-secondary to-accent">
      <nav className="px-8 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2 text-white">
          <Plane className="w-8 h-8" />
          <span className="text-2xl font-bold">TripCraft</span>
        </div>
        <div className="flex gap-4">
          {session ? (
            <Button onClick={() => navigate('/dashboard')} variant="primary">
              Dashboard
            </Button>
          ) : (
            <>
              <Button onClick={() => navigate('/login')} variant="outline">
                Log In
              </Button>
              <Button onClick={() => navigate('/signup')} variant="primary">
                Sign Up
              </Button>
            </>
          )}
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-8 py-20 text-center">
        <div className="mb-8">
          <h1 className="text-6xl font-bold text-white mb-6 leading-tight">
            Plan Your Perfect Trip
            <br />
            <span className="text-cta">With AI</span>
          </h1>
          <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto">
            Create detailed travel itineraries in minutes. TripCraft uses AI to craft personalized
            day-by-day plans tailored to your interests and budget.
          </p>
          <Button onClick={() => navigate('/signup')} size="lg" className="text-lg px-8 py-4">
            Get Started Free
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-8 text-white">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-cta" />
            <h3 className="text-xl font-semibold mb-3">AI-Powered Planning</h3>
            <p className="text-gray-300">
              Generate personalized itineraries based on your preferences, budget, and travel style.
            </p>
          </div>
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-8 text-white">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-cta" />
            <h3 className="text-xl font-semibold mb-3">Day-by-Day Plans</h3>
            <p className="text-gray-300">
              Organize activities, reservations, and logistics in one beautiful timeline.
            </p>
          </div>
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-8 text-white">
            <MapPin className="w-12 h-12 mx-auto mb-4 text-cta" />
            <h3 className="text-xl font-semibold mb-3">Share & Collaborate</h3>
            <p className="text-gray-300">
              Share your itinerary with travel companions and access it anywhere, anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
