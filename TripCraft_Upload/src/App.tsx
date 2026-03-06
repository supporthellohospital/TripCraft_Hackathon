import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute, ToastContainer } from './components';
import { ToastProvider } from './contexts/ToastContext';
import {
  LandingPage,
  LoginPage,
  SignupPage,
  DashboardPage,
  TripPage,
  PublicTripPage,
} from './pages';
import { WifiOff } from 'lucide-react';

function App() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <ToastProvider>
      {isOffline && (
        <div className="fixed top-0 inset-x-0 z-[100] bg-rose-600 text-white py-3 px-4 flex items-center justify-center gap-3 animate-in slide-in-from-top duration-300">
          <WifiOff className="w-5 h-5 animate-pulse" />
          <span className="text-sm font-black uppercase tracking-wider">You appear to be offline — sync will resume when reconnected</span>
        </div>
      )}
      <BrowserRouter>
        <ToastContainer />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trip/:id"
            element={
              <ProtectedRoute>
                <TripPage />
              </ProtectedRoute>
            }
          />
          <Route path="/trip/:token/share" element={<PublicTripPage />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
