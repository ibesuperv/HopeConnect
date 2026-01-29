import React from 'react';
import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Profile } from './pages/Profile';
import { Layout } from './components/Layout';
import { ComingSoon } from './pages/ComingSoon';
import { Explore } from './pages/Explore';
import { MyOrganizations } from './pages/MyOrganizations';
import { OrganizationDetails } from './pages/OrganizationDetails';
import { PublicProfile } from './pages/PublicProfile';
import { ProjectDetails } from './pages/ProjectDetails';
import { TrackDonation } from './pages/TrackDonation';
import { Donations } from './pages/Donations';
import { Community } from './pages/Community';
import { DisbursementsPage } from './pages/DisbursementsPage';

// Protected Route Guard
const ProtectedRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
        </div>
    );
  }

  return isAuthenticated ? (
    <Layout>
      <Outlet />
    </Layout>
  ) : (
    <Navigate to="/login" replace />
  );
};

// Redirect to dashboard if already logged in
const PublicRoute = ({ children }: { children?: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          <Route path="/login" element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } />
          
          <Route path="/register" element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/my-organizations" element={<MyOrganizations />} />
            <Route path="/organization/:id" element={<OrganizationDetails />} />
            <Route path="/project/:id" element={<ProjectDetails />} />
            <Route path="/project/:id/disbursements" element={<DisbursementsPage />} />
            <Route path="/u/:id" element={<PublicProfile />} />
            <Route path="/track" element={<TrackDonation />} />
            <Route path="/community" element={<Community />} />
            <Route path="/donations" element={<Donations />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<ComingSoon title="Settings" />} />
          </Route>
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}

export default App;