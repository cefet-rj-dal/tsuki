import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import './index.css';
import LandingPage from './pages/landing-page/LandingPage';
import SignUp from './pages/sign-up/SignUp';
import SignIn from './pages/sign-in/SignIn';
import { NotificationProvider } from './utils/NotificationContext';
import Homepage from './pages/homepage/Homepage';
import UserProfile from './pages/user-profile/UserProfile';
import ProtectedRoute from './utils/protectedRoute';
import useAuthStore from './zustand/auth/auth';
import MatchHistoryPage from './pages/match-history/MatchHistoryPage';
import PlayWithoutAccount from './pages/play-without-account/PlayWithoutAccount';
import GamePage from './pages/game-page/GamePage';
import AdminDashboard from './pages/admin-dashboard/AdminDashboard';
import TutorialProvider from './components/tutorial/TutorialProvider';
import './responsive.css';
import './game/page/BoardSizing.css';

const TutorialShell = ({ children, user, ready }) => {
  const { pathname } = useLocation();
  return <TutorialProvider user={user} ready={ready} pathname={pathname}>{children}</TutorialProvider>;
};

const App = () => {
  const checkAuth = useAuthStore((state) => state.checkAuth);
  const user = useAuthStore((state) => state.user);
  const authStatus = useAuthStore((state) => state.authStatus);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter basename={process.env.REACT_APP_BASE_PATH || '/'}>
      <TutorialShell user={user} ready={authStatus === 'anonymous' || authStatus === 'authenticated'}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/play-without-account" element={<PlayWithoutAccount />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute allowedRoles={['USER']}>
              <Homepage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/perfil"
          element={
            <ProtectedRoute allowedRoles={['USER']}>
              <UserProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/play"
          element={
            <ProtectedRoute allowedRoles={['USER']}>
              <GamePage />
            </ProtectedRoute>
          }
        />
        <Route path="/play-guest" element={<GamePage />} />
        <Route
          path="/match-history"
          element={
            <ProtectedRoute allowedRoles={['USER']}>
              <MatchHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
      </TutorialShell>
    </BrowserRouter>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <NotificationProvider>
    <React.StrictMode>
      <App />
    </React.StrictMode>
  </NotificationProvider>
);


