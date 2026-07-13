import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';

interface AppLayoutProps {
  role: string;
  token: string;
  onLogout: () => void;
}

export function AppLayout({ role, token, onLogout }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [profileFirstName, setProfileFirstName] = useState('');
  const [profileLastName, setProfileLastName] = useState('');
  const location = useLocation();

  // Determine active tab based on route path
  let activeTab = 'dashboard';
  const path = location.pathname;
  if (path === '/admin/list' || path === '/admin/add' || path.startsWith('/admin/edit/')) activeTab = 'admin-list';
  else if (path === '/profile') activeTab = 'profile';
  else if (path === '/dashboard') activeTab = 'dashboard';
  else if (path.startsWith('/departments')) activeTab = 'departments';
  else if (path.startsWith('/designations')) activeTab = 'designations';
  else if (path.startsWith('/teams')) activeTab = 'teams';
  else if (path.startsWith('/employees')) activeTab = 'employees';
  else if (path === '/session/list' || path === '/sessions') activeTab = 'sessions';
  else if (path === '/health') activeTab = 'health';
  else if (path === '/backups') activeTab = 'backups';
  else if (path.startsWith('/document')) {
    if (path.startsWith('/document/review')) {
      activeTab = 'reviews';
    } else {
      activeTab = 'documents';
    }
  }

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (sidebarOpen) {
      document.body.removeAttribute('data-kt-app-sidebar-minimize');
    } else {
      document.body.setAttribute('data-kt-app-sidebar-minimize', 'on');
    }
  }, [sidebarOpen]);

  // Fetch logged-in user details
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8000/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setProfileFirstName(data.first_name || '');
          setProfileLastName(data.last_name || '');
        }
      } catch (err) {
        console.error('Failed to fetch profile info in AppLayout:', err);
      }
    };

    if (token) {
      fetchProfile();
    }
  }, [token]);

  return (
    <div className="d-flex flex-column flex-root app-root min-h-screen" id="kt_app_root" style={{ backgroundColor: '#F8F2EC' }}>
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity duration-300"
        />
      )}

      <div className="app-page d-flex flex-column flex-column-fluid" id="kt_app_page">
        {/* Header Component */}
        <Header
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          profileFirstName={profileFirstName}
          profileLastName={profileLastName}
          profileDropdownOpen={profileDropdownOpen}
          setProfileDropdownOpen={setProfileDropdownOpen}
          onLogout={onLogout}
        />

        {/* Wrapper */}
        <div className="app-wrapper flex flex-col flex-auto lg:flex-row" id="kt_app_wrapper">
          {/* Sidebar Component */}
          <Sidebar
            sidebarOpen={sidebarOpen}
            role={role}
            activeTab={activeTab}
          />

          {/* Main Content Area */}
          <div className="app-main d-flex flex-column flex-row-fluid min-w-0" id="kt_app_main">
            <div className="d-flex flex-column flex-column-fluid">
              {/* Toolbar / Breadcrumb area */}
              <div id="kt_app_toolbar" className="app-toolbar py-3">
                <div className="app-container container-fluid d-flex align-items-stretch">
                  <div className="app-toolbar-wrapper d-flex flex-stack flex-wrap gap-4 w-100">
                    <div className="page-title d-flex flex-column gap-1 me-3 mb-2">
                      <ul className="breadcrumb breadcrumb-separatorless fw-semibold mb-6">
                        <li className="breadcrumb-item text-gray-700 fw-bold lh-1">
                          <i className="ki-duotone ki-home fs-3 text-gray-400 me-n1"></i>
                        </li>
                        <li className="breadcrumb-item">
                          <i className="ki-duotone ki-right fs-4 text-gray-700 mx-n1"></i>
                        </li>
                        <li className="breadcrumb-item text-gray-700 capitalize">{activeTab.replace('-', ' ')}</li>
                      </ul>
                      <h1 className="page-heading d-flex flex-column justify-content-center text-dark fw-bolder fs-1 lh-0 capitalize">
                        {activeTab.replace('-', ' ')}
                      </h1>
                    </div>
                  </div>
                </div>
              </div>

              {/* Content container */}
              <div id="kt_app_content" className="app-content flex-column-fluid">
                <div className="app-container container-fluid px-8">
                  <Outlet />
                </div>
              </div>
            </div>

            {/* Footer Component */}
            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}
