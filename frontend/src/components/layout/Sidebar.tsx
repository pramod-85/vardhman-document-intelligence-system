import React from 'react';
import { Link } from 'react-router-dom';

interface SidebarMenuItemProps {
  title: string;
  to: string;
  iconClass: string;
  paths: number;
  isActive: boolean;
}

const SidebarMenuItem: React.FC<SidebarMenuItemProps> = ({ title, to, iconClass, paths, isActive }) => {
  return (
    <div className={`menu-item ${isActive ? 'here show' : ''}`}>
      <Link className={`menu-link ${isActive ? 'active' : ''}`} to={to}>
        <span className="menu-icon">
          <i className={`ki-duotone ${iconClass} fs-1`}>
            {Array.from({ length: paths }).map((_, i) => (
              <span key={i} className={`path${i + 1}`}></span>
            ))}
          </i>
        </span>
        <span className="menu-title font-sans font-medium">{title}</span>
      </Link>
    </div>
  );
};

interface SidebarProps {
  sidebarOpen: boolean;
  role: string;
  activeTab: string;
}

export function Sidebar({ sidebarOpen, role, activeTab }: SidebarProps) {
  return (
    <div
      id="custom_app_sidebar"
      className={`app-sidebar !flex flex-col transition-all duration-300 ease-in-out fixed lg:static inset-y-0 left-0 z-50 bg-page-bg shrink-0 overflow-y-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      style={{ width: sidebarOpen ? '200px' : '90px', minWidth: sidebarOpen ? '200px' : '90px' }}
    >
      {/* Main Sidebar Navigation */}
      <div className="flex flex-col justify-between h-full hover-scroll-overlay-y my-2" id="kt_app_sidebar_main">
        <div id="#kt_app_sidebar_menu" className="flex-1 menu menu-sub-indention menu-column menu-rounded menu-active-bg mb-7 p-4 space-y-1">
          {role === 'SUPER_ADMIN' && (
            <>
              <SidebarMenuItem title="Dashboard" to="/dashboard" iconClass="ki-element-11" paths={4} isActive={activeTab === 'dashboard'} />
              <SidebarMenuItem title="Admins" to="/admin/list" iconClass="ki-profile-user" paths={4} isActive={['admin-list', 'admin-add', 'admin-edit'].includes(activeTab)} />
              <SidebarMenuItem title="Departments" to="/departments" iconClass="ki-bank" paths={2} isActive={activeTab === 'departments'} />
              <SidebarMenuItem title="Designations" to="/designations" iconClass="ki-briefcase" paths={2} isActive={activeTab === 'designations'} />
              <SidebarMenuItem title="Teams" to="/teams" iconClass="ki-people" paths={5} isActive={activeTab === 'teams'} />
              <SidebarMenuItem title="Employees" to="/employees" iconClass="ki-user" paths={2} isActive={activeTab === 'employees'} />
              <SidebarMenuItem title="Configurations" to="/configurations" iconClass="ki-setting-2" paths={2} isActive={activeTab === 'configurations'} />
            </>
          )}

          {role === 'SYSTEM_ADMIN' && (
            <>
              <SidebarMenuItem title="Dashboard" to="/dashboard" iconClass="ki-element-11" paths={4} isActive={activeTab === 'dashboard'} />
              <SidebarMenuItem title="Departments" to="/departments" iconClass="ki-bank" paths={2} isActive={activeTab === 'departments'} />
              <SidebarMenuItem title="Designations" to="/designations" iconClass="ki-briefcase" paths={2} isActive={activeTab === 'designations'} />
              <SidebarMenuItem title="Teams" to="/teams" iconClass="ki-people" paths={5} isActive={activeTab === 'teams'} />
              <SidebarMenuItem title="Employees" to="/employees" iconClass="ki-user" paths={2} isActive={activeTab === 'employees'} />
              <SidebarMenuItem title="System Health" to="/health" iconClass="ki-heart" paths={2} isActive={activeTab === 'health'} />
              <SidebarMenuItem title="Backup & Restore" to="/backups" iconClass="ki-shield-tick" paths={2} isActive={activeTab === 'backups'} />
              <SidebarMenuItem title="Configurations" to="/configurations" iconClass="ki-setting-2" paths={2} isActive={activeTab === 'configurations'} />
            </>
          )}

          {role === 'ORG_ADMIN' && (
            <>
              <SidebarMenuItem title="Dashboard" to="/dashboard" iconClass="ki-element-11" paths={4} isActive={activeTab === 'dashboard'} />
              <SidebarMenuItem title="Departments" to="/departments" iconClass="ki-bank" paths={2} isActive={activeTab === 'departments'} />
              <SidebarMenuItem title="Designations" to="/designations" iconClass="ki-briefcase" paths={2} isActive={activeTab === 'designations'} />
              <SidebarMenuItem title="Teams" to="/teams" iconClass="ki-people" paths={5} isActive={activeTab === 'teams'} />
              <SidebarMenuItem title="Employees" to="/employees" iconClass="ki-user" paths={2} isActive={activeTab === 'employees'} />
            </>
          )}

          {role === 'USER' && (
            <>
              <SidebarMenuItem title="Dashboard" to="/dashboard" iconClass="ki-element-11" paths={4} isActive={activeTab === 'dashboard'} />
            </>
          )}
          {/* Shared Links */}
          <SidebarMenuItem title="Documents" to="/document/list" iconClass="ki-file" paths={2} isActive={activeTab === 'documents'} />
          <SidebarMenuItem title="AI Chat" to="/session/list" iconClass="ki-messages" paths={5} isActive={activeTab === 'sessions'} />
        </div>
      </div>
    </div>
  );
}
