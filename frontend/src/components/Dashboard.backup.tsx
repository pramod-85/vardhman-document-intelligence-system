import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link, useSearchParams } from 'react-router-dom';
import {
  Users, Settings, ShieldAlert, HeartPulse, UserPlus, LogOut,
  Menu, Database, MessageSquare, AlertCircle, CheckCircle2, UserCircle, FileText,
  Building2, Briefcase, Users2, ChevronDown, Plus, Search
} from 'lucide-react';
import { validateDepartmentHeadAssignment, validateTeamLeadAssignment } from '../utils/validation';
import { ErrorBoundary } from './ErrorBoundary';

interface DashboardProps {
  role: string;
  token: string;
  onLogout: () => void;
}

interface AdminUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  is_active: boolean;
  department_id?: number | null;
  designation_id?: number | null;
}

interface ActionItem {
  label: string;
  onClick?: () => void;
  to?: string;
  icon?: React.ReactNode;
}

const ActionSplitButton: React.FC<{ actions: ActionItem[] }> = ({ actions }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (actions.length === 0) return null;
  
  if (actions.length === 1) {
    const act = actions[0];
    if (act.to) {
      return (
        <Link
          to={act.to}
          className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded text-xs transition-all inline-block select-none"
        >
          {act.label}
        </Link>
      );
    }
    return (
      <button
        onClick={act.onClick}
        className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded text-xs transition-all inline-block select-none cursor-pointer"
      >
        {act.label}
      </button>
    );
  }

  const primary = actions[0];
  const secondary = actions.slice(1);

  return (
    <div className={`relative inline-flex items-stretch font-sans text-xs ${isOpen ? 'z-50' : 'z-10'}`} ref={dropdownRef}>
      {/* Primary Action Button */}
      {primary.to ? (
        <Link
          to={primary.to}
          className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded-l border-r border-primary/60 transition-all inline-flex items-center select-none"
        >
          {primary.label}
        </Link>
      ) : (
        <button
          onClick={primary.onClick}
          className="bg-primary hover:bg-primary-hover text-white font-semibold px-3 py-1.5 rounded-l border-r border-primary/60 transition-all inline-flex items-center cursor-pointer"
        >
          {primary.label}
        </button>
      )}

      {/* Dropdown Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-primary hover:bg-primary-hover text-white px-2 py-1.5 rounded-r transition-all inline-flex items-center justify-center cursor-pointer"
      >
        <ChevronDown className={`w-3.5 h-3.5 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`} />
      </button>

      {/* Floating Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-40 bg-card-bg border border-border rounded-lg shadow-xl py-1 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          {secondary.map((act, idx) => {
            if (act.to) {
              return (
                <Link
                  key={idx}
                  to={act.to}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-text-muted hover:bg-input-solid hover:text-text-dark transition-all text-left w-full block"
                >
                  {act.icon}
                  <span>{act.label}</span>
                </Link>
              );
            }
            return (
              <button
                key={idx}
                onClick={() => {
                  if (act.onClick) act.onClick();
                  setIsOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-text-muted hover:bg-input-solid hover:text-text-dark transition-all text-left w-full cursor-pointer"
              >
                {act.icon}
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
}

const ReusablePagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage
}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const maxVisiblePages = isMobile ? 3 : 5;
  const showFirstLast = totalPages > maxVisiblePages;

  // Calculate the window of numbered pages to show
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = startPage + maxVisiblePages - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  const pages: number[] = [];
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  const startItemIdx = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItemIdx = Math.min(totalItems, currentPage * itemsPerPage);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border pt-4 text-sm text-text-muted font-sans gap-4 w-full">
      <span>
        Showing {startItemIdx} to {endItemIdx} of {totalItems} entries
      </span>
      <div className="flex items-center gap-1.5 select-none text-xs animate-in fade-in duration-200">
        {/* First Page Button */}
        {showFirstLast && (
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(1)}
            className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
            title="First Page"
          >
            |&lt;
          </button>
        )}

        {/* Previous Page Button */}
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2.5 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
          title="Previous Page"
        >
          &lt;
        </button>

        {/* Numbered Page Buttons */}
        {pages.map((p) => {
          const isCurrent = p === currentPage;
          return isCurrent ? (
            <span
              key={p}
              className="bg-primary border border-primary text-text-dark font-bold px-3 py-1.5 rounded select-none cursor-default"
            >
              {p}
            </span>
          ) : (
            <button
              type="button"
              key={p}
              onClick={() => onPageChange(p)}
              className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-3 py-1.5 rounded transition-all cursor-pointer font-semibold"
            >
              {p}
            </button>
          );
        })}

        {/* Next Page Button */}
        <button
          type="button"
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => onPageChange(currentPage + 1)}
          className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2.5 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
          title="Next Page"
        >
          &gt;
        </button>

        {/* Last Page Button */}
        {showFirstLast && (
          <button
            type="button"
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => onPageChange(totalPages)}
            className="bg-card-bg border border-border hover:border-primary hover:text-text-dark px-2 py-1.5 rounded disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-text-muted transition-all cursor-pointer font-semibold"
            title="Last Page"
          >
            &gt;|
          </button>
        )}
      </div>
    </div>
  );
};

const SidebarMenuItem: React.FC<{
  title: string;
  to: string;
  iconClass: string;
  paths: number;
  isActive: boolean;
}> = ({ title, to, iconClass, paths, isActive }) => {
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

export const Dashboard: React.FC<DashboardProps> = ({ role, token, onLogout }) => {
  const { tab, admin_id, id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [searchParams, setSearchParams] = useSearchParams();

  let activeTab = tab || '';
  if (location.pathname === '/admin/list') activeTab = 'admin-list';
  else if (location.pathname === '/admin/add') activeTab = 'admin-add';
  else if (location.pathname.startsWith('/admin/edit/')) activeTab = 'admin-edit';
  else if (location.pathname === '/profile') activeTab = 'profile';
  else if (location.pathname === '/dashboard') activeTab = 'dashboard';
  else if (location.pathname.startsWith('/departments')) activeTab = 'departments';
  else if (location.pathname.startsWith('/designations')) activeTab = 'designations';
  else if (location.pathname.startsWith('/teams')) activeTab = 'teams';
  else if (location.pathname.startsWith('/employees')) activeTab = 'employees';
  else if (location.pathname === '/sessionss' || location.pathname === '/session/list' || location.pathname === '/sessions') activeTab = 'sessions';

  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [sessionSearchText, setSessionSearchText] = useState('');
  const hardcodedSessions = [
    { id: 1, title: 'Quarterly Project Analysis', description: 'Reviewing capstone project deliverables and timeline charts.', date: '2026-07-08T10:30:00Z', duration: '45m' },
    { id: 2, title: 'Database Optimization Discussion', description: 'Exploring SQLite index strategies for relational tables and schema migration.', date: '2026-07-07T14:15:00Z', duration: '30m' },
    { id: 3, title: 'UI Layout Feedback', description: 'Polishing CSS styling, mobile responsive layouts, and split action buttons.', date: '2026-07-06T09:00:00Z', duration: '1h 15m' },
    { id: 4, title: 'API Endpoints Security Audit', description: 'Evaluating role-based authorization headers and input verification rules.', date: '2026-07-05T16:45:00Z', duration: '50m' },
    { id: 5, title: 'Authentication Setup Support', description: 'Troubleshooting offline token generation and active session management.', date: '2026-07-04T11:20:00Z', duration: '25m' },
  ];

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

  // Helper to resolve user properties (searches standard employees, admins, and managers)
  const getUserObj = (userId: number) => {
    const emp = employees.find(x => x.id === userId);
    if (emp) return emp;
    const adm = admins.find(x => x.id === userId);
    if (adm) return adm;
    const m = managers.find(x => x.id === userId);
    if (m) return m;
    return null;
  };

  const resolveUserName = (userId: number) => {
    const u = getUserObj(userId);
    return u ? `${u.first_name} ${u.last_name}` : `User ID: ${userId}`;
  };

  const resolveUserEmail = (userId: number) => {
    const u = getUserObj(userId);
    return u ? u.email : '';
  };

  const resolveUserDeptName = (userId: number) => {
    const u = getUserObj(userId);
    if (!u || !u.department_id) return 'No Department';
    const dept = departments.find(d => d.id === u.department_id);
    return dept ? dept.name : 'Unknown';
  };

  // Super Admin state variables
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminRole, setAdminRole] = useState('ORG_ADMIN');
  const [adminDept, setAdminDept] = useState('');
  const [adminDesig, setAdminDesig] = useState('');
  const [adminManager, setAdminManager] = useState('');
  const [createMsg, setCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Super Admin Search Filters
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Input states for filters (only applied when Search button is clicked)
  const [searchInput, setSearchInput] = useState('');
  const [roleInput, setRoleInput] = useState('ALL');

  // Super Admin Edit states
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editRole, setEditRole] = useState('ORG_ADMIN');
  const [editDept, setEditDept] = useState('');
  const [editDesig, setEditDesig] = useState('');
  const [editManager, setEditManager] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editPassword, setEditPassword] = useState('');
  const [editMsg, setEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Loaded metadata options lists
  const [departments, setDepartments] = useState<{ id: number, name: string }[]>([]);
  const [designations, setDesignations] = useState<{ id: number, name: string }[]>([]);
  const [managers, setManagers] = useState<AdminUser[]>([]);

  // Super Admin Configuration states
  const [maxUploadSize, setMaxUploadSize] = useState('100');
  const [minApprovers, setMinApprovers] = useState('2');
  const [maxApprovers, setMaxApprovers] = useState('5');
  const [escalationDays, setEscalationDays] = useState('14');
  const [autoEscalationDays, setAutoEscalationDays] = useState('21');
  const [configSaveMsg, setConfigSaveMsg] = useState<{ type: 'success' | 'error', texts: string[] } | null>(null);

  // Heuristics and Notifications states
  const [subConfigTab, setSubConfigTab] = useState<'thresholds' | 'heuristics' | 'alerts'>('thresholds');
  const [heuristicRules, setHeuristicRules] = useState<any[]>([]);
  const [newRuleType, setNewRuleType] = useState('KEYWORD');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [ruleMsg, setRuleMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Documents and Approvals states
  const [activeDocumentTab, setActiveDocumentTab] = useState<'my-docs' | 'upload' | 'pending-reviews'>('my-docs');
  const [userDocuments, setUserDocuments] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [allApprovers, setAllApprovers] = useState<any[]>([]);
  const [selectedApprovers, setSelectedApprovers] = useState<number[]>([]);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [uploadMsg, setUploadMsg] = useState<{ type: 'success' | 'error' | 'warning', text: string, data?: any } | null>(null);
  const [searchDocQuery, setSearchDocQuery] = useState('');
  const [filterDocStatus, setFilterDocStatus] = useState('ALL');
  const [rejectionReasonCode, setRejectionReasonCode] = useState('PROHIBITED_CONTENT');
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [reviewingDocId, setReviewingDocId] = useState<number | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);

  // System Admin health state variables
  const [health, setHealth] = useState<any>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  // Logged-in user profile states
  const [profileFirstName, setProfileFirstName] = useState('');
  const [profileLastName, setProfileLastName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Employee management state variables
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeSubView, setEmployeeSubView] = useState<'list' | 'add' | 'edit'>('list');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);

  // Employee creation form inputs
  const [empFirstName, setEmpFirstName] = useState('');
  const [empLastName, setEmpLastName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empPassword, setEmpPassword] = useState('');
  const [empDeptId, setEmpDeptId] = useState('');
  const [empDesigId, setEmpDesigId] = useState('');
  const [empManagerId, setEmpManagerId] = useState('');
  const [empCreateMsg, setEmpCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Employee edit form inputs
  const [empEditFirstName, setEmpEditFirstName] = useState('');
  const [empEditLastName, setEmpEditLastName] = useState('');
  const [empEditDeptId, setEmpEditDeptId] = useState('');
  const [empEditDesigId, setEmpEditDesigId] = useState('');
  const [empEditManagerId, setEmpEditManagerId] = useState('');
  const [empEditActive, setEmpEditActive] = useState(true);
  const [empEditPassword, setEmpEditPassword] = useState('');
  const [empEditMsg, setEmpEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Employee table search filters
  const [empSearchInput, setEmpSearchInput] = useState('');
  const [empSearchText, setEmpSearchText] = useState('');
  const [empDeptInput, setEmpDeptInput] = useState('ALL');
  const [empDeptFilter, setEmpDeptFilter] = useState('ALL');
  const [empDesigInput, setEmpDesigInput] = useState('ALL');
  const [empDesigFilter, setEmpDesigFilter] = useState('ALL');

  // Department console state variables
  const [deptSubView, setDeptSubView] = useState<'list' | 'add' | 'edit' | 'manage'>('list');
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptEditName, setDeptEditName] = useState('');
  const [deptEditActive, setDeptEditActive] = useState(true);
  const [deptCreateMsg, setDeptCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [deptEditMsg, setDeptEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [deptSearchInput, setDeptSearchInput] = useState('');
  const [deptSearchText, setDeptSearchText] = useState('');

  // Department heads state variables
  const [deptHeads, setDeptHeads] = useState<{ id: number, department_id: number, user_id: number, type: string, is_active: boolean }[]>([]);
  const [headAssignUserId, setHeadAssignUserId] = useState<string>('');
  const [headAssignType, setHeadAssignType] = useState<string>('MAIN');
  const [headAssignMsg, setHeadAssignMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [headSwitchUserId, setHeadSwitchUserId] = useState<string>('');

  // Designation console state variables
  const [desigSubView, setDesigSubView] = useState<'list' | 'add' | 'edit'>('list');
  const [selectedDesigId, setSelectedDesigId] = useState<number | null>(null);
  const [desigName, setDesigName] = useState('');
  const [desigEditName, setDesigEditName] = useState('');
  const [desigEditActive, setDesigEditActive] = useState(true);
  const [desigCreateMsg, setDesigCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [desigEditMsg, setDesigEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [desigSearchInput, setDesigSearchInput] = useState('');
  const [desigSearchText, setDesigSearchText] = useState('');

  // Pagination page state variables
  const [adminPage, setAdminPage] = useState(1);
  const [deptPage, setDeptPage] = useState(1);
  const [desigPage, setDesigPage] = useState(1);
  const [teamPage, setTeamPage] = useState(1);
  const [empPage, setEmpPage] = useState(1);

  // Team console state variables
  const [teams, setTeams] = useState<any[]>([]);
  const [teamSubView, setTeamSubView] = useState<'list' | 'add' | 'edit' | 'manage'>('list');
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamDeptId, setTeamDeptId] = useState('');
  const [teamCreateMsg, setTeamCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [teamEditName, setTeamEditName] = useState('');
  const [teamEditDeptId, setTeamEditDeptId] = useState('');
  const [teamEditActive, setTeamEditActive] = useState(true);
  const [teamEditMsg, setTeamEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [teamSearchInput, setTeamSearchInput] = useState('');
  const [teamSearchText, setTeamSearchText] = useState('');
  const [teamLeads, setTeamLeads] = useState<any[]>([]);
  const [leadAssignUserId, setLeadAssignUserId] = useState('');
  const [leadAssignType, setLeadAssignType] = useState('MAIN');
  const [leadAssignMsg, setLeadAssignMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [leadSwitchUserId, setLeadSwitchUserId] = useState('');
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [memberAddUserId, setMemberAddUserId] = useState('');
  const [memberAddMsg, setMemberAddMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Set default tab based on role and handle redirection/guards
  useEffect(() => {
    const allowedTabs: Record<string, string[]> = {
      SUPER_ADMIN: ['dashboard', 'admin-list', 'admin-add', 'admin-edit', 'departments', 'designations', 'teams', 'employees', 'configurations', 'profile', 'documents'],
      SYSTEM_ADMIN: ['dashboard', 'departments', 'designations', 'teams', 'employees', 'health', 'backups', 'profile', 'documents'],
      ORG_ADMIN: ['dashboard', 'departments', 'designations', 'teams', 'employees', 'profile', 'documents'],
      USER: ['dashboard', 'sessions', 'profile', 'documents']
    };

    let currentTab = activeTab;
    const myAllowed = allowedTabs[role] || ['sessions'];
    const defaultTab = myAllowed[0] === 'admin-list' ? 'admin/list' : myAllowed[0];

    if (!location.pathname || location.pathname === '/') {
      navigate(`/${defaultTab}`, { replace: true });
    } else if (
      location.pathname !== '/login' && 
      !myAllowed.includes(currentTab)
    ) {
      navigate(`/${defaultTab}`, { replace: true });
    }
  }, [role, activeTab, navigate, location.pathname]);

  // Fetch administrative accounts (Super Admin only)
  const fetchAdmins = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/admins', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setAdmins(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (role === 'SUPER_ADMIN' && (activeTab === 'admin-list' || activeTab === 'admin-edit' || activeTab === 'dashboard')) {
      fetchAdmins();
    }
  }, [role, activeTab]);

  // Synchronise search inputs and filters with URL search parameters (GET request filters)
  useEffect(() => {
    if (activeTab === 'admin-list') {
      const qParam = searchParams.get('q') || '';
      const roleParam = searchParams.get('role') || 'ALL';
      
      // Validation: Role parameter must be one of allowed values
      const allowedRoles = ['ALL', 'SYSTEM_ADMIN', 'ORG_ADMIN'];
      const validRole = allowedRoles.includes(roleParam) ? roleParam : 'ALL';
      
      // Sanitisation: Strip any HTML tags or script elements to prevent XSS
      const cleanQ = qParam.replace(/<[^>]*>/g, '').trim();
      
      setSearchInput(cleanQ);
      setSearchText(cleanQ);
      setRoleInput(validRole);
      setRoleFilter(validRole);
    }
  }, [activeTab, searchParams]);

  // Load selected administrator details for editing
  useEffect(() => {
    if (activeTab === 'admin-edit' && admin_id && admins.length > 0) {
      const selected = admins.find(a => a.id === parseInt(admin_id));
      if (selected) {
        setEditFirstName(selected.first_name);
        setEditLastName(selected.last_name);
        setEditRole(selected.role);
        setEditIsActive(selected.is_active);
        setEditDept(selected.department_id ? selected.department_id.toString() : '');
        setEditDesig(selected.designation_id ? selected.designation_id.toString() : '');
        setEditManager(selected.reporting_manager_id ? selected.reporting_manager_id.toString() : '');
      }
    }
  }, [activeTab, admin_id, admins]);

  // Load selected details for editing based on URL parameters
  useEffect(() => {
    if (activeTab === 'departments') {
      if (id && departments.length > 0) {
        const d = departments.find(x => x.id === parseInt(id));
        if (d) {
          setSelectedDeptId(d.id);
          setDeptEditName(d.name);
          setDeptEditActive(d.is_active);
          setDeptEditMsg(null);
          if (location.pathname.includes('/manage/')) {
            setDeptSubView('manage');
          } else {
            setDeptSubView('edit');
          }
        }
      } else if (!id && !location.pathname.endsWith('/add')) {
        setDeptSubView('list');
      }
    }
  }, [activeTab, id, departments, location.pathname]);

  // Fetch department heads when editing a department
  useEffect(() => {
    const fetchDeptHeads = async () => {
      if (selectedDeptId) {
        try {
          const res = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/heads`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            setDeptHeads(data);
          }
        } catch (err) {
          console.error("Failed to fetch department heads:", err);
        }
      }
    };
    fetchDeptHeads();
  }, [selectedDeptId, token]);

  useEffect(() => {
    if (activeTab === 'designations') {
      if (id && designations.length > 0) {
        const d = designations.find(x => x.id === parseInt(id));
        if (d) {
          setSelectedDesigId(d.id);
          setDesigEditName(d.name);
          setDesigEditActive(d.is_active);
          setDesigEditMsg(null);
          setDesigSubView('edit');
        }
      } else if (!id && !location.pathname.endsWith('/add')) {
        setDesigSubView('list');
      }
    }
  }, [activeTab, id, designations, location.pathname]);

  useEffect(() => {
    if (activeTab === 'employees') {
      if (id && employees.length > 0) {
        const emp = employees.find(x => x.id === parseInt(id));
        if (emp) {
          setSelectedEmployeeId(emp.id);
          setEmpEditFirstName(emp.first_name);
          setEmpEditLastName(emp.last_name);
          setEmpEditDeptId(emp.department_id ? emp.department_id.toString() : '');
          setEmpEditDesigId(emp.designation_id ? emp.designation_id.toString() : '');
          setEmpEditManagerId(emp.reporting_manager_id ? emp.reporting_manager_id.toString() : '');
          setEmpEditActive(emp.is_active);
          setEmpEditPassword('');
          setEmpEditMsg(null);
          setEmployeeSubView('edit');
        }
      } else if (!id && !location.pathname.endsWith('/add')) {
        setEmployeeSubView('list');
      }
    }
  }, [activeTab, id, employees, location.pathname]);

  // Load selected team details for editing based on URL parameters
  useEffect(() => {
    if (activeTab === 'teams') {
      if (id && teams.length > 0) {
        const t = teams.find(x => x.id === parseInt(id));
        if (t) {
          setSelectedTeamId(t.id);
          setTeamEditName(t.name);
          setTeamEditDeptId(t.department_id.toString());
          setTeamEditActive(t.is_active);
          setTeamEditMsg(null);
          if (location.pathname.includes('/manage/')) {
            setTeamSubView('manage');
          } else {
            setTeamSubView('edit');
          }
        }
      } else if (location.pathname.endsWith('/add')) {
        setTeamSubView('add');
        setTeamName('');
        setTeamDeptId(departments.length > 0 ? departments[0].id.toString() : '');
        setTeamCreateMsg(null);
      } else if (!id) {
        setTeamSubView('list');
      }
    }
  }, [activeTab, id, teams, departments, location.pathname]);

  // Fetch team leads and team members when editing a team
  useEffect(() => {
    const fetchTeamLeadsAndMembers = async () => {
      if (selectedTeamId) {
        try {
          const headers = { Authorization: `Bearer ${token}` };
          const [leadsRes, membersRes] = await Promise.all([
            fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/leads`, { headers }),
            fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/members`, { headers })
          ]);
          if (leadsRes.ok) {
            const leadsData = await leadsRes.json();
            setTeamLeads(leadsData);
          }
          if (membersRes.ok) {
            const membersData = await membersRes.json();
            setTeamMembers(membersData);
          }
        } catch (err) {
          console.error("Failed to fetch team details:", err);
        }
      }
    };
    fetchTeamLeadsAndMembers();
  }, [selectedTeamId, token]);

  // Sync URL "/add" path to add subviews
  useEffect(() => {
    if (activeTab === 'departments') {
      if (location.pathname.endsWith('/add')) {
        setDeptName('');
        setDeptCreateMsg(null);
        setDeptSubView('add');
      } else if (!id) {
        setDeptSubView('list');
      }
    }
  }, [activeTab, location.pathname, id]);

  useEffect(() => {
    if (activeTab === 'designations') {
      if (location.pathname.endsWith('/add')) {
        setDesigName('');
        setDesigCreateMsg(null);
        setDesigSubView('add');
      } else if (!id) {
        setDesigSubView('list');
      }
    }
  }, [activeTab, location.pathname, id]);

  useEffect(() => {
    if (activeTab === 'employees') {
      if (location.pathname.endsWith('/add')) {
        setEmpFirstName('');
        setEmpLastName('');
        setEmpEmail('');
        setEmpPassword('');
        setEmpCreateMsg(null);
        setEmployeeSubView('add');
      } else if (!id) {
        setEmployeeSubView('list');
      }
    }
  }, [activeTab, location.pathname, id]);

  // Fetch lists of departments, designations, and administrative managers
  const fetchMetadata = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [deptsRes, desigsRes, mgrsRes, teamsRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/admin/departments', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/designations', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/managers', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/teams', { headers })
      ]);
      
      if (deptsRes.ok) {
        const depts = await deptsRes.json();
        setDepartments(depts);
        if (depts.length > 0 && !adminDept) setAdminDept(depts[0].id.toString());
      }
      if (desigsRes.ok) {
        const desigs = await desigsRes.json();
        setDesignations(desigs);
        if (desigs.length > 0 && !adminDesig) setAdminDesig(desigs[0].id.toString());
      }
      if (mgrsRes.ok) {
        const mgrs = await mgrsRes.json();
        setManagers(mgrs);
        // Find superadmin in managers to set default manager
        const sa = mgrs.find((m: any) => m.role === 'SUPER_ADMIN');
        if (sa && !adminManager) setAdminManager(sa.id.toString());
        else if (mgrs.length > 0 && !adminManager) setAdminManager(mgrs[0].id.toString());
      }
      if (teamsRes.ok) {
        const teamsList = await teamsRes.json();
        setTeams(teamsList);
      }
    } catch (err) {
      console.error('Failed to load form metadata:', err);
    }
  };

  useEffect(() => {
    if (role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN' || role === 'ORG_ADMIN') {
      fetchMetadata();
    }
  }, [role, token]);

  // Clear alerts and creation inputs when changing routing paths
  useEffect(() => {
    setCreateMsg(null);
    setEditMsg(null);
    setProfileMsg(null);
    setEmpCreateMsg(null);
    setEmpEditMsg(null);
    
    if (!location.pathname.includes('/edit/') && !location.pathname.includes('/manage/') && !location.pathname.endsWith('/add')) {
      setEmployeeSubView('list');
      setSelectedEmployeeId(null);
      setDeptSubView('list');
      setDesigSubView('list');
      setDeptEditName('');
      setDesigEditName('');
      setEmpEditPassword('');
      setEditPassword('');
      setFirstName('');
      setLastName('');
      setAdminEmail('');
      setAdminPassword('');
      setEmpFirstName('');
      setEmpLastName('');
      setEmpEmail('');
      setEmpPassword('');
      setDeptName('');
      setDesigName('');
      setTeamSubView('list');
      setSelectedTeamId(null);
      setTeamName('');
      setTeamEditName('');
      setTeamCreateMsg(null);
      setTeamEditMsg(null);
      setLeadAssignUserId('');
      setLeadAssignMsg(null);
      setMemberAddUserId('');
      setMemberAddMsg(null);
      setHeadSwitchUserId('');
      setLeadSwitchUserId('');
    }

    setProfilePassword('');
    setProfileCurrentPassword('');
    setEmpSearchInput('');
    setEmpSearchText('');
    setEmpDeptInput('ALL');
    setEmpDeptFilter('ALL');
    setEmpDesigInput('ALL');
    setEmpDesigFilter('ALL');
    setDeptSearchInput('');
    setDeptSearchText('');
    setDeptCreateMsg(null);
    setDeptEditMsg(null);
    setDesigSearchInput('');
    setDesigSearchText('');
    setDesigCreateMsg(null);
    setDesigEditMsg(null);
    setAdminPage(1);
    setDeptPage(1);
    setDesigPage(1);
    setEmpPage(1);
  }, [location.pathname]);

  // Fetch dynamic configurations
  const fetchConfigurations = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/configurations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        data.forEach((c: any) => {
          if (c.key === 'max_file_size_mb') {
            setMaxUploadSize(c.value);
          } else if (c.key === 'min_approvers') {
            setMinApprovers(c.value);
          } else if (c.key === 'max_approvers') {
            setMaxApprovers(c.value);
          } else if (c.key === 'approval_reminder_days') {
            setEscalationDays(c.value);
          } else if (c.key === 'approval_escalation_days') {
            setAutoEscalationDays(c.value);
          }
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch security rules
  const fetchHeuristicRules = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/heuristics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setHeuristicRules(Array.isArray(data) ? data : []);
      } else {
        setHeuristicRules([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Create new security rule
  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setRuleMsg(null);
    if (!newRulePattern.trim()) {
      setRuleMsg({ type: 'error', text: 'Rule pattern cannot be empty.' });
      return;
    }
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/heuristics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ rule_type: newRuleType, pattern: newRulePattern }),
      });
      if (res.ok) {
        setRuleMsg({ type: 'success', text: 'Heuristic rule added successfully.' });
        setNewRulePattern('');
        fetchHeuristicRules();
      } else {
        const errData = await res.json();
        setRuleMsg({ type: 'error', text: errData.detail || 'Failed to add rule.' });
      }
    } catch (err) {
      setRuleMsg({ type: 'error', text: 'Network error occurred.' });
    }
  };

  // Update rule status (Active / Pending Review)
  const handleUpdateRuleStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/heuristics/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchHeuristicRules();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Mark notification as read
  const handleMarkNotificationRead = async (id: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/documents/notifications/${id}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch user's documents
  const fetchUserDocuments = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUserDocuments(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch pending review requests
  const fetchPendingApprovals = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/approvals/pending', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPendingApprovals(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch list of all potential approvers
  const fetchAllApprovers = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/approvers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAllApprovers(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Upload document
  const handleUploadDocument = async (e: React.FormEvent, force: boolean = false) => {
    e.preventDefault();
    setUploadMsg(null);

    if (!documentFile) {
      setUploadMsg({ type: 'error', text: 'Please select a file to upload.' });
      return;
    }
    if (selectedApprovers.length < 2 || selectedApprovers.length > 5) {
      setUploadMsg({ type: 'error', text: 'You must select between 2 and 5 approvers.' });
      return;
    }

    const formData = new FormData();
    formData.append('file', documentFile);
    formData.append('approver_ids', selectedApprovers.join(','));
    formData.append('force', force ? 'true' : 'false');

    try {
      const res = await fetch('http://127.0.0.1:8000/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        if (data.warning === 'DUPLICATE_FOUND') {
          setUploadMsg({
            type: 'warning',
            text: data.message,
            data: data
          });
        } else {
          setUploadMsg({ type: 'success', text: data.message });
          setDocumentFile(null);
          setSelectedApprovers([]);
          fetchUserDocuments();
          setActiveDocumentTab('my-docs');
        }
      } else {
        setUploadMsg({ type: 'error', text: data.detail || 'Upload failed.' });
      }
    } catch (err) {
      setUploadMsg({ type: 'error', text: 'Network error occurred during upload.' });
    }
  };

  // Submit review action (Approve or Reject)
  const handleReviewDocument = async (docId: number, status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !showRejectModal) {
      setReviewingDocId(docId);
      setShowRejectModal(true);
      return;
    }

    try {
      const body: any = {
        document_id: docId,
        status: status
      };
      if (status === 'REJECTED') {
        body.reason = rejectionReasonCode;
        body.reason_text = rejectionReasonText;
      }

      const res = await fetch('http://127.0.0.1:8000/api/documents/approvals/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setShowRejectModal(false);
        setRejectionReasonText('');
        setReviewingDocId(null);
        fetchPendingApprovals();
        fetchUserDocuments();
      } else {
        const data = await res.json();
        alert(data.detail || 'Failed to submit review.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'documents') {
      fetchUserDocuments();
      fetchPendingApprovals();
      fetchAllApprovers();
    }
  }, [activeTab]);

  useEffect(() => {
    if (role === 'SUPER_ADMIN' && activeTab === 'configurations') {
      fetchConfigurations();
      fetchHeuristicRules();
      fetchNotifications();
    }
  }, [role, activeTab]);

  // Handle configuration updates
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaveMsg(null);

    // Validation checks
    const errors: string[] = [];

    const sizeVal = parseFloat(maxUploadSize);
    if (isNaN(sizeVal) || sizeVal <= 0.5) {
      errors.push('Max Upload File Size must be greater than 0.5 MB.');
    }

    const minApp = parseInt(minApprovers);
    if (isNaN(minApp) || minApp < 2 || minApp > 10) {
      errors.push('Minimum Approvers Requirement must be between 2 and 10.');
    }

    const maxApp = parseInt(maxApprovers);
    if (isNaN(maxApp) || maxApp < 2 || maxApp > 10) {
      errors.push('Maximum Approvers Allowed must be between 2 and 10.');
    }

    if (!isNaN(maxApp) && !isNaN(minApp) && maxApp >= 2 && maxApp <= 10 && minApp >= 2 && minApp <= 10) {
      if (maxApp <= minApp) {
        errors.push('Maximum Approvers Allowed must be greater than Minimum Approvers Requirement.');
      }
    }

    const remDays = parseInt(escalationDays);
    if (isNaN(remDays) || remDays < 1) {
      errors.push('Escalation Reminders Threshold must be at least 1 day.');
    }

    const escDays = parseInt(autoEscalationDays);
    if (isNaN(escDays) || escDays < 1) {
      errors.push('Auto-Escalation Threshold must be at least 1 day.');
    }

    if (!isNaN(escDays) && !isNaN(remDays) && escDays >= 1 && remDays >= 1) {
      if (escDays <= remDays) {
        errors.push('Auto-Escalation Threshold must be greater than Escalation Reminders Threshold.');
      }
    }

    if (errors.length > 0) {
      setConfigSaveMsg({
        type: 'error',
        texts: errors
      });
      return;
    }

    try {
      const updatePromises = [
        fetch(`http://127.0.0.1:8000/api/admin/configurations/max_file_size_mb`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: maxUploadSize }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/min_approvers`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: minApprovers }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/max_approvers`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: maxApprovers }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/approval_reminder_days`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: escalationDays }),
        }),
        fetch(`http://127.0.0.1:8000/api/admin/configurations/approval_escalation_days`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ value: autoEscalationDays }),
        }),
      ];
      
      const responses = await Promise.all(updatePromises);
      const serverErrors: string[] = [];

      for (const r of responses) {
        if (!r.ok) {
          const d = await r.json();
          if (d.detail) {
            serverErrors.push(d.detail);
          } else {
            serverErrors.push('Could not update configuration parameters.');
          }
        }
      }

      if (serverErrors.length > 0) {
        const uniqueErrors = Array.from(new Set(serverErrors));
        setConfigSaveMsg({
          type: 'error',
          texts: uniqueErrors
        });
        return;
      }
      
      setConfigSaveMsg({ type: 'success', texts: ['System configuration saved successfully.'] });
      fetchConfigurations();
    } catch (err: any) {
      setConfigSaveMsg({ type: 'error', texts: [err.message || 'Network error occurred.'] });
    }
  };

  // Fetch details of the currently logged-in user
  const fetchProfile = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setProfileFirstName(data.first_name);
        setProfileLastName(data.last_name);
        setProfileEmail(data.email);
      }
    } catch (err) {
      console.error('Failed to fetch profile info:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  // Handle profile details update submit
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    // Frontend validation
    if (profilePassword && !profileCurrentPassword) {
      setProfileMsg({ type: 'error', text: 'Current password is required to change password.' });
      return;
    }

    try {
      const res = await fetch('http://127.0.0.1:8000/api/auth/profile-update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: profileFirstName,
          last_name: profileLastName,
          password: profilePassword || undefined,
          current_password: profileCurrentPassword || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update profile details.');
      }
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
      setProfilePassword('');
      setProfileCurrentPassword('');
      setProfileFirstName(data.first_name);
      setProfileLastName(data.last_name);
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message });
    }
  };

  // Fetch list of all corporate employees
  const fetchEmployees = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/employees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setEmployees(data);
      }
    } catch (err) {
      console.error('Failed to load employee list:', err);
    }
  };

  useEffect(() => {
    if ((activeTab === 'employees' || activeTab === 'dashboard') && (role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN' || role === 'ORG_ADMIN')) {
      fetchEmployees();
    }
  }, [activeTab, role, token]);

  // Initialise employee editing fields
  const startEditEmployee = (emp: any) => {
    setSelectedEmployeeId(emp.id);
    setEmpEditFirstName(emp.first_name);
    setEmpEditLastName(emp.last_name);
    setEmpEditDeptId(emp.department_id ? emp.department_id.toString() : '');
    setEmpEditDesigId(emp.designation_id ? emp.designation_id.toString() : '');
    setEmpEditManagerId(emp.reporting_manager_id ? emp.reporting_manager_id.toString() : '');
    setEmpEditActive(emp.is_active);
    setEmpEditPassword('');
    setEmpEditMsg(null);
    setEmployeeSubView('edit');
  };

  // Handle employee account creation submit
  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmpCreateMsg(null);

    // Initialise selectors with defaults if not selected
    const selectedDept = empDeptId || (departments.length > 0 ? departments[0].id.toString() : '');
    const selectedDesig = empDesigId || (designations.length > 0 ? designations[0].id.toString() : '');
    const selectedMgr = empManagerId || (managers.length > 0 ? managers[0].id.toString() : '');

    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: empFirstName,
          last_name: empLastName,
          email: empEmail,
          password: empPassword,
          department_id: selectedDept ? parseInt(selectedDept) : null,
          designation_id: selectedDesig ? parseInt(selectedDesig) : null,
          reporting_manager_id: selectedMgr ? parseInt(selectedMgr) : null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create employee account.');
      }
      setEmpCreateMsg({ type: 'success', text: 'Employee created successfully.' });
      setEmpFirstName('');
      setEmpLastName('');
      setEmpEmail('');
      setEmpPassword('');
      fetchEmployees();
      setTimeout(() => {
        setEmployeeSubView('list');
        setEmpCreateMsg(null);
      }, 1500);
    } catch (err: any) {
      setEmpCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle employee details modification submit
  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmpEditMsg(null);

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/employees/${selectedEmployeeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: empEditFirstName,
          last_name: empEditLastName,
          department_id: empEditDeptId ? parseInt(empEditDeptId) : null,
          designation_id: empEditDesigId ? parseInt(empEditDesigId) : null,
          reporting_manager_id: empEditManagerId ? parseInt(empEditManagerId) : null,
          is_active: empEditActive,
          password: empEditPassword || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update employee details.');
      }
      setEmpEditMsg({ type: 'success', text: 'Employee details updated successfully.' });
      setEmpEditPassword('');
      fetchEmployees();
      setTimeout(() => {
        setEmployeeSubView('list');
        setEmpEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setEmpEditMsg({ type: 'error', text: err.message });
    }
  };

  // Handle department creation submit
  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeptCreateMsg(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/departments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: deptName })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create department.');
      }
      setDeptCreateMsg({ type: 'success', text: 'Department created successfully.' });
      setDeptName('');
      fetchMetadata();
      setTimeout(() => {
        setDeptSubView('list');
        setDeptCreateMsg(null);
      }, 1500);
    } catch (err: any) {
      setDeptCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle department update submit
  const handleUpdateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeptEditMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: deptEditName,
          is_active: deptEditActive
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update department.');
      }
      setDeptEditMsg({ type: 'success', text: 'Department updated successfully.' });
      fetchMetadata();
      setTimeout(() => {
        setDeptSubView('list');
        setDeptEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setDeptEditMsg({ type: 'error', text: err.message });
    }
  };

  // Handle department head assignment
  const handleAssignDepartmentHead = async (e: React.FormEvent) => {
    e.preventDefault();
    setHeadAssignMsg(null);
    if (!headAssignUserId) {
      setHeadAssignMsg({ type: 'error', text: 'Please select a user.' });
      return;
    }
    const userObj = employees.find(x => x.id === parseInt(headAssignUserId));
    const userDeptId = userObj ? userObj.department_id : null;
    const hasActiveMain = deptHeads.some(h => h.type === 'MAIN' && h.is_active);
    const validationError = validateDepartmentHeadAssignment(
      userDeptId,
      selectedDeptId || 0,
      hasActiveMain,
      headAssignType
    );
    if (validationError) {
      setHeadAssignMsg({ type: 'error', text: validationError });
      return;
    }
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/heads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: parseInt(headAssignUserId),
          type: headAssignType
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not assign department head.');
      }
      setHeadAssignMsg({ type: 'success', text: 'Department head assigned successfully.' });
      setHeadAssignUserId('');
      // Reload heads list
      const headsRes = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/heads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (headsRes.ok) {
        const headsData = await headsRes.json();
        setDeptHeads(headsData);
      }
    } catch (err: any) {
      setHeadAssignMsg({ type: 'error', text: err.message });
    }
  };

  // Handle department head switch
  const handleSwitchDepartmentHead = async (e: React.FormEvent) => {
    e.preventDefault();
    setHeadAssignMsg(null);
    if (!headSwitchUserId) {
      setHeadAssignMsg({ type: 'error', text: 'Please select a new head.' });
      return;
    }
    const userObj = employees.find(x => x.id === parseInt(headSwitchUserId));
    const userDeptId = userObj ? userObj.department_id : null;
    const validationError = validateDepartmentHeadAssignment(
      userDeptId,
      selectedDeptId || 0,
      false,
      'MAIN'
    );
    if (validationError) {
      setHeadAssignMsg({ type: 'error', text: validationError });
      return;
    }
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/heads/switch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: parseInt(headSwitchUserId)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not switch department head.');
      }
      setHeadAssignMsg({ type: 'success', text: 'Department head switched successfully.' });
      setHeadSwitchUserId('');
      // Reload heads list
      const headsRes = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/heads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (headsRes.ok) {
        const headsData = await headsRes.json();
        setDeptHeads(headsData);
      }
    } catch (err: any) {
      setHeadAssignMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team creation submit
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamCreateMsg(null);
    const deptIdStr = teamDeptId || (departments.length > 0 ? departments[0].id.toString() : '');
    if (!deptIdStr) {
      setTeamCreateMsg({ type: 'error', text: 'Department is required.' });
      return;
    }
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/teams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: teamName,
          department_id: parseInt(deptIdStr)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create team.');
      }
      setTeamCreateMsg({ type: 'success', text: 'Team created successfully.' });
      fetchMetadata();
      setTimeout(() => {
        setTeamSubView('list');
        setTeamCreateMsg(null);
      }, 1500);
    } catch (err: any) {
      setTeamCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team update submit
  const handleUpdateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamEditMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: teamEditName,
          department_id: parseInt(teamEditDeptId),
          is_active: teamEditActive
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update team.');
      }
      setTeamEditMsg({ type: 'success', text: 'Team updated successfully.' });
      fetchMetadata();
      setTimeout(() => {
        setTeamSubView('list');
        setTeamEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setTeamEditMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team lead assignment submit
  const handleAssignTeamLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadAssignUserId) {
      setLeadAssignMsg({ type: 'error', text: 'Please select a user.' });
      return;
    }
    const isMember = teamMembers.some(tm => tm.user_id === parseInt(leadAssignUserId) && tm.is_active);
    const hasActiveMain = teamLeads.some(l => l.type === 'MAIN' && l.is_active);
    const validationError = validateTeamLeadAssignment(
      isMember,
      hasActiveMain,
      leadAssignType
    );
    if (validationError) {
      setLeadAssignMsg({ type: 'error', text: validationError });
      return;
    }
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: parseInt(leadAssignUserId),
          type: leadAssignType
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not assign team lead.');
      }
      setLeadAssignMsg({ type: 'success', text: 'Team lead assigned successfully.' });
      setLeadAssignUserId('');
      // Reload leads
      const leadsRes = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/leads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (leadsRes.ok) {
        const leadsData = await leadsRes.json();
        setTeamLeads(leadsData);
      }
    } catch (err: any) {
      setLeadAssignMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team lead switch
  const handleSwitchTeamLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadAssignMsg(null);
    if (!leadSwitchUserId) {
      setLeadAssignMsg({ type: 'error', text: 'Please select a new lead.' });
      return;
    }
    const isMemberSwitch = teamMembers.some(tm => tm.user_id === parseInt(leadSwitchUserId) && tm.is_active);
    const validationErrorSwitch = validateTeamLeadAssignment(
      isMemberSwitch,
      false,
      'MAIN'
    );
    if (validationErrorSwitch) {
      setLeadAssignMsg({ type: 'error', text: validationErrorSwitch });
      return;
    }
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/leads/switch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: parseInt(leadSwitchUserId)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not switch team lead.');
      }
      setLeadAssignMsg({ type: 'success', text: 'Team lead switched successfully.' });
      setLeadSwitchUserId('');
      // Reload leads
      const leadsRes = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/leads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (leadsRes.ok) {
        const leadsData = await leadsRes.json();
        setTeamLeads(leadsData);
      }
    } catch (err: any) {
      setLeadAssignMsg({ type: 'error', text: err.message });
    }
  };

  // Handle adding team member
  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberAddMsg(null);
    if (!memberAddUserId) {
      setMemberAddMsg({ type: 'error', text: 'Please select a user.' });
      return;
    }
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: parseInt(memberAddUserId)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not add team member.');
      }
      setMemberAddMsg({ type: 'success', text: 'Team member added successfully.' });
      setMemberAddUserId('');
      // Reload members list
      const membersRes = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (membersRes.ok) {
        const membersData = await membersRes.json();
        setTeamMembers(membersData);
      }
    } catch (err: any) {
      setMemberAddMsg({ type: 'error', text: err.message });
    }
  };

  // Handle removing team member
  const handleRemoveTeamMember = async (userId: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/members/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not remove team member.');
      }
      // Reload members list
      const membersRes = await fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (membersRes.ok) {
        const membersData = await membersRes.json();
        setTeamMembers(membersData);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle designation creation submit
  const handleCreateDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    setDesigCreateMsg(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/designations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: desigName })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create designation.');
      }
      setDesigCreateMsg({ type: 'success', text: 'Designation created successfully.' });
      setDesigName('');
      fetchMetadata();
      setTimeout(() => {
        setDesigSubView('list');
        setDesigCreateMsg(null);
      }, 1500);
    } catch (err: any) {
      setDesigCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle designation update submit
  const handleUpdateDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    setDesigEditMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/designations/${selectedDesigId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: desigEditName,
          is_active: desigEditActive
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update designation.');
      }
      setDesigEditMsg({ type: 'success', text: 'Designation updated successfully.' });
      fetchMetadata();
      setTimeout(() => {
        setDesigSubView('list');
        setDesigEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setDesigEditMsg({ type: 'error', text: err.message });
    }
  };

  // Handle admin user creation
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateMsg(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/create-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email: adminEmail,
          password: adminPassword,
          role: adminRole,
          department_id: adminDept ? parseInt(adminDept) : null,
          designation_id: adminDesig ? parseInt(adminDesig) : null,
          reporting_manager_id: adminManager ? parseInt(adminManager) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create administrator account.');
      }
      setCreateMsg({ type: 'success', text: `Admin ${data.email} created successfully.` });
      setFirstName('');
      setLastName('');
      setAdminEmail('');
      setAdminPassword('');
      setAdminDept('');
      setAdminDesig('');
      setAdminManager('');
      fetchAdmins();
      setTimeout(() => {
        navigate('/admin/list');
      }, 1500);
    } catch (err: any) {
      setCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle administrator details edit submit
  const handleEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditMsg(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/admins/${admin_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: editFirstName,
          last_name: editLastName,
          role: editRole,
          is_active: editIsActive,
          department_id: editDept ? parseInt(editDept) : null,
          designation_id: editDesig ? parseInt(editDesig) : null,
          reporting_manager_id: editManager ? parseInt(editManager) : null,
          password: editPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update administrator account.');
      }
      setEditMsg({ type: 'success', text: 'Admin details updated successfully.' });
      fetchAdmins();
      setTimeout(() => {
        navigate('/admin/list');
      }, 1500);
    } catch (err: any) {
      setEditMsg({ type: 'error', text: err.message });
    }
  };

  // Fetch system health (System Admin only)
  const fetchHealth = async () => {
    setHealth(null);
    setHealthError(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/health');
      const data = await res.json();
      if (res.ok) setHealth(data);
      else throw new Error(data.detail?.status || 'System reporting unhealthy.');
    } catch (err: any) {
      setHealthError(err.message || 'Health check query failed.');
    }
  };

  useEffect(() => {
    if (role === 'SYSTEM_ADMIN' && activeTab === 'health') {
      fetchHealth();
    }
  }, [role, activeTab]);

  useEffect(() => {
    if (sidebarOpen) {
      document.body.removeAttribute('data-kt-app-sidebar-minimize');
    } else {
      document.body.setAttribute('data-kt-app-sidebar-minimize', 'on');
    }
  }, [sidebarOpen]);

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
        {/* Header */}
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

        {/* Wrapper */}
        <div className="app-wrapper flex flex-col flex-auto lg:flex-row" id="kt_app_wrapper">
          {/* Sidebar */}
          <div
            id="custom_app_sidebar"
            className={`app-sidebar !flex flex-col transition-all duration-300 ease-in-out fixed lg:static inset-y-0 left-0 z-50 bg-page-bg shrink-0 overflow-y-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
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
              <SidebarMenuItem title="Sessions" to="/session/list" iconClass="ki-messages" paths={5} isActive={activeTab === 'sessions'} />
            </>
          )}
          {/* Shared Documents Link */}
          <SidebarMenuItem title="Documents" to="/documents" iconClass="ki-file" paths={2} isActive={activeTab === 'documents'} />
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="app-main d-flex flex-column flex-row-fluid min-w-0" id="kt_app_main">
            <div className="d-flex flex-column flex-column-fluid">
              {/* Toolbar / Breadcrumb area - matching Saul reference */}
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

              <div id="kt_app_content" className="app-content flex-column-fluid">
                <div className="app-container container-fluid px-8">

          <div className="flex-1">
          {/* TAB: SUPER ADMIN - Dashboard Summary */}
          {role === 'SUPER_ADMIN' && activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-text-dark font-sans">System Administrators Overview</h3>
                <p className="text-xs text-text-muted">Live statistics and key system metrics for the administrative console.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                {/* Widget 1: System Admins */}
                <Link
                  to="/admin/list?role=SYSTEM_ADMIN"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">System Administrators</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {admins.filter(a => a.role === 'SYSTEM_ADMIN').length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      View Admin List →
                    </span>
                  </div>
                  <ShieldAlert className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 2: Org Admins */}
                <Link
                  to="/admin/list?role=ORG_ADMIN"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Organisation Administrators</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {admins.filter(a => a.role === 'ORG_ADMIN').length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      View Admin List →
                    </span>
                  </div>
                  <Users className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 3: Departments */}
                <Link
                  to="/departments"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Departments</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {departments.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Departments →
                    </span>
                  </div>
                  <Building2 className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 4: Designations */}
                <Link
                  to="/designations"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Designations</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {designations.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Designations →
                    </span>
                  </div>
                  <Briefcase className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 5: Teams */}
                <Link
                  to="/teams"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Teams</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {teams.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Teams →
                    </span>
                  </div>
                  <Users2 className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>
              </div>
            </div>
          )}

          {/* TAB: SYSTEM_ADMIN - Dashboard Summary */}
          {role === 'SYSTEM_ADMIN' && activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-text-dark font-sans">System Overview Console</h3>
                <p className="text-xs text-text-muted font-sans">Monitor system health parameters and manage relational backups.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6">
                {/* Widget 1: System Health */}
                <Link
                  to="/health"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">System Health Status</span>
                    <div className="text-2xl font-extrabold text-success font-mono">
                      ONLINE
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Run Diagnostics →
                    </span>
                  </div>
                  <HeartPulse className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 2: Relational Backups */}
                <Link
                  to="/backups"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Relational Backup</span>
                    <div className="text-sm font-semibold text-text-muted">
                      ./data/backups/
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Backups →
                    </span>
                  </div>
                  <Database className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 3: Departments */}
                <Link
                  to="/departments"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Departments</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {departments.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Departments →
                    </span>
                  </div>
                  <Building2 className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 4: Designations */}
                <Link
                  to="/designations"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Designations</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {designations.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Designations →
                    </span>
                  </div>
                  <Briefcase className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 5: Corporate Employees */}
                <Link
                  to="/employees"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Employees</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {employees.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Employees →
                    </span>
                  </div>
                  <Users className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 6: Teams */}
                <Link
                  to="/teams"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Teams</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {teams.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Teams →
                    </span>
                  </div>
                  <Users2 className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>
              </div>
            </div>
          )}

          {/* TAB: ORG_ADMIN - Dashboard Summary */}
          {role === 'ORG_ADMIN' && activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Widget 1: Departments */}
                <Link
                  to="/departments"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Departments</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {departments.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Departments →
                    </span>
                  </div>
                  <Building2 className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 2: Designations */}
                <Link
                  to="/designations"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Designations</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {designations.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Designations →
                    </span>
                  </div>
                  <Briefcase className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 3: Corporate Employees */}
                <Link
                  to="/employees"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Employees</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {employees.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Employees →
                    </span>
                  </div>
                  <Users className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>

                {/* Widget 4: Teams */}
                <Link
                  to="/teams"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Teams</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      {teams.length}
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Teams →
                    </span>
                  </div>
                  <Users2 className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>
              </div>
            </div>
          )}

          {/* TAB: USER - Dashboard Summary */}
          {role === 'USER' && activeTab === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <h3 className="text-lg font-bold text-text-dark font-sans">Secure AI Intelligence Workspace</h3>
                <p className="text-xs text-text-muted font-sans">Access local offline retrieval models and secure chat operations.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Widget 1: Sessions */}
                <Link
                  to="/session/list"
                  className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Sessions</span>
                    <div className="text-4xl font-extrabold text-text-dark font-mono">
                      0
                    </div>
                    <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                      Sessions →
                    </span>
                  </div>
                  <MessageSquare className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
                </Link>
              </div>
            </div>
          )}

          {/* TAB: SUPER ADMIN - Manage Admins List */}
          {role === 'SUPER_ADMIN' && activeTab === 'admin-list' && (
            <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-text-dark">Active System Administrators</h3>
                  <p className="text-xs text-text-muted">List of administrative roles excluding the system Super Admin.</p>
                </div>
                <Link
                  to="/admin/add"
                  className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-4 py-2.5 rounded-lg text-sm text-center transition-all cursor-pointer"
                >
                  Add Administrator
                </Link>
              </div>

              {/* Filters Section */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchText(searchInput);
                  setRoleFilter(roleInput);
                  setAdminPage(1);
                  setSearchParams({ q: searchInput, role: roleInput });
                }}
                className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center bg-input-solid/40 p-4 border border-border/80 rounded-xl"
              >
                <div className="flex-1">
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full bg-input-solid border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark placeholder-text-muted"
                  />
                </div>
                <div className="w-full sm:w-48">
                  <select
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    className="w-full bg-input-solid border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="SYSTEM_ADMIN">System Admin</option>
                    <option value="ORG_ADMIN">Org Admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="bg-input-solid hover:bg-gray-200 text-text-gray hover:text-text-dark font-medium px-5 py-2 rounded-lg text-sm transition-all cursor-pointer border border-gray-300 hover:border-gray-400"
                >
                  Search
                </button>
              </form>

              {/* Table */}
              <div className="overflow-x-auto lg:overflow-x-visible space-y-4 pb-24 lg:pb-0">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr>
                      <th>Sr. No.</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filteredAdmins = admins
                        .filter((a) => a.role !== 'SUPER_ADMIN')
                        .filter((a) => {
                          const term = searchText.toLowerCase();
                          const matchesSearch =
                            (a.first_name || '').toLowerCase().includes(term) ||
                            (a.last_name || '').toLowerCase().includes(term) ||
                            (a.email || '').toLowerCase().includes(term);
                          const matchesRole = roleFilter === 'ALL' || a.role === roleFilter;
                          return matchesSearch && matchesRole;
                        })
                        .sort((a, b) => b.id - a.id);

                      const pagedAdmins = filteredAdmins.slice((adminPage - 1) * 10, adminPage * 10);

                      return (
                        <>
                          {pagedAdmins.map((admin, idx) => (
                            <tr key={admin.id}>
                              <td className="font-mono text-xs text-text-muted">{(adminPage - 1) * 10 + idx + 1}</td>
                              <td className="font-medium text-text-dark">{admin.first_name} {admin.last_name}</td>
                              <td className="text-text-gray">{admin.email}</td>
                              <td>
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${admin.role === 'SYSTEM_ADMIN' ? 'bg-primary-light text-primary' : 'bg-info-light text-info'}`}>
                                  {admin.role.replace('_', ' ')}
                                </span>
                              </td>
                              <td>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${admin.is_active ? 'bg-success-light/50 text-success' : 'bg-danger-light text-danger'}`}>
                                  {admin.is_active ? 'Active' : 'Disabled'}
                                </span>
                              </td>
                              <td className="text-right">
                                <ActionSplitButton
                                  actions={[
                                    { label: 'Edit Details', to: `/admin/edit/${admin.id}` }
                                  ]}
                                />
                              </td>
                            </tr>
                          ))}
                          {filteredAdmins.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-text-muted">
                                No administrators found in the database.
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })()}
                  </tbody>
                </table>

                {/* Pagination bar */}
                {(() => {
                  const filteredAdmins = admins
                    .filter((a) => a.role !== 'SUPER_ADMIN')
                    .filter((a) => {
                      const term = searchText.toLowerCase();
                      const matchesSearch = 
                        (a.first_name || '').toLowerCase().includes(term) ||
                        (a.last_name || '').toLowerCase().includes(term) ||
                        (a.email || '').toLowerCase().includes(term);
                      const matchesRole = roleFilter === 'ALL' || a.role === roleFilter;
                      return matchesSearch && matchesRole;
                    });

                  const totalCount = filteredAdmins.length;
                  const totalPages = Math.max(Math.ceil(totalCount / 10), 1);
                  const startSrNo = totalCount === 0 ? 0 : (adminPage - 1) * 10 + 1;
                  const endSrNo = Math.min(adminPage * 10, totalCount);

                  return (
                    <ReusablePagination
                      currentPage={adminPage}
                      totalPages={totalPages}
                      onPageChange={setAdminPage}
                      totalItems={totalCount}
                      itemsPerPage={10}
                    />
                  );
                })()}
              </div>
            </div>
          )}

          {/* TAB: SUPER ADMIN - Add Admin Form */}
          {role === 'SUPER_ADMIN' && activeTab === 'admin-add' && (
            <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="text-lg font-bold text-text-dark flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-success" />
                  Add Administrator Account
                </h3>
                <Link to="/admin/list" className="text-xs text-text-muted hover:text-text-dark transition-all">
                  Back to List
                </Link>
              </div>

              {createMsg && (
                <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${createMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                  {createMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                  <span>{createMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleCreateAdmin} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">First Name</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Last Name</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Email Address</label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Password</label>
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Administrative Role</label>
                  <select
                    value={adminRole}
                    onChange={(e) => setAdminRole(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                  >
                    <option value="ORG_ADMIN">Org Admin (Human Resources / Structure)</option>
                    <option value="SYSTEM_ADMIN">System Admin (Health / Backups)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department</label>
                    <select
                      value={adminDept}
                      onChange={(e) => setAdminDept(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                    >
                      <option value="">No Department Assigned</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id.toString()}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation</label>
                    <select
                      value={adminDesig}
                      onChange={(e) => setAdminDesig(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                    >
                      <option value="">No Designation Assigned</option>
                      {designations.map((d) => (
                        <option key={d.id} value={d.id.toString()}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Reporting Manager</label>
                  <select
                    value={adminManager}
                    onChange={(e) => setAdminManager(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                  >
                    <option value="">No Manager Assigned</option>
                    {managers.map((m) => (
                      <option key={m.id} value={m.id.toString()}>{m.first_name} {m.last_name} ({m.role.replace('_', ' ')})</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm">
                  Create Admin Account
                </button>
              </form>
            </div>
          )}

          {/* TAB: SUPER ADMIN - Edit Admin Form */}
          {role === 'SUPER_ADMIN' && activeTab === 'admin-edit' && (
            <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="text-lg font-bold text-text-dark flex items-center gap-2">
                  <Settings className="w-5 h-5 text-success" />
                  Edit Administrator Settings
                </h3>
                <Link to="/admin/list" className="text-xs text-text-muted hover:text-text-dark transition-all">
                  Back to List
                </Link>
              </div>

              {editMsg && (
                <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${editMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                  {editMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                  <span>{editMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleEditAdmin} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">First Name</label>
                    <input
                      type="text"
                      required
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Last Name</label>
                    <input
                      type="text"
                      required
                      value={editLastName}
                      onChange={(e) => setEditLastName(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">New Password (leave blank to keep unchanged)</label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                    placeholder="••••••••"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Administrative Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                  >
                    <option value="ORG_ADMIN">Org Admin (Human Resources / Structure)</option>
                    <option value="SYSTEM_ADMIN">System Admin (Health / Backups)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department</label>
                    <select
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                    >
                      <option value="">No Department Assigned</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id.toString()}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation</label>
                    <select
                      value={editDesig}
                      onChange={(e) => setEditDesig(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                    >
                      <option value="">No Designation Assigned</option>
                      {designations.map((d) => (
                        <option key={d.id} value={d.id.toString()}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Reporting Manager</label>
                  <select
                    value={editManager}
                    onChange={(e) => setEditManager(e.target.value)}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                  >
                    <option value="">No Manager Assigned</option>
                    {managers
                      .filter((m) => m.id !== parseInt(admin_id || '0'))
                      .map((m) => (
                        <option key={m.id} value={m.id.toString()}>{m.first_name} {m.last_name} ({m.role.replace('_', ' ')})</option>
                      ))}
                  </select>
                </div>

                <div className="flex items-center justify-between py-3 border-t border-b border-border">
                  <div>
                    <div className="font-semibold text-text-gray text-sm">Account Status</div>
                    <div className="text-xs text-text-muted">Deactivating the account will block sign-in access.</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditIsActive(!editIsActive)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${editIsActive ? 'bg-success-light/40 text-success border border-success/30' : 'bg-danger-light text-danger border border-danger/30'}`}
                  >
                    {editIsActive ? 'Active' : 'Disabled'}
                  </button>
                </div>

                <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm">
                  Save Settings Changes
                </button>
              </form>
            </div>
          )}

          {/* TAB: SUPER ADMIN - Configurations */}
          {role === 'SUPER_ADMIN' && activeTab === 'configurations' && (
            <div className="space-y-6 max-w-4xl">
              {/* Configurations Sub-Tabs */}
              <div className="flex border-b border-border gap-6">
                <button
                  type="button"
                  onClick={() => setSubConfigTab('thresholds')}
                  className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 ${subConfigTab === 'thresholds' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
                >
                  Threshold Parameters
                </button>
                <button
                  type="button"
                  onClick={() => setSubConfigTab('heuristics')}
                  className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 ${subConfigTab === 'heuristics' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
                >
                  Security Heuristic Rules
                </button>
                <button
                  type="button"
                  onClick={() => setSubConfigTab('alerts')}
                  className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${subConfigTab === 'alerts' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
                >
                  System Alerts
                  {notifications.filter(n => !n.is_read).length > 0 && (
                    <span className="bg-danger text-text-dark text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {notifications.filter(n => !n.is_read).length}
                    </span>
                  )}
                </button>
              </div>

              {/* View 1: Thresholds Form */}
              {subConfigTab === 'thresholds' && (
                <form onSubmit={handleSaveConfig} className="bg-card-bg border border-border rounded-xl p-6 max-w-2xl space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-text-dark">System Threshold Parameters</h3>
                    <p className="text-xs text-text-muted mt-1">Configure parameters that govern ingestion and escalation thresholds.</p>
                  </div>

                  {configSaveMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-start ${configSaveMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {configSaveMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
                      <div className="flex-1">
                        {configSaveMsg.texts.length > 1 ? (
                          <ul className="list-disc pl-4 space-y-1">
                            {configSaveMsg.texts.map((text, idx) => (
                              <li key={idx}>{text}</li>
                            ))}
                          </ul>
                        ) : (
                          <span>{configSaveMsg.texts[0]}</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-border gap-4">
                      <div className="flex-1">
                        <div className="font-medium text-text-gray">Max Upload File Size</div>
                        <div className="text-xs text-text-muted">Restricts maximum document size allowed for ingestion</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                          <button
                            type="button"
                            onClick={() => setMaxUploadSize(Math.max(1, parseInt(maxUploadSize || '0') - 10).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={maxUploadSize}
                            onChange={(e) => setMaxUploadSize(e.target.value)}
                            className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setMaxUploadSize((parseInt(maxUploadSize || '0') + 10).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs text-text-muted w-10">MB</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-3 border-b border-border gap-4">
                      <div className="flex-1">
                        <div className="font-medium text-text-gray">Minimum Approvers Requirement</div>
                        <div className="text-xs text-text-muted">Minimum approvers required to authorize a document</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                          <button
                            type="button"
                            onClick={() => setMinApprovers(Math.max(1, parseInt(minApprovers || '0') - 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={minApprovers}
                            onChange={(e) => setMinApprovers(e.target.value)}
                            className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setMinApprovers((parseInt(minApprovers || '0') + 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs text-text-muted w-10">Users</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-3 border-b border-border gap-4">
                      <div className="flex-1">
                        <div className="font-medium text-text-gray">Maximum Approvers Allowed</div>
                        <div className="text-xs text-text-muted">Limit on selected approvers during ingestion setup</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                          <button
                            type="button"
                            onClick={() => setMaxApprovers(Math.max(1, parseInt(maxApprovers || '0') - 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={maxApprovers}
                            onChange={(e) => setMaxApprovers(e.target.value)}
                            className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setMaxApprovers((parseInt(maxApprovers || '0') + 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs text-text-muted w-10">Users</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-3 border-b border-border gap-4">
                      <div className="flex-1">
                        <div className="font-medium text-text-gray">Escalation Reminders Threshold</div>
                        <div className="text-xs text-text-muted">Days before sending pending document review reminders</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                          <button
                            type="button"
                            onClick={() => setEscalationDays(Math.max(1, parseInt(escalationDays || '0') - 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={escalationDays}
                            onChange={(e) => setEscalationDays(e.target.value)}
                            className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setEscalationDays((parseInt(escalationDays || '0') + 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs text-text-muted w-10">Days</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-3 gap-4">
                      <div className="flex-1">
                        <div className="font-medium text-text-gray">Auto-Escalation Threshold</div>
                        <div className="text-xs text-text-muted">Days before pending approval scales up to Reporting Manager</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-input-solid border border-border rounded-lg overflow-hidden focus-within:border-primary">
                          <button
                            type="button"
                            onClick={() => setAutoEscalationDays(Math.max(1, parseInt(autoEscalationDays || '0') - 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-r border-border transition-all select-none cursor-pointer text-sm"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={autoEscalationDays}
                            onChange={(e) => setAutoEscalationDays(e.target.value)}
                            className="bg-transparent w-16 text-text-dark text-center outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield] font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setAutoEscalationDays((parseInt(autoEscalationDays || '0') + 1).toString())}
                            className="px-3 py-1.5 text-text-muted hover:bg-card-bg hover:text-text-dark border-l border-border transition-all select-none cursor-pointer text-sm"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs text-text-muted w-10">Days</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border flex justify-end">
                    <button
                      type="submit"
                      className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-6 py-2 rounded-lg cursor-pointer transition-all active:scale-[0.98]"
                    >
                      Save Configurations
                    </button>
                  </div>
                </form>
              )}

              {/* View 2: Heuristics Manager */}
              {subConfigTab === 'heuristics' && (
                <div className="space-y-6">
                  {/* Add New Rule Form */}
                  <form onSubmit={handleCreateRule} className="bg-card-bg border border-border rounded-xl p-6 space-y-4">
                    <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Add Security Heuristic Rule</h3>
                    {ruleMsg && (
                      <div className={`p-3 rounded-lg border text-xs flex gap-2 items-center ${ruleMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                        {ruleMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                        <span>{ruleMsg.text}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Rule Type</label>
                        <select
                          value={newRuleType}
                          onChange={(e) => setNewRuleType(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                        >
                          <option value="KEYWORD">Keyword Match</option>
                          <option value="REGEX">Regular Expression (Regex)</option>
                          <option value="BASE64">Base64 Signature Check</option>
                        </select>
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Pattern / Keyword</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newRulePattern}
                            onChange={(e) => setNewRulePattern(e.target.value)}
                            placeholder={newRuleType === 'REGEX' ? 'e.g. (?i)(?:union\\s+select)' : 'e.g. TEST_ATTACK_STRING'}
                            className="flex-1 bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                          />
                          <button
                            type="submit"
                            className="bg-primary hover:bg-primary-hover text-text-dark px-5 rounded-lg text-sm font-semibold transition-all cursor-pointer shrink-0"
                          >
                            Add Rule
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>

                  {/* Rules list */}
                  <ErrorBoundary>
                    <div className="bg-card-bg border border-border rounded-xl overflow-hidden">
                    <div className="p-4 border-b border-border">
                      <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Active Security Heuristics</h3>
                    </div>
                    {heuristicRules.length === 0 ? (
                      <div className="p-8 text-center text-text-muted text-sm">
                        No safety heuristic rules configured in the database.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                              <th className="p-4">Type</th>
                              <th className="p-4">Pattern</th>
                              <th className="p-4">Status</th>
                              <th className="p-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-850 text-text-gray">
                            {heuristicRules.map((rule) => (
                              <tr key={rule.id}>
                                <td>
                                  <span className={`font-mono text-xs px-2 py-0.5 rounded text-[10px] font-bold ${rule.rule_type === 'REGEX' ? 'bg-indigo-950 text-indigo-400' : rule.rule_type === 'BASE64' ? 'bg-amber-950 text-warning' : 'bg-teal-950 text-success'}`}>
                                    {rule.rule_type}
                                  </span>
                                </td>
                                <td className="font-mono text-xs break-all max-w-xs">{rule.pattern}</td>
                                <td>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${rule.status === 'ACTIVE' ? 'bg-success-light/60 text-success border border-success/30' : 'bg-danger-light/60 text-danger border border-danger/30'}`}>
                                    {rule.status === 'ACTIVE' ? 'Active' : 'Pending Review'}
                                  </span>
                                </td>
                                <td className="text-right">
                                  {rule.status === 'PENDING_REVIEW' && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateRuleStatus(rule.id, 'ACTIVE')}
                                      className="text-xs text-success hover:text-success bg-success-light/60 border border-success/30 hover:bg-primary px-3 py-1 rounded-lg cursor-pointer transition-all mr-2"
                                    >
                                      Approve
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                  </ErrorBoundary>
                </div>
              )}

              {/* View 3: Safety Alerts and System Notifications */}
              {subConfigTab === 'alerts' && (
                <div className="bg-card-bg border border-border rounded-xl overflow-hidden space-y-4 p-6">
                  <div>
                    <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Unresolved Safety Alerts</h3>
                    <p className="text-xs text-text-muted mt-1">Automatic alert logs generated by the prompt security model feedback learning loop.</p>
                  </div>
                  
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-text-muted text-sm border border-dashed border-border rounded-xl">
                      No safety alerts or unresolved system notifications.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${notif.is_read ? 'bg-input-solid/40 border-border' : 'bg-danger-light/10 border-danger/30'}`}
                        >
                          <div className="space-y-1">
                            <div className="text-sm text-text-gray">{notif.message}</div>
                            <div className="text-[10px] text-text-muted font-mono">
                              Logged: {new Date(notif.created_at).toLocaleString()}
                            </div>
                          </div>
                          {!notif.is_read && (
                            <button
                              type="button"
                              onClick={() => handleMarkNotificationRead(notif.id)}
                              className="text-[10px] bg-card-bg hover:bg-gray-100 border border-border hover:border-gray-400 text-text-muted hover:text-text-gray font-semibold px-2.5 py-1 rounded cursor-pointer transition-all shrink-0"
                            >
                              Dismiss Alert
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: SYSTEM ADMIN - Health Dashboard */}
          {role === 'SYSTEM_ADMIN' && activeTab === 'health' && (
            <div className="space-y-6">
              {healthError && (
                <div className="bg-danger-light border border-danger/30 rounded-lg p-4 text-danger text-sm flex items-center gap-2 max-w-xl">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{healthError}</span>
                </div>
              )}

              {health && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-card-bg border border-border rounded-xl p-6 text-center">
                    <div className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-2">Overall Node Health</div>
                    <div className={`text-2xl font-bold ${health.status === 'healthy' ? 'text-success' : 'text-danger'}`}>
                      {health.status.toUpperCase()}
                    </div>
                  </div>

                  <div className="bg-card-bg border border-border rounded-xl p-6">
                    <div className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-3">Database status</div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-success text-white" />
                      <span className="text-text-gray font-medium">Postgres/SQLite connection alive</span>
                    </div>
                  </div>

                  <div className="bg-card-bg border border-border rounded-xl p-6">
                    <div className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-2">Doc Storage Disk Space</div>
                    <div className="text-2xl font-bold text-text-dark mb-1">
                      {health.components?.disk_space?.free_percentage}% Free
                    </div>
                    <div className="text-xs text-text-muted">
                      ({(health.components?.disk_space?.free_bytes / (1024 * 1024 * 1024)).toFixed(2)} GB available)
                    </div>
                  </div>
                </div>
              )}

              <button onClick={fetchHealth} className="bg-card-bg border border-border hover:bg-gray-100 text-text-gray font-medium px-4 py-2 rounded-lg cursor-pointer transition-all">
                Refresh Diagnostics
              </button>
            </div>
          )}

          {/* TAB: SYSTEM ADMIN - Backup and Restore */}
          {role === 'SYSTEM_ADMIN' && activeTab === 'backups' && (
            <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-4">
              <h3 className="text-lg font-bold text-text-dark">Manual Backup Controller</h3>
              <p className="text-sm text-text-muted">
                Initiate a complete snapshot containing the relational database, local Qdrant vectors, Whoosh documents search index, and the uploaded repository file assets.
              </p>
              <div className="space-y-2 text-xs text-text-gray">
                <div className="flex justify-between py-1 border-b border-border">
                  <span>Last Automated Backup Run</span>
                  <span className="font-mono text-text-muted">2026-07-06 02:00:00 (Daily Cron)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border">
                  <span>Backup Archive Target</span>
                  <span className="font-mono text-text-muted">./data/backups/</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Last Run Verification status</span>
                  <span className="text-success font-semibold">VALIDATED (SHA256 Match)</span>
                </div>
              </div>
              <button disabled className="w-full bg-primary hover:bg-primary-hover text-white font-medium py-2.5 rounded-lg transition-all opacity-50 cursor-not-allowed">
                Trigger Snapshot Backup
              </button>
            </div>
          )}

          {/* TAB: SHARED - Manage Departments */}
          {activeTab === 'departments' && (role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN' || role === 'ORG_ADMIN') && (
            <div className="space-y-6">
              {deptSubView === 'list' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-text-dark font-sans">Corporate Departments</h3>
                      <p className="text-xs text-text-muted font-sans">Manage departments, view active states, and add new structures.</p>
                    </div>
                    <Link
                      to="/departments/add"
                      className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-4 py-2.5 rounded-lg text-sm text-center transition-all cursor-pointer inline-block"
                    >
                      Add Department
                    </Link>
                  </div>

                  {/* Filters Section */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      setDeptSearchText(deptSearchInput);
                      setDeptPage(1);
                    }}
                    className="flex gap-4 items-center bg-input-solid/40 p-4 border border-border/80 rounded-xl"
                  >
                    <div className="flex-1">
                      <input
                        type="text"
                        value={deptSearchInput}
                        onChange={(e) => setDeptSearchInput(e.target.value)}
                        placeholder="Search department by name..."
                        className="w-full bg-input-solid border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark placeholder-text-muted"
                      />
                    </div>
                    <button
                      type="submit"
                      className="bg-card-bg border border-border hover:bg-input-solid hover:text-text-dark text-text-gray px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  {/* Departments Table */}
                  <div className="overflow-x-auto lg:overflow-x-visible space-y-4 pb-24 lg:pb-0">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-border text-xs text-text-muted uppercase tracking-wider">
                          <th className="py-3.5 px-4 font-semibold">Sr. No.</th>
                          <th className="py-3.5 px-4 font-semibold">Department Name</th>
                          <th className="py-3.5 px-4 font-semibold">Status</th>
                          <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const filteredDepts = departments
                            .filter((d) => (d.name || '').toLowerCase().includes(deptSearchText.toLowerCase()))
                            .sort((a, b) => b.id - a.id);

                          const pagedDepts = filteredDepts.slice((deptPage - 1) * 10, deptPage * 10);

                          return (
                            <>
                              {pagedDepts.map((d, idx) => (
                                <tr key={d.id}>
                                  <td className="font-mono text-xs text-text-muted">{(deptPage - 1) * 10 + idx + 1}</td>
                                  <td className="font-medium text-text-dark">{d.name}</td>
                                  <td>
                                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${d.is_active ? 'bg-success-light/40 text-success border border-success/30' : 'bg-card-bg text-text-muted border border-border'}`}>
                                      {d.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </td>
                                  <td className="text-right">
                                    <ActionSplitButton
                                      actions={[
                                        { label: 'Edit Details', to: `/departments/edit/${d.id}` },
                                        { label: 'Manage Department', to: `/departments/manage/${d.id}`, icon: <Users2 className="w-3.5 h-3.5 text-text-muted" /> }
                                      ]}
                                    />
                                  </td>
                                </tr>
                              ))}
                              {filteredDepts.length === 0 && (
                                <tr>
                                  <td colSpan={4} className="text-center py-8 text-text-muted">
                                    No departments found in the system.
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>

                    {/* Pagination bar */}
                    {(() => {
                      const filteredDepts = departments
                        .filter((d) => (d.name || '').toLowerCase().includes(deptSearchText.toLowerCase()));

                      const totalCount = filteredDepts.length;
                      const totalPages = Math.max(Math.ceil(totalCount / 10), 1);
                      const startSrNo = totalCount === 0 ? 0 : (deptPage - 1) * 10 + 1;
                      const endSrNo = Math.min(deptPage * 10, totalCount);

                      return (
                        <ReusablePagination
                          currentPage={deptPage}
                          totalPages={totalPages}
                          onPageChange={setDeptPage}
                          totalItems={totalCount}
                          itemsPerPage={10}
                        />
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* View: Add Department */}
              {deptSubView === 'add' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Add New Department</h3>
                    <Link
                      to="/departments"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {deptCreateMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${deptCreateMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {deptCreateMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{deptCreateMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleCreateDepartment} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department Name</label>
                      <input
                        type="text"
                        required
                        value={deptName}
                        onChange={(e) => setDeptName(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        placeholder="e.g. Sales, Human Resources"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
                    >
                      Save Department
                    </button>
                  </form>
                </div>
              )}

                             {/* View: Edit Department Details */}
              {deptSubView === 'edit' && (
                <div className="max-w-2xl bg-card-bg border border-border rounded-xl p-6 space-y-6 font-sans">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Edit Department Details</h3>
                    <Link
                      to="/departments"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer font-semibold"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {deptEditMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${deptEditMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {deptEditMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{deptEditMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleUpdateDepartment} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department Name</label>
                      <input
                        type="text"
                        required
                        value={deptEditName}
                        onChange={(e) => setDeptEditName(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department Status</label>
                      <select
                        value={deptEditActive ? 'true' : 'false'}
                        onChange={(e) => setDeptEditActive(e.target.value === 'true')}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary font-sans"
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm font-sans"
                    >
                      Save Department Changes
                    </button>
                  </form>
                </div>
              )}

              {/* View: Manage Department (Heads and Members) */}
              {deptSubView === 'manage' && (
                <div className="space-y-6">
                  {/* Page Header */}
                  {(() => {
                    const activeMainHead = deptHeads.find(h => h.type === 'MAIN' && h.is_active);
                    const headName = activeMainHead ? resolveUserName(activeMainHead.user_id) : 'None';
                    const headEmail = activeMainHead ? resolveUserEmail(activeMainHead.user_id) : 'N/A';
                    const deptObj = departments.find(d => d.id === selectedDeptId);
                    const deptName = deptObj ? deptObj.name : 'Unknown Department';

                    return (
                      <div className="bg-card-bg border border-border rounded-xl p-6 space-y-4 font-sans">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                          <div>
                            <h3 className="text-xl font-extrabold text-text-dark">Manage Department: {deptName}</h3>
                            <p className="text-xs text-text-muted font-sans mt-1">
                              Corporate Department Console
                            </p>
                          </div>
                          <Link
                            to="/departments"
                            className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer font-semibold sm:text-right"
                          >
                            ← Back to Departments List
                          </Link>
                        </div>
                        <div className="bg-input-solid/60 p-4 border border-border/80 rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-sm text-text-gray">
                          <div>
                            <span className="text-text-muted font-bold uppercase tracking-wider text-xs block mb-1">Active Department Head</span>
                            <span className="text-text-dark font-semibold">{headName}</span>
                          </div>
                          <div className="sm:text-right">
                            <span className="text-text-muted font-bold uppercase tracking-wider text-xs block mb-1">Head Email</span>
                            <span className="text-text-gray font-mono text-xs">{headEmail}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Body Content: Heads & Members */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start font-sans">
                    {/* Department Heads Management */}
                    <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                      <div className="border-b border-border pb-4">
                        <h3 className="text-lg font-bold text-text-dark">Department Head Assignment</h3>
                        <p className="text-xs text-text-muted font-sans mt-1">Assign and view leadership roles for this department.</p>
                      </div>

                      {headAssignMsg && (
                        <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${headAssignMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                          {headAssignMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                          <span>{headAssignMsg.text}</span>
                        </div>
                      )}

                      {(() => {
                        const activeMainHead = deptHeads.find(h => h.type === 'MAIN' && h.is_active);
                        const isMainAndExists = headAssignType === 'MAIN' && !!activeMainHead;
                        return (
                          <form onSubmit={handleAssignDepartmentHead} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Select Head</label>
                                <select
                                  required
                                  value={headAssignUserId}
                                  onChange={(e) => setHeadAssignUserId(e.target.value)}
                                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                                >
                                  <option value="">-- Choose User --</option>
                                  {employees
                                    .filter((emp) => emp.department_id === selectedDeptId)
                                    .map((emp) => (
                                      <option key={emp.id} value={emp.id}>
                                        {emp.first_name} {emp.last_name} ({emp.email})
                                      </option>
                                    ))}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Role Type</label>
                                <select
                                  value={headAssignType}
                                  onChange={(e) => setHeadAssignType(e.target.value)}
                                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                                >
                                  <option value="MAIN">MAIN</option>
                                  <option value="DEPUTY">DEPUTY</option>
                                </select>
                              </div>
                            </div>

                            {isMainAndExists && (
                              <p className="text-xs text-warning font-sans">
                                * An active MAIN department head already exists. To change/replace the head, use the Switch form below.
                              </p>
                            )}

                            <button
                              type="submit"
                              disabled={isMainAndExists}
                              className={`w-full font-semibold py-2 rounded-lg transition-all text-sm ${
                                isMainAndExists
                                  ? 'bg-input-solid text-text-muted cursor-not-allowed border border-border'
                                  : 'bg-primary hover:bg-primary-hover text-white cursor-pointer'
                              }`}
                            >
                              Assign Head Role
                            </button>
                          </form>
                        );
                      })()}

                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-text-gray">Assignment History</h4>
                        {deptHeads.length === 0 ? (
                          <p className="text-xs text-text-muted italic">No head assignments found for this department.</p>
                        ) : (
                          <div className="divide-y divide-slate-850">
                            {deptHeads.map((h) => {
                              const name = resolveUserName(h.user_id);
                              const email = resolveUserEmail(h.user_id);
                              return (
                                <div key={h.id} className="py-3 flex justify-between items-center text-sm">
                                  <div>
                                    <p className="font-semibold text-text-dark">{name}</p>
                                    {email && <p className="text-xs text-text-muted font-sans mt-0.5">{email}</p>}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${h.type === 'MAIN' ? 'bg-info-light text-info border border-info/30' : 'bg-input-solid text-text-gray border border-gray-300'}`}>
                                      {h.type}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${h.is_active ? 'bg-success-light text-success border border-emerald-800' : 'bg-danger-light text-danger border border-danger/30'}`}>
                                      {h.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {(() => {
                          const activeMainHead = deptHeads.find(h => h.type === 'MAIN' && h.is_active);
                          if (!activeMainHead) return null;
                          const activeName = resolveUserName(activeMainHead.user_id);
                          return (
                            <div className="bg-input-solid/40 p-4 border border-border rounded-xl space-y-3 mt-4">
                              <h4 className="text-xs font-bold text-text-gray uppercase tracking-wider">Switch MAIN Department Head</h4>
                              <p className="text-xs text-text-muted font-sans">
                                This replaces the active MAIN head (<strong>{activeName}</strong>). The old head remains in the history.
                              </p>
                              <form onSubmit={handleSwitchDepartmentHead} className="flex flex-col sm:flex-row gap-2">
                                <select
                                  required
                                  value={headSwitchUserId}
                                  onChange={(e) => setHeadSwitchUserId(e.target.value)}
                                  className="w-full sm:flex-1 bg-card-bg border border-border rounded-lg p-2 text-text-dark text-sm outline-none focus:border-primary"
                                >
                                  <option value="">-- Choose New Head --</option>
                                  {employees
                                    .filter((emp) => emp.department_id === selectedDeptId && emp.id !== activeMainHead.user_id)
                                    .map((emp) => (
                                      <option key={emp.id} value={emp.id}>
                                        {emp.first_name} {emp.last_name} ({emp.email})
                                      </option>
                                    ))}
                                </select>
                                <button
                                  type="submit"
                                  className="bg-purple-600 hover:bg-purple-500 text-text-dark font-semibold px-4 py-2.5 rounded-lg text-xs transition-all cursor-pointer shrink-0"
                                >
                                  Switch Head
                                </button>
                              </form>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Department Members List */}
                    <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                      <div className="border-b border-border pb-4">
                        <h3 className="text-lg font-bold text-text-dark">Department Members</h3>
                        <p className="text-xs text-text-muted font-sans mt-1">Directory of employees belonging to this department.</p>
                      </div>

                      {(() => {
                        const members = employees.filter(emp => emp.department_id === selectedDeptId);
                        return (
                          <div className="space-y-3">
                            <h4 className="text-sm font-bold text-text-gray font-sans">Active Employees</h4>
                            {members.length === 0 ? (
                              <p className="text-xs text-text-muted italic">No employees assigned to this department.</p>
                            ) : (
                              <div className="divide-y divide-slate-850 max-h-[500px] overflow-y-auto pr-1">
                                {members.map((emp) => {
                                  const desigName = designations.find(d => d.id === emp.designation_id)?.name || 'Standard Employee';
                                  return (
                                    <div key={emp.id} className="py-3 flex justify-between items-center text-sm gap-2">
                                      <div className="flex-1 min-w-0 pr-2">
                                        <p className="font-semibold text-text-dark truncate">{emp.first_name} {emp.last_name}</p>
                                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-text-muted font-sans mt-0.5">
                                          <span className="truncate">{emp.email}</span>
                                          <span>•</span>
                                          <span className="text-blue-400 font-semibold truncate">{desigName}</span>
                                        </div>
                                      </div>
                                      <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider shrink-0 ${emp.is_active ? 'bg-success-light text-success border border-success/30' : 'bg-input-solid text-text-muted border border-gray-300'}`}>
                                        {emp.is_active ? 'Active' : 'Inactive'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: SHARED - Manage Designations */}
          {activeTab === 'designations' && (role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN' || role === 'ORG_ADMIN') && (
            <div className="space-y-6">
              {desigSubView === 'list' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-text-dark font-sans">Corporate Designations</h3>
                      <p className="text-xs text-text-muted font-sans">Manage employee designations, job titles, and active statuses.</p>
                    </div>
                    <Link
                      to="/designations/add"
                      className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-4 py-2.5 rounded-lg text-sm text-center transition-all cursor-pointer inline-block"
                    >
                      Add Designation
                    </Link>
                  </div>

                  {/* Filters Section */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      setDesigSearchText(desigSearchInput);
                      setDesigPage(1);
                    }}
                    className="flex gap-4 items-center bg-input-solid/40 p-4 border border-border/80 rounded-xl"
                  >
                    <div className="flex-1">
                      <input
                        type="text"
                        value={desigSearchInput}
                        onChange={(e) => setDesigSearchInput(e.target.value)}
                        placeholder="Search designation by name..."
                        className="w-full bg-input-solid border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark placeholder-text-muted"
                      />
                    </div>
                    <button
                      type="submit"
                      className="bg-card-bg border border-border hover:bg-input-solid hover:text-text-dark text-text-gray px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  {/* Designations Table */}
                  <div className="overflow-x-auto lg:overflow-x-visible space-y-4 pb-24 lg:pb-0">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-border text-xs text-text-muted uppercase tracking-wider">
                          <th className="py-3.5 px-4 font-semibold">Sr. No.</th>
                          <th className="py-3.5 px-4 font-semibold">Designation Name</th>
                          <th className="py-3.5 px-4 font-semibold">Status</th>
                          <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const filteredDesigs = designations
                            .filter((d) => (d.name || '').toLowerCase().includes(desigSearchText.toLowerCase()))
                            .sort((a, b) => b.id - a.id);

                          const pagedDesigs = filteredDesigs.slice((desigPage - 1) * 10, desigPage * 10);

                          return (
                            <>
                              {pagedDesigs.map((d, idx) => (
                                <tr key={d.id}>
                                  <td className="font-mono text-xs text-text-muted">{(desigPage - 1) * 10 + idx + 1}</td>
                                  <td className="font-medium text-text-dark">{d.name}</td>
                                  <td>
                                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${d.is_active ? 'bg-success-light/40 text-success border border-success/30' : 'bg-card-bg text-text-muted border border-border'}`}>
                                      {d.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </td>
                                  <td className="text-right">
                                    <ActionSplitButton
                                      actions={[
                                        { label: 'Edit Details', to: `/designations/edit/${d.id}` }
                                      ]}
                                    />
                                  </td>
                                </tr>
                              ))}
                              {filteredDesigs.length === 0 && (
                                <tr>
                                  <td colSpan={4} className="text-center py-8 text-text-muted">
                                    No designations found in the system.
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>

                    {/* Pagination bar */}
                    {(() => {
                      const filteredDesigs = designations
                        .filter((d) => (d.name || '').toLowerCase().includes(desigSearchText.toLowerCase()));

                      const totalCount = filteredDesigs.length;
                      const totalPages = Math.max(Math.ceil(totalCount / 10), 1);
                      const startSrNo = totalCount === 0 ? 0 : (desigPage - 1) * 10 + 1;
                      const endSrNo = Math.min(desigPage * 10, totalCount);

                      return (
                        <ReusablePagination
                          currentPage={desigPage}
                          totalPages={totalPages}
                          onPageChange={setDesigPage}
                          totalItems={totalCount}
                          itemsPerPage={10}
                        />
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* View: Add Designation */}
              {desigSubView === 'add' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Add New Designation</h3>
                    <Link
                      to="/designations"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {desigCreateMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${desigCreateMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {desigCreateMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{desigCreateMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleCreateDesignation} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation Name</label>
                      <input
                        type="text"
                        required
                        value={desigName}
                        onChange={(e) => setDesigName(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        placeholder="e.g. Sales Manager, Senior Software Engineer"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
                    >
                      Save Designation
                    </button>
                  </form>
                </div>
              )}

              {/* View: Edit Designation */}
              {desigSubView === 'edit' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Edit Designation</h3>
                    <Link
                      to="/designations"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {desigEditMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${desigEditMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {desigEditMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{desigEditMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleUpdateDesignation} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation Name</label>
                      <input
                        type="text"
                        required
                        value={desigEditName}
                        onChange={(e) => setDesigEditName(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation Status</label>
                      <select
                        value={desigEditActive ? 'true' : 'false'}
                        onChange={(e) => setDesigEditActive(e.target.value === 'true')}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
                    >
                      Save Designation Changes
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB: SHARED - Manage Teams */}
          {activeTab === 'teams' && (role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN' || role === 'ORG_ADMIN') && (
            <div className="space-y-6">
              {teamSubView === 'list' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-text-dark font-sans">Corporate Teams</h3>
                      <p className="text-xs text-text-muted font-sans">Manage corporate teams, assign leads, and construct memberships.</p>
                    </div>
                    <Link
                      to="/teams/add"
                      className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-4 py-2.5 rounded-lg text-sm text-center transition-all cursor-pointer inline-block font-semibold"
                    >
                      Add Team
                    </Link>
                  </div>

                  {/* Filters Section */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      setTeamSearchText(teamSearchInput);
                      setTeamPage(1);
                    }}
                    className="flex gap-4 items-center bg-input-solid/40 p-4 border border-border/80 rounded-xl"
                  >
                    <div className="flex-1 max-w-md">
                      <input
                        type="text"
                        value={teamSearchInput}
                        onChange={(e) => setTeamSearchInput(e.target.value)}
                        placeholder="Search teams by name..."
                        className="w-full bg-input-solid border border-border rounded-lg px-3 py-2 text-sm text-text-dark outline-none focus:border-primary font-sans"
                      />
                    </div>
                    <button
                      type="submit"
                      className="bg-card-bg border border-border hover:bg-gray-100 hover:text-text-dark text-text-gray px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer shrink-0 font-sans"
                    >
                      Search
                    </button>
                  </form>

                  {/* Teams Table */}
                  <div className="overflow-x-auto lg:overflow-x-visible space-y-4 pb-24 lg:pb-0">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-border text-xs text-text-muted uppercase tracking-wider">
                          <th className="py-3.5 px-4 font-semibold">Sr. No.</th>
                          <th className="py-3.5 px-4 font-semibold">Team Name</th>
                          <th className="py-3.5 px-4 font-semibold">Department</th>
                          <th className="py-3.5 px-4 font-semibold">Status</th>
                          <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const filteredTeams = teams
                            .filter((t) => (t.name || '').toLowerCase().includes(teamSearchText.toLowerCase()))
                            .sort((a, b) => b.id - a.id);

                          const pagedTeams = filteredTeams.slice((teamPage - 1) * 10, teamPage * 10);

                          return (
                            <>
                              {pagedTeams.map((t, idx) => {
                                const deptName = departments.find(d => d.id === t.department_id)?.name || 'Unknown';
                                return (
                                  <tr key={t.id}>
                                    <td className="font-mono text-xs text-text-muted">{(teamPage - 1) * 10 + idx + 1}</td>
                                    <td className="font-semibold text-text-dark">{t.name}</td>
                                    <td className="text-text-gray">{deptName}</td>
                                    <td>
                                      <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${t.is_active ? 'bg-success-light text-success border border-success/30' : 'bg-input-solid text-text-muted border border-gray-300'}`}>
                                        {t.is_active ? 'Active' : 'Inactive'}
                                      </span>
                                    </td>
                                    <td className="text-right">
                                      <ActionSplitButton
                                        actions={[
                                          { label: 'Edit Details', to: `/teams/edit/${t.id}` },
                                          { label: 'Manage Team', to: `/teams/manage/${t.id}`, icon: <Users2 className="w-3.5 h-3.5 text-text-muted" /> }
                                        ]}
                                      />
                                    </td>
                                  </tr>
                                );
                              })}

                              {filteredTeams.length === 0 && (
                                <tr>
                                  <td colSpan={5} className="py-8 text-center text-text-muted italic">
                                    No teams found in the system.
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  {(() => {
                    const totalTeams = teams.filter((t) => (t.name || '').toLowerCase().includes(teamSearchText.toLowerCase())).length;
                    const maxPage = Math.ceil(totalTeams / 10) || 1;
                    return (
                      <ReusablePagination
                        currentPage={teamPage}
                        totalPages={maxPage}
                        onPageChange={setTeamPage}
                        totalItems={totalTeams}
                        itemsPerPage={10}
                      />
                    );
                  })()}
                </div>
              )}

              {/* View: Add Team */}
              {teamSubView === 'add' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark font-sans">Add New Team</h3>
                    <Link
                      to="/teams"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {teamCreateMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${teamCreateMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {teamCreateMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{teamCreateMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleCreateTeam} className="space-y-4 font-sans">
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Team Name</label>
                      <input
                        type="text"
                        required
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        placeholder="e.g. Frontend Engineering, Product Design"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department</label>
                      <select
                        required
                        value={teamDeptId}
                        onChange={(e) => setTeamDeptId(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      >
                        <option value="">-- Choose Department --</option>
                        {departments.filter(d => d.is_active).map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
                    >
                      Save Team
                    </button>
                  </form>
                </div>
              )}

                     {/* View: Edit Team Details */}
              {teamSubView === 'edit' && (
                <div className="max-w-2xl bg-card-bg border border-border rounded-xl p-6 space-y-6 font-sans">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Edit Team Details</h3>
                    <Link
                      to="/teams"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer font-semibold"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {teamEditMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${teamEditMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {teamEditMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{teamEditMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleUpdateTeam} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Team Name</label>
                      <input
                        type="text"
                        required
                        value={teamEditName}
                        onChange={(e) => setTeamEditName(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department</label>
                      <select
                        required
                        value={teamEditDeptId}
                        onChange={(e) => setTeamEditDeptId(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary font-sans"
                      >
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Team Status</label>
                      <select
                        value={teamEditActive ? 'true' : 'false'}
                        onChange={(e) => setTeamEditActive(e.target.value === 'true')}
                        className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm font-sans"
                    >
                      Save Team Changes
                    </button>
                  </form>
                </div>
              )}

              {/* View: Manage Team (Leads and Members) */}
              {teamSubView === 'manage' && (
                <div className="space-y-6">
                  {/* Page Header */}
                  {(() => {
                    const activeMainLead = teamLeads.find(l => l.type === 'MAIN' && l.is_active);
                    const leadName = activeMainLead ? resolveUserName(activeMainLead.user_id) : 'None';
                    const leadDept = activeMainLead ? resolveUserDeptName(activeMainLead.user_id) : 'N/A';
                    const teamObj = teams.find(t => t.id === selectedTeamId);
                    const teamName = teamObj ? teamObj.name : 'Unknown Team';
                    const teamDeptName = teamObj ? (departments.find(d => d.id === teamObj.department_id)?.name || 'Unknown') : 'Unknown';

                    return (
                      <div className="bg-card-bg border border-border rounded-xl p-6 space-y-4 font-sans">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                          <div>
                            <h3 className="text-xl font-extrabold text-text-dark">Manage Team: {teamName}</h3>
                            <p className="text-xs text-text-muted font-sans mt-1">
                              Department: <strong className="text-success">{teamDeptName}</strong>
                            </p>
                          </div>
                          <Link
                            to="/teams"
                            className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer font-semibold sm:text-right"
                          >
                            ← Back to Teams List
                          </Link>
                        </div>
                        <div className="bg-input-solid/60 p-4 border border-border/80 rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-sm text-text-gray">
                          <div>
                            <span className="text-text-muted font-bold uppercase tracking-wider text-xs block mb-1">Active Team Lead</span>
                            <span className="text-text-dark font-semibold">{leadName}</span>
                          </div>
                          <div className="sm:text-right">
                            <span className="text-text-muted font-bold uppercase tracking-wider text-xs block mb-1">Lead Department</span>
                            <span className="text-success font-semibold">{leadDept}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Body Content: Leads & Members */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start font-sans">
                    {/* Team Leads Assignment */}
                    <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                      <div className="border-b border-border pb-4">
                        <h3 className="text-lg font-bold text-text-dark">Team Leads</h3>
                        <p className="text-xs text-text-muted font-sans mt-1">Assign and view leadership roles for this team.</p>
                      </div>

                      {leadAssignMsg && (
                        <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${leadAssignMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                          {leadAssignMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                          <span>{leadAssignMsg.text}</span>
                        </div>
                      )}

                      {(() => {
                        const activeMainLead = teamLeads.find(l => l.type === 'MAIN' && l.is_active);
                        const isMainAndExists = leadAssignType === 'MAIN' && !!activeMainLead;
                        return (
                          <form onSubmit={handleAssignTeamLead} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Select Lead</label>
                                <select
                                  required
                                  value={leadAssignUserId}
                                  onChange={(e) => setLeadAssignUserId(e.target.value)}
                                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                                >
                                  <option value="">-- Choose User --</option>
                                  {employees
                                    .filter((emp) => teamMembers.some(tm => tm.user_id === emp.id && tm.is_active))
                                    .map((emp) => (
                                      <option key={emp.id} value={emp.id}>
                                        {emp.first_name} {emp.last_name} ({emp.email})
                                      </option>
                                    ))}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Role Type</label>
                                <select
                                  value={leadAssignType}
                                  onChange={(e) => setLeadAssignType(e.target.value)}
                                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                                >
                                  <option value="MAIN">MAIN</option>
                                  <option value="DEPUTY">DEPUTY</option>
                                </select>
                              </div>
                            </div>

                            {isMainAndExists && (
                              <p className="text-xs text-warning font-sans">
                                * An active MAIN team lead already exists. To change/replace the lead, use the Switch form below.
                              </p>
                            )}

                            <button
                              type="submit"
                              disabled={isMainAndExists}
                              className={`w-full font-semibold py-2 rounded-lg transition-all text-sm ${
                                isMainAndExists
                                  ? 'bg-input-solid text-text-muted cursor-not-allowed border border-border'
                                  : 'bg-primary hover:bg-primary-hover text-white cursor-pointer'
                              }`}
                            >
                              Assign Lead Role
                            </button>
                          </form>
                        );
                      })()}

                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-text-gray">Current Leads</h4>
                        {teamLeads.length === 0 ? (
                          <p className="text-xs text-text-muted italic">No lead assignments found for this team.</p>
                        ) : (
                          <div className="divide-y divide-slate-850">
                            {teamLeads.map((l) => {
                              const name = resolveUserName(l.user_id);
                              const email = resolveUserEmail(l.user_id);
                              return (
                                <div key={l.id} className="py-3 flex justify-between items-center text-sm">
                                  <div>
                                    <p className="font-semibold text-text-dark">{name}</p>
                                    {email && <p className="text-xs text-text-muted font-sans mt-0.5">{email}</p>}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${l.type === 'MAIN' ? 'bg-info-light text-info border border-info/30' : 'bg-input-solid text-text-gray border border-gray-300'}`}>
                                      {l.type}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${l.is_active ? 'bg-success-light text-success border border-emerald-800' : 'bg-danger-light text-danger border border-danger/30'}`}>
                                      {l.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {(() => {
                          const activeMainLead = teamLeads.find(l => l.type === 'MAIN' && l.is_active);
                          if (!activeMainLead) return null;
                          const activeName = resolveUserName(activeMainLead.user_id);
                          return (
                            <div className="bg-input-solid/40 p-4 border border-border rounded-xl space-y-3 mt-4">
                              <h4 className="text-xs font-bold text-text-gray uppercase tracking-wider">Switch MAIN Team Lead</h4>
                              <p className="text-xs text-text-muted font-sans">
                                This replaces the active MAIN lead (<strong>{activeName}</strong>). The old lead remains in the history.
                              </p>
                              <form onSubmit={handleSwitchTeamLead} className="flex flex-col sm:flex-row gap-2">
                                <select
                                  required
                                  value={leadSwitchUserId}
                                  onChange={(e) => setLeadSwitchUserId(e.target.value)}
                                  className="w-full sm:flex-1 bg-card-bg border border-border rounded-lg p-2 text-text-dark text-sm outline-none focus:border-primary"
                                >
                                  <option value="">-- Choose New Lead --</option>
                                  {employees
                                    .filter((emp) => teamMembers.some(tm => tm.user_id === emp.id && tm.is_active) && emp.id !== activeMainLead.user_id)
                                    .map((emp) => (
                                      <option key={emp.id} value={emp.id}>
                                        {emp.first_name} {emp.last_name} ({emp.email})
                                      </option>
                                    ))}
                                </select>
                                <button
                                  type="submit"
                                  className="bg-purple-600 hover:bg-purple-500 text-text-dark font-semibold px-4 py-2.5 rounded-lg text-xs transition-all cursor-pointer shrink-0"
                                >
                                  Switch Lead
                                </button>
                              </form>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Team Members Management */}
                    <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                      <div className="border-b border-border pb-4">
                        <h3 className="text-lg font-bold text-text-dark">Team Members</h3>
                        <p className="text-xs text-text-muted font-sans mt-1">Manage active membership directory for this team.</p>
                      </div>

                      {memberAddMsg && (
                        <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${memberAddMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                          {memberAddMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                          <span>{memberAddMsg.text}</span>
                        </div>
                      )}

                      <form onSubmit={handleAddTeamMember} className="flex flex-col sm:flex-row gap-3">
                        <div className="w-full sm:flex-1">
                          <select
                            required
                            value={memberAddUserId}
                            onChange={(e) => setMemberAddUserId(e.target.value)}
                            className="w-full bg-input-solid border border-border rounded-lg p-2 text-text-dark outline-none focus:border-primary text-sm"
                          >
                            <option value="">-- Select Employee --</option>
                            {employees.map((emp) => (
                              <option key={emp.id} value={emp.id}>
                                {emp.first_name} {emp.last_name} ({emp.email})
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="submit"
                          className="bg-primary hover:bg-primary-hover text-white font-semibold px-4 py-2.5 rounded-lg text-sm transition-all cursor-pointer shrink-0"
                        >
                          Add Member
                        </button>
                      </form>

                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-text-gray font-sans">Active Members</h4>
                        {teamMembers.length === 0 ? (
                          <p className="text-xs text-text-muted italic">No active members in this team.</p>
                        ) : (
                          <div className="divide-y divide-slate-850 max-h-96 overflow-y-auto pr-1">
                            {teamMembers.map((m) => {
                              const name = resolveUserName(m.user_id);
                              const email = resolveUserEmail(m.user_id);
                              const deptName = resolveUserDeptName(m.user_id);
                              return (
                                <div key={m.id} className="py-2.5 flex justify-between items-center text-sm gap-2">
                                  <div className="flex-1 min-w-0 pr-2">
                                    <p className="font-semibold text-text-dark truncate">{name}</p>
                                    <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-text-muted font-sans mt-0.5">
                                      {email && <span className="truncate">{email}</span>}
                                      <span>•</span>
                                      <span className="text-success font-semibold truncate">{deptName}</span>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleRemoveTeamMember(m.user_id)}
                                    className="bg-danger-light hover:bg-red-900 border border-danger/30 text-danger hover:text-danger font-semibold px-2.5 py-1 rounded text-xs transition-all cursor-pointer shrink-0"
                                  >
                                    Remove
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: SHARED - Manage Employees Directory */}
          {activeTab === 'employees' && (role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN' || role === 'ORG_ADMIN') && (
            <div className="space-y-6">
              {employeeSubView === 'list' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-text-dark font-sans">Active Employees Directory</h3>
                      <p className="text-xs text-text-muted font-sans">List of corporate members and hierarchy profiles.</p>
                    </div>
                    <Link
                      to="/employees/add"
                      className="bg-primary hover:bg-primary-hover text-text-dark font-medium px-4 py-2.5 rounded-lg text-sm text-center transition-all cursor-pointer inline-block"
                    >
                      Add Employee
                    </Link>
                  </div>

                  {/* Filters Section */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      setEmpSearchText(empSearchInput);
                      setEmpDeptFilter(empDeptInput);
                      setEmpDesigFilter(empDesigInput);
                      setEmpPage(1);
                    }}
                    className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center bg-slate-955/40 p-4 border border-border/80 rounded-xl"
                  >
                    <div className="flex-1">
                      <input
                        type="text"
                        value={empSearchInput}
                        onChange={(e) => setEmpSearchInput(e.target.value)}
                        placeholder="Search employee by name or email..."
                        className="w-full bg-input-solid border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark placeholder-text-muted"
                      />
                    </div>

                    {/* Department Dropdown Filter */}
                    <div className="w-full sm:w-48">
                      <select
                        value={empDeptInput}
                        onChange={(e) => setEmpDeptInput(e.target.value)}
                        className="w-full bg-slate-955 border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark"
                      >
                        <option value="ALL">All Departments</option>
                        {departments.map((d: any) => (
                          <option key={d.id} value={d.id.toString()}>{d.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Designation Dropdown Filter */}
                    <div className="w-full sm:w-48">
                      <select
                        value={empDesigInput}
                        onChange={(e) => setEmpDesigInput(e.target.value)}
                        className="w-full bg-slate-955 border border-border focus:border-primary outline-none rounded-lg px-3 py-2 text-sm text-text-dark"
                      >
                        <option value="ALL">All Designations</option>
                        {designations.map((d: any) => (
                          <option key={d.id} value={d.id.toString()}>{d.name}</option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="bg-card-bg border border-border hover:bg-input-solid hover:text-text-dark text-text-gray px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  {/* Employee Directory Table */}
                  <div className="overflow-x-auto lg:overflow-x-visible space-y-4 pb-24 lg:pb-0">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-border text-xs text-text-muted uppercase tracking-wider">
                          <th className="py-3.5 px-4 font-semibold">Sr. No.</th>
                          <th className="py-3.5 px-4 font-semibold">Employee Name</th>
                          <th className="py-3.5 px-4 font-semibold">Email Address</th>
                          <th className="py-3.5 px-4 font-semibold">Department</th>
                          <th className="py-3.5 px-4 font-semibold">Designation</th>
                          <th className="py-3.5 px-4 font-semibold">Reporting Manager</th>
                          <th className="py-3.5 px-4 font-semibold">Status</th>
                          <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const filteredEmps = employees
                            .filter((emp) => {
                              const term = empSearchText.toLowerCase();
                              const matchesSearch =
                                (emp.first_name || '').toLowerCase().includes(term) ||
                                (emp.last_name || '').toLowerCase().includes(term) ||
                                (emp.email || '').toLowerCase().includes(term);
                              const matchesDept = empDeptFilter === 'ALL' || emp.department_id === parseInt(empDeptFilter);
                              const matchesDesig = empDesigFilter === 'ALL' || emp.designation_id === parseInt(empDesigFilter);
                              return matchesSearch && matchesDept && matchesDesig;
                            })
                            .sort((a, b) => b.id - a.id);

                          const pagedEmps = filteredEmps.slice((empPage - 1) * 10, empPage * 10);

                          return (
                            <>
                              {pagedEmps.map((emp, idx) => {
                                const deptName = departments.find(d => d.id === emp.department_id)?.name || 'Administration';
                                const desigName = designations.find(d => d.id === emp.designation_id)?.name || 'System admin';
                                const mgr = managers.find(m => m.id === emp.reporting_manager_id);
                                const mgrName = mgr ? `${mgr.first_name} ${mgr.last_name}` : 'Self';

                                return (
                                  <tr key={emp.id}>
                                    <td className="font-mono text-xs text-text-muted">{(empPage - 1) * 10 + idx + 1}</td>
                                    <td className="font-medium text-text-dark">
                                      {emp.first_name} {emp.last_name}
                                    </td>
                                    <td className="text-text-gray font-mono text-xs">
                                      {emp.email}
                                    </td>
                                    <td className="text-text-muted">{deptName}</td>
                                    <td className="text-text-muted">{desigName}</td>
                                    <td className="text-text-muted">{mgrName}</td>
                                    <td>
                                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${emp.is_active ? 'bg-success-light/40 text-success border border-success/30' : 'bg-card-bg text-text-muted border border-border'}`}>
                                        {emp.is_active ? 'Active' : 'Inactive'}
                                      </span>
                                    </td>
                                    <td className="text-right">
                                      <ActionSplitButton
                                        actions={[
                                          { label: 'Edit Details', to: `/employees/edit/${emp.id}` }
                                        ]}
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                              {filteredEmps.length === 0 && (
                                <tr>
                                  <td colSpan={8} className="text-center py-8 text-text-muted">
                                    No employees found in the corporate directory.
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>

                    {/* Pagination bar */}
                    {(() => {
                      const filteredEmps = employees
                        .filter((emp) => {
                          const term = empSearchText.toLowerCase();
                          const matchesSearch = 
                            (emp.first_name || '').toLowerCase().includes(term) ||
                            (emp.last_name || '').toLowerCase().includes(term) ||
                            (emp.email || '').toLowerCase().includes(term);
                          const matchesDept = empDeptFilter === 'ALL' || emp.department_id === parseInt(empDeptFilter);
                          const matchesDesig = empDesigFilter === 'ALL' || emp.designation_id === parseInt(empDesigFilter);
                          return matchesSearch && matchesDept && matchesDesig;
                        });

                      const totalCount = filteredEmps.length;
                      const totalPages = Math.max(Math.ceil(totalCount / 10), 1);
                      const startSrNo = totalCount === 0 ? 0 : (empPage - 1) * 10 + 1;
                      const endSrNo = Math.min(empPage * 10, totalCount);

                      return (
                        <ReusablePagination
                          currentPage={empPage}
                          totalPages={totalPages}
                          onPageChange={setEmpPage}
                          totalItems={totalCount}
                          itemsPerPage={10}
                        />
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* View: Add Employee Form */}
              {employeeSubView === 'add' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 max-w-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Add New Employee</h3>
                    <Link
                      to="/employees"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {empCreateMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${empCreateMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {empCreateMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{empCreateMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleCreateEmployee} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">First Name</label>
                        <input
                          type="text"
                          required
                          value={empFirstName}
                          onChange={(e) => setEmpFirstName(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Last Name</label>
                        <input
                          type="text"
                          required
                          value={empLastName}
                          onChange={(e) => setEmpLastName(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Email Address</label>
                        <input
                          type="email"
                          required
                          value={empEmail}
                          onChange={(e) => setEmpEmail(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Password</label>
                        <input
                          type="password"
                          required
                          value={empPassword}
                          onChange={(e) => setEmpPassword(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department</label>
                        <select
                          value={empDeptId}
                          onChange={(e) => setEmpDeptId(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          {departments.map((d: any) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation</label>
                        <select
                          value={empDesigId}
                          onChange={(e) => setEmpDesigId(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          {designations.map((d: any) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Reporting Manager</label>
                        <select
                          value={empManagerId}
                          onChange={(e) => setEmpManagerId(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          {managers.map((m: any) => (
                            <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
                    >
                      Save New Employee
                    </button>
                  </form>
                </div>
              )}

              {/* View: Edit Employee Form */}
              {employeeSubView === 'edit' && (
                <div className="bg-card-bg border border-border rounded-xl p-6 max-w-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="text-lg font-bold text-text-dark">Edit Employee Details</h3>
                    <Link
                      to="/employees"
                      className="text-xs text-text-muted hover:text-text-dark transition-all cursor-pointer"
                    >
                      ← Back to List
                    </Link>
                  </div>

                  {empEditMsg && (
                    <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${empEditMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                      {empEditMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                      <span>{empEditMsg.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleUpdateEmployee} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">First Name</label>
                        <input
                          type="text"
                          required
                          value={empEditFirstName}
                          onChange={(e) => setEmpEditFirstName(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Last Name</label>
                        <input
                          type="text"
                          required
                          value={empEditLastName}
                          onChange={(e) => setEmpEditLastName(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">New Password (Optional)</label>
                        <input
                          type="password"
                          value={empEditPassword}
                          onChange={(e) => setEmpEditPassword(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                          placeholder="Leave blank to keep current password"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Account Status</label>
                        <select
                          value={empEditActive ? 'true' : 'false'}
                          onChange={(e) => setEmpEditActive(e.target.value === 'true')}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          <option value="true">Active</option>
                          <option value="false">Inactive</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Department</label>
                        <select
                          value={empEditDeptId}
                          onChange={(e) => setEmpEditDeptId(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          {departments.map((d: any) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Designation</label>
                        <select
                          value={empEditDesigId}
                          onChange={(e) => setEmpEditDesigId(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          {designations.map((d: any) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Reporting Manager</label>
                        <select
                          value={empEditManagerId}
                          onChange={(e) => setEmpEditManagerId(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                        >
                          {managers.filter((m: any) => m.id !== selectedEmployeeId).map((m: any) => (
                            <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm"
                    >
                      Save Employee Changes
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}



          {/* TAB: STANDARD USER - Sessions Placeholder */}
          {role === 'USER' && activeTab === 'sessions' && (
            <div className="bg-card-bg border border-border rounded-xl p-8 max-w-xl text-center space-y-4 animate-in fade-in duration-200">
              <MessageSquare className="w-12 h-12 text-success mx-auto" />
              <h3 className="text-lg font-bold text-text-dark">AI Intelligence Sessions</h3>
              <p className="text-sm text-text-muted">
                The offline Retrieval-Augmented Generation (RAG) chat sessions feed, citation card inspector, and vector parsing tools will be connected in Steps 4 and 5.
              </p>
              <div className="p-3 bg-input-solid/80 border border-border rounded-lg text-left text-xs text-text-muted">
                <span className="font-semibold text-text-muted block mb-1">Stack Status:</span>
                Ollama model weights `nomic-embed-text` and local inference router served via SQLite schemas verified.
              </div>
            </div>
          )}

          {/* TAB: SHARED - Documents and Approvals console */}
          {activeTab === 'documents' && (
            <div className="space-y-6 max-w-5xl animate-in fade-in duration-200">
              {/* Document Sub-Tabs */}
              <div className="flex border-b border-border gap-6">
                <button
                  type="button"
                  onClick={() => setActiveDocumentTab('my-docs')}
                  className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 ${activeDocumentTab === 'my-docs' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
                >
                  My Documents
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocumentTab('upload')}
                  className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 ${activeDocumentTab === 'upload' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
                >
                  <Plus className="w-4 h-4" />
                  Upload Document
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocumentTab('pending-reviews')}
                  className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${activeDocumentTab === 'pending-reviews' ? 'border-primary text-success' : 'border-transparent text-text-muted hover:text-text-gray'}`}
                >
                  Pending Reviews
                  {pendingApprovals.length > 0 && (
                    <span className="bg-amber-600 text-text-dark text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-pulse">
                      {pendingApprovals.length}
                    </span>
                  )}
                </button>
              </div>

              {/* VIEW 1: MY DOCUMENTS */}
              {activeDocumentTab === 'my-docs' && (
                <div className="space-y-4">
                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-3 bg-card-bg border border-border rounded-xl p-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-3 w-4 h-4 text-text-muted" />
                      <input
                        type="text"
                        placeholder="Search documents by title..."
                        value={searchDocQuery}
                        onChange={(e) => setSearchDocQuery(e.target.value)}
                        className="w-full bg-input-solid border border-border rounded-lg py-2 pl-10 pr-4 text-text-gray outline-none focus:border-primary text-sm"
                      />
                    </div>
                    <select
                      value={filterDocStatus}
                      onChange={(e) => setFilterDocStatus(e.target.value)}
                      className="bg-input-solid border border-border rounded-lg px-4 py-2 text-text-gray outline-none focus:border-primary text-sm cursor-pointer"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PENDING">Pending Approval</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>

                  {/* Documents List */}
                  <div className="bg-card-bg border border-border rounded-xl overflow-hidden">
                    {userDocuments.filter(d => 
                      (filterDocStatus === 'ALL' || d.status === filterDocStatus) &&
                      d.title.toLowerCase().includes(searchDocQuery.toLowerCase())
                    ).length === 0 ? (
                      <div className="p-12 text-center text-text-muted text-sm">
                        No documents found in your access scope.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                              <th className="p-4">Document Title</th>
                              <th className="p-4">Created Date</th>
                              <th className="p-4">Status</th>
                              <th className="p-4">Owner ID</th>
                              <th className="p-4 font-mono text-xs">Content Hash</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-850 text-text-gray">
                            {userDocuments
                              .filter((d) =>
                                (filterDocStatus === 'ALL' || d.status === filterDocStatus) &&
                                d.title.toLowerCase().includes(searchDocQuery.toLowerCase())
                              )
                              .map((doc) => (
                                <tr key={doc.id}>
                                  <td className="font-medium flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-text-muted shrink-0" />
                                    <span className="truncate max-w-xs">{doc.title}</span>
                                  </td>
                                  <td className="text-xs text-text-muted">
                                    {new Date(doc.created_at).toLocaleDateString()}
                                  </td>
                                  <td>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${doc.status === 'APPROVED' ? 'bg-success-light/60 text-success border border-success/30' : doc.status === 'REJECTED' ? 'bg-danger-light/60 text-danger border border-danger/30' : 'bg-warning-light text-warning border border-warning/30'}`}>
                                      {doc.status}
                                    </span>
                                  </td>
                                  <td className="text-xs text-text-muted">User #{doc.owner_id}</td>
                                  <td className="font-mono text-[10px] text-text-muted">{doc.file_hash.substring(0, 16)}...</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 2: UPLOAD DOCUMENT */}
              {activeDocumentTab === 'upload' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Upload Form (Left 2 cols) */}
                  <form onSubmit={handleUploadDocument} className="md:col-span-2 bg-card-bg border border-border rounded-xl p-6 space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-text-dark">Ingest Business Document</h3>
                      <p className="text-xs text-text-muted mt-1">Upload files to the secure local knowledge base. Select between 2 and 5 approvers to review your file.</p>
                    </div>

                    {uploadMsg && (
                      <div className={`p-4 rounded-xl border text-sm space-y-3 ${uploadMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : uploadMsg.type === 'warning' ? 'bg-warning-light/50 border-amber-900 text-warning' : 'bg-danger-light border-danger/30 text-danger'}`}>
                        <div className="flex gap-2 items-center">
                          {uploadMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                          <span className="font-semibold">{uploadMsg.text}</span>
                        </div>
                        {uploadMsg.type === 'warning' && (
                          <div className="flex gap-2 pt-2 border-t border-amber-900/40 justify-end">
                            <button
                              type="button"
                              onClick={(e) => handleUploadDocument(e, true)}
                              className="bg-amber-600 hover:bg-amber-500 text-text-dark text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                            >
                              Force Upload (Bypass)
                            </button>
                            <button
                              type="button"
                              onClick={() => setUploadMsg(null)}
                              className="bg-input-solid hover:bg-card-bg border border-border text-text-gray text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* File Selection */}
                    <div className="space-y-2">
                      <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Select Document File</label>
                      <div className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 text-center bg-input-solid/50 transition-all relative">
                        <input
                          type="file"
                          required
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              setDocumentFile(e.target.files[0]);
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <FileText className="w-10 h-10 placeholder-text-muted mx-auto mb-2" />
                        {documentFile ? (
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-success truncate max-w-md mx-auto">{documentFile.name}</div>
                            <div className="text-xs text-text-muted font-mono">Size: {(documentFile.size / 1024 / 1024).toFixed(2)} MB</div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-text-muted">Drag and drop file here or click to browse</div>
                            <div className="text-xs text-text-muted">Allowed formats: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, HTML, JSON, XML, MD, TXT</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Submit Section */}
                    <div className="pt-4 border-t border-border flex justify-between items-center gap-4">
                      <div className="text-xs text-text-muted">
                        Approvers Selected: <span className={`font-semibold ${selectedApprovers.length >= 2 && selectedApprovers.length <= 5 ? 'text-success' : 'text-text-muted'}`}>{selectedApprovers.length}</span> (Requires 2-5)
                      </div>
                      <button
                        type="submit"
                        disabled={selectedApprovers.length < 2 || selectedApprovers.length > 5 || !documentFile}
                        className={`font-semibold px-6 py-2.5 rounded-lg cursor-pointer transition-all text-sm ${selectedApprovers.length >= 2 && selectedApprovers.length <= 5 && documentFile ? 'bg-primary hover:bg-primary-hover text-text-dark' : 'bg-input-solid text-text-muted cursor-not-allowed'}`}
                      >
                        Ingest and Submit
                      </button>
                    </div>
                  </form>

                  {/* Approver Select Panel (Right 1 col) */}
                  <div className="bg-card-bg border border-border rounded-xl p-4 flex flex-col h-[500px]">
                    <h4 className="text-xs font-bold text-text-dark uppercase tracking-wider mb-2">Select Approvers</h4>
                    <div className="relative mb-3">
                      <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-text-muted" />
                      <input
                        type="text"
                        placeholder="Search users..."
                        className="w-full bg-input-solid border border-border rounded-lg py-1.5 pl-8 pr-3 text-text-gray outline-none focus:border-primary text-xs"
                        onChange={(e) => {
                          const query = e.target.value.toLowerCase();
                          // Local search filtering
                          const items = document.querySelectorAll('.approver-item');
                          items.forEach((item: any) => {
                            const name = item.getAttribute('data-name').toLowerCase();
                            if (name.includes(query)) {
                              item.style.display = 'flex';
                            } else {
                              item.style.display = 'none';
                            }
                          });
                        }}
                      />
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                      {allApprovers.length === 0 ? (
                        <div className="text-center text-xs text-text-muted py-8">
                          No other active users found.
                        </div>
                      ) : (
                        allApprovers.map((u) => {
                          const isChecked = selectedApprovers.includes(u.id);
                          return (
                            <div
                              key={u.id}
                              data-name={u.name}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedApprovers(selectedApprovers.filter(id => id !== u.id));
                                } else {
                                  setSelectedApprovers([...selectedApprovers, u.id]);
                                }
                              }}
                              className={`approver-item p-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${isChecked ? 'bg-success-light/30 border-success/30 text-success' : 'bg-input-solid/30 border-border text-text-muted hover:bg-input-solid/60 hover:text-text-muted'}`}
                            >
                              <div className="space-y-0.5 truncate flex-1 mr-2">
                                <div className="font-semibold truncate">{u.name}</div>
                                <div className="text-[10px] text-text-muted font-mono truncate uppercase">{u.role} {u.department_name && `• ${u.department_name}`}</div>
                              </div>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}} // Controlled by outer div click
                                className="w-3.5 h-3.5 accent-primary pointer-events-none"
                              />
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 3: PENDING REVIEWS */}
              {activeDocumentTab === 'pending-reviews' && (
                <div className="bg-card-bg border border-border rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-border">
                    <h3 className="text-sm font-bold text-text-dark uppercase tracking-wider">Document Reviews Queue</h3>
                  </div>
                  {pendingApprovals.length === 0 ? (
                    <div className="p-12 text-center text-text-muted text-sm">
                      You have no pending document review requests.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-input-solid/60 border-b border-border text-text-muted font-medium text-xs">
                            <th className="p-4">Document Title</th>
                            <th className="p-4">Submitted By</th>
                            <th className="p-4 text-right">Review Decisions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850 text-text-gray">
                          {pendingApprovals.map((app) => (
                            <tr key={app.id}>
                              <td className="font-medium flex items-center gap-2">
                                <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                                <span className="truncate max-w-sm">{app.document_title}</span>
                              </td>
                              <td className="text-xs text-text-muted">{app.uploader_name}</td>
                              <td className="text-right space-x-2">
                                <button
                                  type="button"
                                  onClick={() => handleReviewDocument(app.document_id, 'APPROVED')}
                                  className="text-xs bg-success-light/60 text-success border border-success/30 hover:bg-primary px-3.5 py-1.5 rounded-lg cursor-pointer transition-all font-semibold"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReviewDocument(app.document_id, 'REJECTED')}
                                  className="text-xs bg-danger-light/60 text-danger border border-danger/30 hover:bg-danger px-3.5 py-1.5 rounded-lg cursor-pointer transition-all font-semibold"
                                >
                                  Reject
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* REJECTION REASON MODAL OVERLAY */}
              {showRejectModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                  <div className="bg-card-bg border border-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
                    <div>
                      <h3 className="text-base font-bold text-text-dark">Specify Rejection Reason</h3>
                      <p className="text-xs text-text-muted mt-1">This context will be recorded in the security audit logs and sent to the document owner.</p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Reason Category</label>
                        <select
                          value={rejectionReasonCode}
                          onChange={(e) => setRejectionReasonCode(e.target.value)}
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                        >
                          <option value="PROHIBITED_CONTENT">Prohibited Content</option>
                          <option value="MALICIOUS_CODE">Malicious Injection / Script</option>
                          <option value="CONFIDENTIALITY_VIOLATION">Confidentiality Violation</option>
                          <option value="INCORRECT_METADATA">Incorrect Metadata / Formatting</option>
                          <option value="OTHER">Other / Non-compliance</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Additional Details (Optional)</label>
                        <textarea
                          rows={3}
                          value={rejectionReasonText}
                          onChange={(e) => setRejectionReasonText(e.target.value)}
                          placeholder="Provide specific notes regarding the rejection..."
                          className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm resize-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowRejectModal(false);
                          setReviewingDocId(null);
                        }}
                        className="bg-input-solid hover:bg-card-bg border border-border text-text-muted text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (reviewingDocId !== null) {
                            handleReviewDocument(reviewingDocId, 'REJECTED');
                          }
                        }}
                        className="bg-danger hover:bg-danger-active text-text-dark text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-all"
                      >
                        Reject Document
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: SHARED - Profile Settings Form */}
          {activeTab === 'profile' && (
            <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="text-lg font-bold text-text-dark flex items-center gap-2">
                  <UserCircle className="w-5 h-5 text-success" />
                  My Profile Settings
                </h3>
              </div>

              {profileMsg && (
                <div className={`p-3 rounded-lg border text-sm flex gap-2 items-center ${profileMsg.type === 'success' ? 'bg-success-light/30 border-success/30 text-success' : 'bg-danger-light border-danger/30 text-danger'}`}>
                  {profileMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                  <span>{profileMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">First Name</label>
                    <input
                      type="text"
                      required
                      value={profileFirstName}
                      onChange={(e) => setProfileFirstName(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Last Name</label>
                    <input
                      type="text"
                      required
                      value={profileLastName}
                      onChange={(e) => setProfileLastName(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Email Address (Read-only)</label>
                  <input
                    type="email"
                    disabled
                    value={profileEmail}
                    className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-muted outline-none cursor-not-allowed text-sm"
                  />
                </div>

                <div className="border-t border-border my-6 pt-4 space-y-4">
                  <h4 className="text-sm font-semibold text-text-gray">Change Password</h4>
                  
                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Current Password</label>
                    <input
                      type="password"
                      value={profileCurrentPassword}
                      onChange={(e) => setProfileCurrentPassword(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">New Password</label>
                    <input
                      type="password"
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm">
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div id="kt_app_footer" className="d-flex align-items-center justify-content-end py-[7px] px-8 text-xs text-text-muted fw-semibold bg-page-bg">
            <span>2026 © <span className="text-text-gray">Vardhman DIS</span></span>
          </div>
        </div>
      </div>
    </div>
    </div>
    </div>
  );
};

