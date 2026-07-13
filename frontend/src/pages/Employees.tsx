import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { ActionSplitButton, ReusablePagination } from '../components/ui';

interface EmployeesProps {
  role: string;
  token: string;
}

export function Employees({ role, token }: EmployeesProps) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Subview resolution based on URL path
  let employeeSubView: 'list' | 'add' | 'edit' = 'list';
  if (location.pathname.endsWith('/add')) employeeSubView = 'add';
  else if (location.pathname.includes('/edit/')) employeeSubView = 'edit';

  const selectedEmployeeId = id ? parseInt(id) : null;

  // State lists
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);

  // Form states
  const [empFirstName, setEmpFirstName] = useState('');
  const [empLastName, setEmpLastName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empPassword, setEmpPassword] = useState('');
  const [empDeptId, setEmpDeptId] = useState('');
  const [empDesigId, setEmpDesigId] = useState('');
  const [empManagerId, setEmpManagerId] = useState('');
  const [empCreateMsg, setEmpCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [empEditFirstName, setEmpEditFirstName] = useState('');
  const [empEditLastName, setEmpEditLastName] = useState('');
  const [empEditDeptId, setEmpEditDeptId] = useState('');
  const [empEditDesigId, setEmpEditDesigId] = useState('');
  const [empEditManagerId, setEmpEditManagerId] = useState('');
  const [empEditActive, setEmpEditActive] = useState(true);
  const [empEditPassword, setEmpEditPassword] = useState('');
  const [empEditMsg, setEmpEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Search/Filters states
  const [empPage, setEmpPage] = useState(1);
  const [empSearchInput, setEmpSearchInput] = useState('');
  const [empSearchText, setEmpSearchText] = useState('');
  const [empDeptInput, setEmpDeptInput] = useState('ALL');
  const [empDeptFilter, setEmpDeptFilter] = useState('ALL');
  const [empDesigInput, setEmpDesigInput] = useState('ALL');
  const [empDesigFilter, setEmpDesigFilter] = useState('ALL');

  // Fetch employees list
  const fetchEmployees = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/employees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEmployees(data);
        if (selectedEmployeeId) {
          const emp = data.find((x: any) => x.id === selectedEmployeeId);
          if (emp) {
            setEmpEditFirstName(emp.first_name || '');
            setEmpEditLastName(emp.last_name || '');
            setEmpEditDeptId(emp.department_id ? emp.department_id.toString() : '');
            setEmpEditDesigId(emp.designation_id ? emp.designation_id.toString() : '');
            setEmpEditManagerId(emp.reporting_manager_id ? emp.reporting_manager_id.toString() : '');
            setEmpEditActive(emp.is_active);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    }
  };

  // Fetch form metadata (departments, designations, managers)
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
        if (depts.length > 0 && !empDeptId) setEmpDeptId(depts[0].id.toString());
      }
      if (desigsRes.ok) {
        const desigs = await desigsRes.json();
        setDesignations(desigs);
        if (desigs.length > 0 && !empDesigId) setEmpDesigId(desigs[0].id.toString());
      }
      if (mgrsRes.ok) {
        const mgrs = await mgrsRes.json();
        setManagers(mgrs);
        if (mgrs.length > 0 && !empManagerId) setEmpManagerId(mgrs[0].id.toString());
      }
    } catch (err) {
      console.error('Failed to load employee metadata:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMetadata();
      fetchEmployees();
    }
  }, [token, selectedEmployeeId]);

  // Handle employee account creation submit
  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmpCreateMsg(null);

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
        navigate('/employees');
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
        navigate('/employees');
        setEmpEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setEmpEditMsg({ type: 'error', text: err.message });
    }
  };

  return (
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
                  className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
                >
                  {managers.filter((m: any) => m.id !== selectedEmployeeId).map((m: any) => (
                    <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm font-sans"
            >
              Save Employee Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
