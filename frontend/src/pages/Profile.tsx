import React, { useState, useEffect } from 'react';
import { UserCircle, CheckCircle2, AlertCircle } from 'lucide-react';

interface ProfileProps {
  role: string;
  token: string;
}

export function Profile({ role, token }: ProfileProps) {
  const [profileFirstName, setProfileFirstName] = useState('');
  const [profileLastName, setProfileLastName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Fetch details of the currently logged-in user
  const fetchProfile = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setProfileFirstName(data.first_name || '');
        setProfileLastName(data.last_name || '');
        setProfileEmail(data.email || '');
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
      setProfileFirstName(data.first_name || '');
      setProfileLastName(data.last_name || '');
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="bg-card-bg border border-border rounded-xl p-6 max-w-xl space-y-6 animate-in fade-in duration-200">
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

      <form onSubmit={handleUpdateProfile} className="space-y-4 font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">First Name</label>
            <input
              type="text"
              required
              value={profileFirstName}
              onChange={(e) => setProfileFirstName(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Last Name</label>
            <input
              type="text"
              required
              value={profileLastName}
              onChange={(e) => setProfileLastName(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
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
              className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
              placeholder="••••••••"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">New Password</label>
            <input
              type="password"
              value={profilePassword}
              onChange={(e) => setProfilePassword(e.target.value)}
              className="w-full bg-input-solid border border-border rounded-lg p-2.5 text-text-dark outline-none focus:border-primary text-sm"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-text-dark font-semibold py-2.5 rounded-lg transition-all cursor-pointer text-sm font-semibold">
          Save Profile Changes
        </button>
      </form>
    </div>
  );
}
