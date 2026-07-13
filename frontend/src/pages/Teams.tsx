import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import { Users2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ActionSplitButton, ReusablePagination } from '../components/ui';
import { validateTeamLeadAssignment } from '../utils/validation';

interface TeamsProps {
  role: string;
  token: string;
}

export function Teams({ role, token }: TeamsProps) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Subview resolution based on URL path
  let teamSubView: 'list' | 'add' | 'edit' | 'manage' = 'list';
  if (location.pathname.endsWith('/add')) teamSubView = 'add';
  else if (location.pathname.includes('/edit/')) teamSubView = 'edit';
  else if (location.pathname.includes('/manage/')) teamSubView = 'manage';

  const selectedTeamId = id ? parseInt(id) : null;

  // State lists
  const [teams, setTeams] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [teamLeads, setTeamLeads] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);

  const teamObj = teams.find(t => t.id === selectedTeamId);

  // Form states
  const [teamName, setTeamName] = useState('');
  const [teamDeptId, setTeamDeptId] = useState('');
  const [teamEditName, setTeamEditName] = useState('');
  const [teamEditDeptId, setTeamEditDeptId] = useState('');
  const [teamEditActive, setTeamEditActive] = useState(true);
  const [teamCreateMsg, setTeamCreateMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [teamEditMsg, setTeamEditMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [teamPage, setTeamPage] = useState(1);
  const [teamSearchInput, setTeamSearchInput] = useState('');
  const [teamSearchText, setTeamSearchText] = useState('');

  // Lead assignment states
  const [leadAssignUserId, setLeadAssignUserId] = useState('');
  const [leadAssignType, setLeadAssignType] = useState('MAIN');
  const [leadAssignMsg, setLeadAssignMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [leadSwitchUserId, setLeadSwitchUserId] = useState('');

  // Member management states
  const [memberAddUserId, setMemberAddUserId] = useState('');
  const [memberAddMsg, setMemberAddMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Combined lookup: allUsers (all active users incl. admins) first, then employees
  // (covers inactive USER-role employees not returned by the managers endpoint).
  const findUser = (userId: number) =>
    allUsers.find(x => x.id === userId) || employees.find(x => x.id === userId);

  // Helper names resolvers
  const resolveUserName = (userId: number) => {
    const u = findUser(userId);
    return u ? `${u.first_name} ${u.last_name}` : `User ID: ${userId}`;
  };

  const resolveUserEmail = (userId: number) => {
    const u = findUser(userId);
    return u ? u.email : '';
  };

  const resolveUserDeptName = (userId: number) => {
    const u = findUser(userId);
    if (!u || !u.department_id) return 'No Department';
    const d = departments.find(x => x.id === u.department_id);
    return d ? d.name : 'Unknown Department';
  };

  // Fetch metadata lists
  const fetchMetadata = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [teamsRes, deptsRes, empsRes, usersRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/admin/teams', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/departments', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/employees', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/managers', { headers })
      ]);

      if (deptsRes.ok) {
        const depts = await deptsRes.json();
        setDepartments(depts);
        if (!teamDeptId && depts.length > 0) {
          setTeamDeptId(depts[0].id.toString());
        }
      }

      if (teamsRes.ok) {
        const tList = await teamsRes.json();
        setTeams(tList);
        if (selectedTeamId) {
          const t = tList.find((x: any) => x.id === selectedTeamId);
          if (t) {
            setTeamEditName(t.name);
            setTeamEditDeptId(t.department_id.toString());
            setTeamEditActive(t.is_active);
          }
        }
      }

      if (empsRes.ok) setEmployees(await empsRes.json());
      if (usersRes.ok) setAllUsers(await usersRes.json());
    } catch (err) {
      console.error('Failed to load teams metadata:', err);
    }
  };

  // Fetch team details for management subview
  const fetchTeamManagementData = async () => {
    if (!selectedTeamId) return;
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [leadsRes, membersRes] = await Promise.all([
        fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/leads`, { headers }),
        fetch(`http://127.0.0.1:8000/api/admin/teams/${selectedTeamId}/members`, { headers })
      ]);

      if (leadsRes.ok) setTeamLeads(await leadsRes.json());
      if (membersRes.ok) setTeamMembers(await membersRes.json());
    } catch (err) {
      console.error('Failed to load team management data:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMetadata();
    }
  }, [token, selectedTeamId]);

  useEffect(() => {
    if (token && selectedTeamId && teamSubView === 'manage') {
      fetchTeamManagementData();
    }
  }, [token, selectedTeamId, teamSubView]);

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
      setTeamName('');
      fetchMetadata();
      setTimeout(() => {
        navigate('/teams');
        setTeamCreateMsg(null);
      }, 1500);
    } catch (err: any) {
      setTeamCreateMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team details modification submit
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
        throw new Error(data.detail || 'Could not update team details.');
      }
      setTeamEditMsg({ type: 'success', text: 'Team details updated successfully.' });
      fetchMetadata();
      setTimeout(() => {
        navigate('/teams');
        setTeamEditMsg(null);
      }, 1500);
    } catch (err: any) {
      setTeamEditMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team lead assignment
  const handleAssignTeamLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadAssignMsg(null);
    if (!leadAssignUserId) {
      setLeadAssignMsg({ type: 'error', text: 'Please select a user.' });
      return;
    }
    const isActiveMember = teamMembers.some(tm => tm.user_id === parseInt(leadAssignUserId) && tm.is_active);
    const hasActiveMain = teamLeads.some(l => l.type === 'MAIN' && l.is_active);

    const validationError = validateTeamLeadAssignment(
      isActiveMember,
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
      fetchTeamManagementData();
    } catch (err: any) {
      setLeadAssignMsg({ type: 'error', text: err.message });
    }
  };

  // Handle team lead switch
  const handleSwitchTeamLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadAssignMsg(null);
    if (!leadSwitchUserId) {
      setLeadAssignMsg({ type: 'error', text: 'Please select a new head.' });
      return;
    }
    const isActiveMember = teamMembers.some(tm => tm.user_id === parseInt(leadSwitchUserId) && tm.is_active);

    const validationError = validateTeamLeadAssignment(
      isActiveMember,
      false,
      'MAIN'
    );
    if (validationError) {
      setLeadAssignMsg({ type: 'error', text: validationError });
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
      fetchTeamManagementData();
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
      fetchTeamManagementData();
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
      fetchTeamManagementData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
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
                        const dName = departments.find(d => d.id === t.department_id)?.name || 'Unknown';
                        return (
                          <tr key={t.id}>
                            <td className="font-mono text-xs text-text-muted">{(teamPage - 1) * 10 + idx + 1}</td>
                            <td className="font-semibold text-text-dark">{t.name}</td>
                            <td className="text-text-gray">{dName}</td>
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
              <CheckCircle2 className="w-5 h-5 shrink-0" />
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
              <CheckCircle2 className="w-5 h-5 shrink-0" />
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
            const tName = teamObj ? teamObj.name : 'Unknown Team';
            const teamDeptName = teamObj ? (departments.find(d => d.id === teamObj.department_id)?.name || 'Unknown') : 'Unknown';

            return (
              <div className="bg-card-bg border border-border rounded-xl p-6 space-y-4 font-sans">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-text-dark">Manage Team: {tName}</h3>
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
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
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
                          {teamMembers
                            .map(tm => findUser(tm.user_id))
                            .filter((emp): emp is any => !!emp && emp.is_active)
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
                          {teamMembers
                            .map(tm => findUser(tm.user_id))
                            .filter((emp): emp is any => !!emp && emp.is_active && emp.id !== activeMainLead.user_id)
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
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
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
                    <option value="">-- Select Member --</option>
                    {allUsers
                      .filter((emp) => teamObj && emp.department_id === teamObj.department_id && !teamMembers.some(tm => tm.user_id === emp.id && tm.is_active))
                      .map((emp) => (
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
                      const dName = resolveUserDeptName(m.user_id);
                      return (
                        <div key={m.id} className="py-2.5 flex justify-between items-center text-sm gap-2">
                          <div className="flex-1 min-w-0 pr-2">
                            <p className="font-semibold text-text-dark truncate">{name}</p>
                            <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-text-muted font-sans mt-0.5">
                              {email && <span className="truncate">{email}</span>}
                              <span>•</span>
                              <span className="text-success font-semibold truncate">{dName}</span>
                            </div>
                          </div>
                          <button
                            type="button"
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
  );
}
