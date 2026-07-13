import { Link } from 'react-router-dom';
import { Menu, UserCircle, LogOut, Bell } from 'lucide-react';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  profileFirstName: string;
  profileLastName: string;
  profileDropdownOpen: boolean;
  setProfileDropdownOpen: (open: boolean) => void;
  onLogout: () => void;
}

export function Header({
  sidebarOpen,
  setSidebarOpen,
  profileFirstName,
  profileLastName,
  profileDropdownOpen,
  setProfileDropdownOpen,
  onLogout,
}: HeaderProps) {
  return (
    <div id="kt_app_header" className="app-header d-flex flex-column flex-stack" style={{ backgroundColor: '#F8F2EC', '--bs-app-header-height': '68px' } as React.CSSProperties}>
      <div className="d-flex align-items-center flex-stack flex-grow-1">
        <div className="app-header-logo d-flex align-items-center flex-stack px-lg-11" id="kt_app_header_logo">
          {/* Mobile toggle */}
          <div
            className="flex lg:hidden items-center justify-center w-[35px] h-[35px] text-text-gray hover:text-text-dark rounded-lg hover:bg-input-solid transition-all cursor-pointer ml-3 mr-2"
            id="kt_app_sidebar_mobile_toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu className="w-5 h-5" />
          </div>

          {/* Logo */}
          <Link to="/dashboard" className="app-sidebar-logo flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center text-white font-extrabold text-sm shadow-sm shrink-0">
              V
            </div>
            <span className="font-bold text-text-dark font-display text-xl tracking-wide">
              Vardhman
            </span>
          </Link>

          {/* Sidebar toggle (Desktop) */}
          <div
            id="custom_app_sidebar_toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="app-sidebar-toggle btn btn-sm btn-icon btn-color-warning me-n2 d-none d-lg-flex cursor-pointer"
          >
            <i className={`ki-duotone ki-exit-left fs-2x transition-transform duration-300 ${sidebarOpen ? '' : 'rotate-180'}`}>
              <span className="path1"></span>
              <span className="path2"></span>
            </i>
          </div>
        </div>

        {/* Navbar */}
        <div className="app-navbar flex-grow-1 justify-content-end" id="kt_app_header_navbar">
          <div className="app-navbar-item ml-3 mr-4 lg:ml-4 lg:mr-6 flex items-center relative">
            <div
              className="cursor-pointer flex items-center justify-center w-[35px] h-[35px] lg:w-[40px] lg:h-[40px] rounded-md bg-primary-light border border-primary-light text-primary font-bold text-sm shadow-sm hover:brightness-95 transition-all select-none"
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            >
              {((profileFirstName?.charAt(0) || '') + (profileLastName?.charAt(0) || '')).toUpperCase() || 'US'}
            </div>

            {profileDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setProfileDropdownOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-border-dashed rounded-xl shadow-lg py-2 z-40">
                  <div className="px-4 py-2 border-b border-border">
                    <p className="text-sm font-bold text-text-dark truncate font-display">
                      {profileFirstName} {profileLastName}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-text-gray hover:bg-input-solid hover:text-text-dark font-body"
                  >
                    <UserCircle className="w-4 h-4 text-text-muted" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    to="/notifications"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-text-gray hover:bg-input-solid hover:text-text-dark font-body"
                  >
                    <Bell className="w-4 h-4 text-text-muted" />
                    <span>My Notifications</span>
                  </Link>
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger-light text-left cursor-pointer font-semibold font-body"
                  >
                    <LogOut className="w-4 h-4 text-danger" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="app-header-separator"></div>
    </div>
  );
}
