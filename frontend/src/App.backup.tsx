import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';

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
        
        <Route
          path="/admin/list"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/admin/add"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/admin/edit/:admin_id"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/:tab"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/session/list"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/sessionss"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/:tab/edit/:id"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/:tab/manage/:id"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/:tab/add"
          element={
            accessToken ? (
              <Dashboard role={userRole || 'USER'} token={accessToken} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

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
