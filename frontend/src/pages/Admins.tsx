import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, Settings, CheckCircle2, AlertCircle } from 'lucide-react';
import { ActionSplitButton, ReusablePagination } from '../components/ui';

interface AdminsProps {
  role: string;
  token: string;
}

export function Admins({ role, token }: AdminsProps) {
  const { admin_id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Subview resolution based on URL path
  let activeTab: 'admin-list' | 'admin-add' | 'admin-edit' = 'admin-list';
  if (location.pathname.endsWith('/add')) activeTab = 'admin-add';
  else if (location.pathname.includes('/edit/')) activeTab = 'admin-edit';

  const selectedAdminId = admin_id ? parseInt(admin_id) : null;

  // State lists
  const [admins, setAdmins] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);

  // Search/Filters states
  const [adminPage, setAdminPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchText, setSearchText] = useState('');
  const [roleInput, setRoleInput] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Form states for creating admin
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminRole, setAdminRole] = useState('ORG_ADMIN');
  const [adminDept, setAdminDept] = useState('');
  const [adminDesig, setAdminDesig] = useState('');
  const [adminManager, setAdminManager] = useState('');
  const [createMsg, setCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Form states for editing admin
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editRole, setEditRole] = useState('ORG_ADMIN');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editDept, setEditDept] = useState('');
  const [editDesig, setEditDesig] = useState('');
  const [editManager, setEditManager] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editMsg, setEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Fetch admin accounts list
  const fetchAdmins = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/admins', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAdmins(data);
        if (selectedAdminId) {
          const selected = data.find((a: any) => a.id === selectedAdminId);
          if (selected) {
            setEditFirstName(selected.first_name || '');
            setEditLastName(selected.last_name || '');
            setEditRole(selected.role || 'ORG_ADMIN');
            setEditIsActive(selected.is_active);
            setEditDept(selected.department_id ? selected.department_id.toString() : '');
            setEditDesig(selected.designation_id ? selected.designation_id.toString() : '');
            setEditManager(selected.reporting_manager_id ? selected.reporting_manager_id.toString() : '');
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch metadata lists
  const fetchMetadata = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [deptsRes, desigsRes, mgrsRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/admin/departments', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/designations', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/managers', { headers })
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
        const sa = mgrs.find((m: any) => m.role === 'SUPER_ADMIN');
        if (sa && !adminManager) setAdminManager(sa.id.toString());
        else if (mgrs.length > 0 && !adminManager) setAdminManager(mgrs[0].id.toString());
      }
    } catch (err) {
      console.error('Failed to load form metadata:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAdmins();
      fetchMetadata();
    }
  }, [token, selectedAdminId]);

  // Synchronise search inputs and filters with URL search parameters (GET request filters)
  useEffect(() => {
    if (activeTab === 'admin-list') {
      const qParam = searchParams.get('q') || '';
      const roleParam = searchParams.get('role') || 'ALL';
      
      const allowedRoles = ['ALL', 'SYSTEM_ADMIN', 'ORG_ADMIN'];
      const validRole = allowedRoles.includes(roleParam) ? roleParam : 'ALL';
      const cleanQ = qParam.replace(/<[^>]*>/g, '').trim();
      
      setSearchInput(cleanQ);
      setSearchText(cleanQ);
      setRoleInput(validRole);
      setRoleFilter(validRole);
    }
  }, [activeTab, searchParams]);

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
      const res = await fetch(`http://127.0.0.1:8000/api/admin/admins/${selectedAdminId}`, {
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

  return (
    <div className="space-y-6">
      {activeTab === 'admin-list' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-text-dark font-sans">Administrative Accounts</h3>
              <p className="text-xs text-text-muted font-sans mt-0.5">Manage administrative logins, roles, and profiles.</p>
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

      {/* Add Admin Form */}
      {activeTab === 'admin-add' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6 animate-in fade-in duration-200">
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
              <UserPlus className="w-5 h-5 shrink-0" />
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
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
                className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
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

      {/* Edit Admin Form */}
      {activeTab === 'admin-edit' && (
        <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6 animate-in fade-in duration-200">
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
              <Settings className="w-5 h-5 shrink-0" />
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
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
                className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm font-sans"
              >
                <option value="">No Manager Assigned</option>
                {managers
                  .filter((m) => m.id !== selectedAdminId)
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

            <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm font-sans">
              Save Settings Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
