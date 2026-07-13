import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './components/Login';
import { AppLayout } from './components/layout/AppLayout';

// Modular Page Imports
import { Dashboard } from './pages/Dashboard';
import { Admins } from './pages/Admins';
import { Departments } from './pages/Departments';
import { Designations } from './pages/Designations';
import { Teams } from './pages/Teams';
import { Employees } from './pages/Employees';
import { Configurations } from './pages/Configurations';
import { Health } from './pages/Health';
import { Backups } from './pages/Backups';
import { Sessions } from './pages/Sessions';
import { DocumentList } from './pages/DocumentList';
import { DocumentUpload } from './pages/DocumentUpload';
import { DocumentDetails } from './pages/DocumentDetails';
import { DocumentReviewList } from './pages/DocumentReviewList';
import { DocumentReviewDetail } from './pages/DocumentReviewDetail';
import { Profile } from './pages/Profile';
import { Notifications } from './pages/Notifications';

// Helper to decode JWT payloads in pure JavaScript/TypeScript
const parseJwt = (token: string) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

function App() {
  const [accessToken, setAccessToken] = useState<string | null>(
    localStorage.getItem('vdis_access_token')
  );
  const [refreshToken, setRefreshToken] = useState<string | null>(
    localStorage.getItem('vdis_refresh_token')
  );
  const [userRole, setUserRole] = useState<string | null>(
    localStorage.getItem('vdis_user_role')
  );

  // Handle successful login
  const handleLoginSuccess = (access: string, refresh: string) => {
    const payload = parseJwt(access);
    const role = payload?.role || 'USER';

    setAccessToken(access);
    setRefreshToken(refresh);
    setUserRole(role);

    localStorage.setItem('vdis_access_token', access);
    localStorage.setItem('vdis_refresh_token', refresh);
    localStorage.setItem('vdis_user_role', role);
  };

  // Handle user logout
  const handleLogout = useCallback(() => {
    if (accessToken) {
      fetch('http://127.0.0.1:8000/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }).catch((err) => {
        console.error('Logout request failed:', err);
      });
    }

    setAccessToken(null);
    setRefreshToken(null);
    setUserRole(null);

    localStorage.removeItem('vdis_access_token');
    localStorage.removeItem('vdis_refresh_token');
    localStorage.removeItem('vdis_user_role');
  }, [accessToken]);

  // Handle background token refresh
  const refreshTokens = useCallback(async () => {
    if (!refreshToken) return;

    try {
      const response = await fetch('http://127.0.0.1:8000/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      const data = await response.json();

      if (response.ok) {
        handleLoginSuccess(data.access_token, data.refresh_token);
      } else {
        // If refresh fails (e.g. revoked), sign out the user
        handleLogout();
      }
    } catch (err) {
      console.error('Background token refresh failed:', err);
    }
  }, [refreshToken, handleLogout]);

  // Set up token refresh intervals and tab focus refreshes
  useEffect(() => {
    if (!accessToken) return;

    // Refresh every 10 minutes for active users
    const intervalId = setInterval(() => {
      refreshTokens();
    }, 10 * 60 * 1000);

    // Refresh immediately when user refocuses/returns to the tab
    const handleFocus = () => {
      refreshTokens();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [accessToken, refreshTokens]);

  // Helper to determine the default redirect path based on user role
  const getDefaultPath = (_role: string | null): string => {
    return '/dashboard';
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            accessToken ? (
              <Navigate to={getDefaultPath(userRole)} replace />
            ) : (
              <Login onLoginSuccess={handleLoginSuccess} />
            )
          }
        />
        
        {/* Modular Layout Routing */}
        <Route
          element={
            accessToken ? (
              <AppLayout role={userRole || 'USER'} token={accessToken || ''} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/dashboard" element={<Dashboard role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/admin/list" element={<Admins role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/admin/add" element={<Admins role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/admin/edit/:admin_id" element={<Admins role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/departments" element={<Departments role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/departments/add" element={<Departments role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/departments/edit/:id" element={<Departments role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/departments/manage/:id" element={<Departments role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/designations" element={<Designations role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/designations/add" element={<Designations role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/designations/edit/:id" element={<Designations role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/teams" element={<Teams role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/teams/add" element={<Teams role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/teams/edit/:id" element={<Teams role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/teams/manage/:id" element={<Teams role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/employees" element={<Employees role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/employees/add" element={<Employees role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/employees/edit/:id" element={<Employees role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/configurations" element={<Configurations role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/health" element={<Health role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/backups" element={<Backups role={userRole || 'USER'} token={accessToken || ''} />} />
          
          <Route path="/session/list" element={<Sessions role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/sessions" element={<Sessions role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/document/list" element={<DocumentList role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/document/upload" element={<DocumentUpload role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/document/details/:document_id" element={<DocumentDetails role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/document/review" element={<DocumentReviewList role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/document/review/detail/:document_id" element={<DocumentReviewDetail role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/profile" element={<Profile role={userRole || 'USER'} token={accessToken || ''} />} />
          <Route path="/notifications" element={<Notifications role={userRole || 'USER'} token={accessToken || ''} />} />
        </Route>

        <Route
          path="/"
          element={
            <Navigate to={accessToken ? getDefaultPath(userRole) : '/login'} replace />
          }
        />
        <Route
          path="*"
          element={
            <Navigate to={accessToken ? getDefaultPath(userRole) : '/login'} replace />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
