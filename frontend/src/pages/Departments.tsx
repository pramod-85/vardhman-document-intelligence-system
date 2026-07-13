import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import { Users2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ActionSplitButton, ReusablePagination } from '../components/ui';
import { validateDepartmentHeadAssignment } from '../utils/validation';

interface DepartmentsProps {
  role: string;
  token: string;
}

export function Departments({ role, token }: DepartmentsProps) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Subview resolution based on URL path
  let deptSubView: 'list' | 'add' | 'edit' | 'manage' = 'list';
  if (location.pathname.endsWith('/add')) deptSubView = 'add';
  else if (location.pathname.includes('/edit/')) deptSubView = 'edit';
  else if (location.pathname.includes('/manage/')) deptSubView = 'manage';

  const selectedDeptId = id ? parseInt(id) : null;

  // State lists
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [deptHeads, setDeptHeads] = useState<any[]>([]);
  const [deptMembers, setDeptMembers] = useState<any[]>([]);

  // Form states
  const [deptName, setDeptName] = useState('');
  const [deptEditName, setDeptEditName] = useState('');
  const [deptEditActive, setDeptEditActive] = useState(true);
  const [deptCreateMsg, setDeptCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [deptEditMsg, setDeptEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [deptPage, setDeptPage] = useState(1);
  const [deptSearchInput, setDeptSearchInput] = useState('');
  const [deptSearchText, setDeptSearchText] = useState('');

  // Head assignment states
  const [headAssignUserId, setHeadAssignUserId] = useState('');
  const [headAssignType, setHeadAssignType] = useState('MAIN');
  const [headAssignMsg, setHeadAssignMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [headSwitchUserId, setHeadSwitchUserId] = useState('');

  // Combined lookup: deptMembers (all department members), then allUsers (all active users incl. admins), then employees
  // (covers inactive USER-role employees not returned by the managers endpoint).
  const findUser = (userId: number) =>
    deptMembers.find(x => x.id === userId) ||
    allUsers.find(x => x.id === userId) ||
    employees.find(x => x.id === userId);

  // Helper to get name
  const resolveUserName = (userId: number) => {
    const u = findUser(userId);
    return u ? `${u.first_name} ${u.last_name}` : `User ID: ${userId}`;
  };

  const resolveUserEmail = (userId: number) => {
    const u = findUser(userId);
    return u ? u.email : '';
  };

  // Fetch metadata lists
  const fetchMetadata = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [deptsRes, desigsRes, empsRes, usersRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/admin/departments', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/designations', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/employees', { headers }),
        // All active users (any role, incl. admins) — used for head candidates & name resolution
        fetch('http://127.0.0.1:8000/api/admin/managers', { headers })
      ]);

      if (deptsRes.ok) {
        const depts = await deptsRes.json();
        setDepartments(depts);
        if (selectedDeptId) {
          const d = depts.find((x: any) => x.id === selectedDeptId);
          if (d) {
            setDeptEditName(d.name);
            setDeptEditActive(d.is_active);
          }
        }
      }
      if (desigsRes.ok) setDesignations(await desigsRes.json());
      if (empsRes.ok) setEmployees(await empsRes.json());
      if (usersRes.ok) setAllUsers(await usersRes.json());
    } catch (err) {
      console.error('Failed to load departments metadata:', err);
    }
  };

  // Fetch heads for selected department
  const fetchDeptHeads = async () => {
    if (!selectedDeptId) return;
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/heads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setDeptHeads(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch department heads:', err);
    }
  };

  // Fetch members for selected department
  const fetchDeptMembers = async () => {
    if (!selectedDeptId) return;
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/departments/${selectedDeptId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setDeptMembers(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch department members:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMetadata();
    }
  }, [token, selectedDeptId]);

  useEffect(() => {
    if (token && selectedDeptId && deptSubView === 'manage') {
      fetchDeptHeads();
      fetchDeptMembers();
    }
  }, [token, selectedDeptId, deptSubView]);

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
        navigate('/departments');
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
        navigate('/departments');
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
    const userObj = findUser(parseInt(headAssignUserId));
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
      fetchDeptHeads();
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
    const userObj = findUser(parseInt(headSwitchUserId));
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
      fetchDeptHeads();
    } catch (err: any) {
      setHeadAssignMsg({ type: 'error', text: err.message });
    }
  };

  return (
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
              <CheckCircle2 className="w-5 h-5 shrink-0" />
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
              <CheckCircle2 className="w-5 h-5 shrink-0" />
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
            const dName = deptObj ? deptObj.name : 'Unknown Department';

            return (
              <div className="bg-card-bg border border-border rounded-xl p-6 space-y-4 font-sans">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-text-dark">Manage Department: {dName}</h3>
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
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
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
                          {deptMembers
                            .filter((emp) => emp.is_active)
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
                          {deptMembers
                            .filter((emp) => emp.is_active && emp.id !== activeMainHead.user_id)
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
                <p className="text-xs text-text-muted font-sans mt-1">Directory of members belonging to this department.</p>
              </div>

              {(() => {
                const members = deptMembers;
                return (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-text-gray font-sans">Active Members</h4>
                    {members.length === 0 ? (
                      <p className="text-xs text-text-muted italic">No members assigned to this department.</p>
                    ) : (
                      <div className="divide-y divide-slate-850 max-h-[500px] overflow-y-auto pr-1">
                        {members.map((emp) => {
                          const desigName = designations.find(d => d.id === emp.designation_id)?.name || 
                            (emp.role === 'SUPER_ADMIN' ? 'Super Admin' : 
                             emp.role === 'SYSTEM_ADMIN' ? 'System Admin' : 
                             emp.role === 'ORG_ADMIN' ? 'Org Admin' : 'Standard Employee');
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
  );
}
