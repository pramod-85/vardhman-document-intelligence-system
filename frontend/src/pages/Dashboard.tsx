import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Users, Building2, Briefcase, Users2, HeartPulse, Database, MessageSquare, FileText, ClipboardCheck } from 'lucide-react';

interface DashboardProps {
  role: string;
  token: string;
}

export function Dashboard({ role, token }: DashboardProps) {
  const [admins, setAdmins] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  
  // Document metrics state
  const [ownedDocsCount, setOwnedDocsCount] = useState(0);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);

  // Fetch administrative accounts (Super Admin only)
  const fetchAdmins = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/admins', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setAdmins(data);
    } catch (err) {
      console.error('Dashboard failed to load admins:', err);
    }
  };

  // Fetch lists of departments, designations, and teams
  const fetchMetadata = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [deptsRes, desigsRes, teamsRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/admin/departments', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/designations', { headers }),
        fetch('http://127.0.0.1:8000/api/admin/teams', { headers })
      ]);
      
      if (deptsRes.ok) setDepartments(await deptsRes.json());
      if (desigsRes.ok) setDesignations(await desigsRes.json());
      if (teamsRes.ok) setTeams(await teamsRes.json());
    } catch (err) {
      console.error('Dashboard failed to load form metadata:', err);
    }
  };

  // Fetch list of all corporate employees
  const fetchEmployees = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/admin/employees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setEmployees(data);
    } catch (err) {
      console.error('Dashboard failed to load employee list:', err);
    }
  };

  // Fetch document metrics for the current user
  const fetchDocumentMetrics = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [docsRes, pendingRes] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/documents', { headers }),
        fetch('http://127.0.0.1:8000/api/documents/approvals/pending', { headers })
      ]);
      
      if (docsRes.ok) {
        const docs = await docsRes.json();
        let userId = null;
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          userId = payload.user_id || payload.sub;
        } catch (e) {}
        
        if (userId) {
          const numericUserId = parseInt(userId);
          const owned = docs.filter((d: any) => d.owner_id === numericUserId);
          setOwnedDocsCount(owned.length);
        } else {
          setOwnedDocsCount(docs.length);
        }
      }
      if (pendingRes.ok) {
        const pending = await pendingRes.json();
        setPendingReviewsCount(pending.length);
      }
    } catch (err) {
      console.error('Dashboard failed to load document metrics:', err);
    }
  };

  useEffect(() => {
    if (!token) return;

    fetchDocumentMetrics();
    if (role === 'SUPER_ADMIN') {
      fetchAdmins();
      fetchMetadata();
    } else if (role === 'SYSTEM_ADMIN') {
      fetchMetadata();
      fetchEmployees();
    } else if (role === 'ORG_ADMIN') {
      fetchMetadata();
      fetchEmployees();
    }
  }, [role, token]);

  return (
    <div className="flex-1">
      {/* TAB: SUPER ADMIN - Dashboard Summary */}
      {role === 'SUPER_ADMIN' && (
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

            {/* Widget 6: Owned Documents */}
            <Link
              to="/document/list"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">My Documents</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {ownedDocsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  View Documents →
                </span>
              </div>
              <FileText className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>

            {/* Widget 7: Pending Reviews */}
            <Link
              to="/document/review"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Pending Reviews</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {pendingReviewsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  Review Queue →
                </span>
              </div>
              <ClipboardCheck className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>
          </div>
        </div>
      )}

      {/* TAB: SYSTEM_ADMIN - Dashboard Summary */}
      {role === 'SYSTEM_ADMIN' && (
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

            {/* Widget: Owned Documents */}
            <Link
              to="/document/list"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">My Documents</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {ownedDocsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  View Documents →
                </span>
              </div>
              <FileText className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>

            {/* Widget: Pending Reviews */}
            <Link
              to="/document/review"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Pending Reviews</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {pendingReviewsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  Review Queue →
                </span>
              </div>
              <ClipboardCheck className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>
          </div>
        </div>
      )}

      {/* TAB: ORG_ADMIN - Dashboard Summary */}
      {role === 'ORG_ADMIN' && (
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

            {/* Widget: Owned Documents */}
            <Link
              to="/document/list"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">My Documents</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {ownedDocsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  View Documents →
                </span>
              </div>
              <FileText className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>

            {/* Widget: Pending Reviews */}
            <Link
              to="/document/review"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Pending Reviews</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {pendingReviewsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  Review Queue →
                </span>
              </div>
              <ClipboardCheck className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>
          </div>
        </div>
      )}

      {/* TAB: USER - Dashboard Summary */}
      {role === 'USER' && (
        <div className="space-y-6">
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

            {/* Widget 2: Owned Documents */}
            <Link
              to="/document/list"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">My Documents</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {ownedDocsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  View Documents →
                </span>
              </div>
              <FileText className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>

            {/* Widget 3: Pending Reviews */}
            <Link
              to="/document/review"
              className="bg-card-bg border border-border hover:border-primary rounded-xl p-6 flex items-center justify-between transition-all group cursor-pointer"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block">Pending Reviews</span>
                <div className="text-4xl font-extrabold text-text-dark font-mono">
                  {pendingReviewsCount}
                </div>
                <span className="text-xs text-success group-hover:underline flex items-center gap-1">
                  Review Queue →
                </span>
              </div>
              <ClipboardCheck className="w-12 h-12 text-success opacity-80 group-hover:scale-110 transition-transform" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
