import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Search, Bell, MessageSquare, Moon, User, Menu, ChevronDown, ChevronLeft, ShieldAlert, Users, Building2, Briefcase, Users2, Plus, FileText, FileSpreadsheet, LayoutDashboard, File, UsersRound } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';

interface SidebarItem {
  title: string;
  to: string;
  iconClass: string;
  paths: number;
}

interface AppLayoutProps {
  sidebarItems: SidebarItem[];
  activeTab: string;
  role: string;
  profileFirstName?: string;
  profileLastName?: string;
}

export function AppLayout({ sidebarItems, activeTab, role, profileFirstName, profileLastName }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="d-flex flex-column flex-root app-root min-h-screen bg-page-bg text-text-dark text-[13px] font-sans antialiased" id="kt_app_root">
      <div className="app-page flex flex-col flex-1 min-h-screen" id="kt_app_page">
        {/* Header */}
        <div id="kt_app_header" className="app-header flex flex-col bg-header-bg">
          <div className="flex items-center justify-between w-full h-[60px] lg:h-[90px] px-4 lg:px-11">
            {/* Logo area */}
            <div className="app-header-logo flex items-center gap-2 lg:gap-4">
              {/* Mobile toggle */}
              <button
                className="flex lg:hidden items-center justify-center w-[35px] h-[35px] text-text-gray hover:text-text-dark rounded-lg hover:bg-input-solid transition-all"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Logo */}
              <Link to="/dashboard" className="app-sidebar-logo flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-success flex items-center justify-center text-white font-extrabold text-sm shadow-sm shrink-0">
                  V
                </div>
                <span className="font-bold text-text-dark font-display text-xl tracking-wide hidden sm:block">
                  Vardhman
                </span>
              </Link>

              {/* Sidebar toggle (desktop) */}
              <div
                id="kt_app_sidebar_toggle"
                className="app-sidebar-toggle hidden lg:flex items-center justify-center w-[35px] h-[35px] text-text-muted hover:text-text-dark cursor-pointer rounded-lg hover:bg-input-solid transition-all ml-2"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <i className="ki-duotone ki-exit-left text-xl">
                  <span className="path1"></span>
                  <span className="path2"></span>
                </i>
              </div>
            </div>

            {/* Navbar */}
            <div className="app-navbar flex items-center gap-1 lg:gap-2" id="kt_app_header_navbar">
              {/* Search */}
              <div className="hidden lg:flex items-center w-[300px] lg:w-[350px]">
                <div className="relative w-full">
                  <i className="ki-duotone ki-magnifier text-lg text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2">
                    <span className="path1"></span>
                    <span className="path2"></span>
                  </i>
                  <input
                    type="text"
                    placeholder="Search..."
                    className="block w-full rounded-lg bg-card-bg border border-border py-2 pl-9 pr-4 text-text-dark placeholder:text-text-muted text-xs shadow-sm focus:border-gray-400 focus:ring-0 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Notifications */}
              <button className="flex items-center justify-center w-[35px] h-[35px] text-text-gray hover:text-primary rounded-lg hover:bg-input-solid transition-all cursor-pointer">
                <Bell className="w-[18px] h-[18px]" />
              </button>
              <button className="flex items-center justify-center w-[35px] h-[35px] text-text-gray hover:text-primary rounded-lg hover:bg-input-solid transition-all cursor-pointer">
                <MessageSquare className="w-[18px] h-[18px]" />
              </button>
              <button className="flex items-center justify-center w-[35px] h-[35px] text-text-gray hover:text-primary rounded-lg hover:bg-input-solid transition-all cursor-pointer">
                <Moon className="w-[18px] h-[18px]" />
              </button>

              {/* User menu */}
              <div className="relative ml-2 lg:ml-3">
                <button
                  className="flex items-center justify-center w-[35px] h-[35px] lg:w-[40px] lg:h-[40px] rounded-lg bg-primary-light border border-primary/20 text-primary font-bold text-xs shadow-sm hover:bg-primary-light/80 transition-all cursor-pointer select-none"
                  onClick={() => setProfileOpen(!profileOpen)}
                >
                  {((profileFirstName?.charAt(0) || '') + (profileLastName?.charAt(0) || '')).toUpperCase() || <User className="w-4 h-4" />}
                </button>

                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-48 bg-card-bg border border-border-dashed rounded-xl shadow-lg py-2 z-40">
                      <div className="px-4 py-2 border-b border-border">
                        <p className="text-sm font-bold text-text-dark truncate font-display">{profileFirstName} {profileLastName}</p>
                      </div>
                      <Link to="/profile" onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-text-gray hover:bg-input-solid hover:text-text-dark"
                      >
                        <User className="w-4 h-4 text-text-muted" />
                        <span>My Profile</span>
                      </Link>
                      <button onClick={() => { setProfileOpen(false); /* handleLogout(); */ }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger-light font-semibold font-body cursor-pointer text-left">
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Wrapper: Sidebar + Content */}
        <div className="flex flex-1 overflow-hidden" id="kt_app_wrapper">
          <Sidebar
            items={sidebarItems}
            activeTab={activeTab}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            role={role}
          />

          {/* Main content */}
          <div className="app-main flex flex-col flex-1 min-w-0 overflow-y-auto" id="kt_app_main">
            <div className="flex flex-col flex-1 lg:rounded-tl-[12px] lg:border-l lg:border-t border-border shadow-sm overflow-hidden">
              {/* Toolbar / Page title */}
              <div className="app-toolbar flex items-center justify-between px-8 py-4 border-b border-border">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-text-muted font-semibold mb-1 font-body">
                    <span>Home</span>
                    <span>/</span>
                    <span className="text-text-gray capitalize">{activeTab.replace('-', ' ')}</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-text-dark font-display capitalize tracking-tight">
                    {activeTab.replace('-', ' ')}
                  </h2>
                </div>
              </div>

              {/* Content container */}
              <div id="kt_app_content" className="app-content bg-card-bg flex-1 flex flex-col p-8 overflow-y-auto">
                <Outlet />
              </div>

              <Footer />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}