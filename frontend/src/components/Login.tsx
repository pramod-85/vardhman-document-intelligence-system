import React, { useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (accessToken: string, refreshToken: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all the fields.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Incorrect email or password.');
      }

      onLoginSuccess(data.access_token, data.refresh_token);
    } catch (err: any) {
      if (err.message === 'Failed to fetch') {
        setError('Unable to connect to the server. Please check if the backend is running or try again later.');
      } else {
        setError(err.message || 'The authentication service is temporarily unavailable.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row font-sans">
      {/* Left Panel — Blue Branding */}
      <div className="hidden lg:flex lg:flex-col lg:w-[600px] bg-primary relative overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center text-center px-10">
          {/* Logo */}
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-white font-bold text-2xl mb-6 backdrop-blur-sm">
            V
          </div>
          <h1 className="text-white text-3xl font-bold font-display mb-4">Welcome to Vardhman DIS</h1>
          <p className="text-white/80 text-lg font-body leading-relaxed max-w-sm">
            Manage documents, approvals, and organisational workflows with intelligence and ease.
          </p>
        </div>
      </div>

      {/* Right Panel — Sign In Form */}
      <div className="flex-1 flex flex-col items-center justify-center bg-page-bg py-10 px-4">
        <div className="w-full max-w-[460px] px-4 lg:px-10">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-lg mx-auto mb-3">
              V
            </div>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-text-dark text-2xl font-bold font-display mb-2">Sign In to Vardhman DIS</h1>
          </div>

          <div className="min-h-[76px] w-full flex flex-col justify-end pb-6">
            {error && (
              <div className="flex items-start gap-3 bg-danger-light border border-danger/20 rounded-lg p-3.5 text-danger text-sm animate-in fade-in duration-300">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-7">
            <div>
              <label className="text-text-dark font-semibold text-sm block mb-2 font-body">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@vardhman.com"
                className="w-full !bg-input-solid !border-transparent focus:!border-gray-400 !rounded-md !py-3 !px-4 text-text-dark placeholder-text-muted text-base outline-none transition-all"
                disabled={isLoading}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-text-dark font-semibold text-sm font-body">
                  Password
                </label>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full !bg-input-solid !border-transparent focus:!border-gray-400 !rounded-md !py-3 !px-4 text-text-dark placeholder-text-muted text-base outline-none transition-all"
                disabled={isLoading}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary hover:bg-primary-hover text-white font-semibold rounded-md py-3 px-4 flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-base font-body"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Signing In...
                </>
              ) : (
                'Continue'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
