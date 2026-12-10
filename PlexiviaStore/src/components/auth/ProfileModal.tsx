import React, { useState } from 'react';
import { X, User, LogOut, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

// Renders the customer authentication and quick-profile modal
export const ProfileModal: React.FC = () => {
  const {
    isProfileOpen,
    setIsProfileOpen,
    isLoggedIn,
    user,
    login,
    register,
    logout,
    navigateTo,
    showNotification,
  } = useStore();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  if (!isProfileOpen) return null;

  // Submits login or registration request to backend auth API
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setBusy(true);
    try {
      if (authTab === 'login') {
        await login(email, password);
        showNotification('Logged in successfully');
      } else {
        await register(name, email, password, phone);
        showNotification('Account created successfully');
      }
      setPassword('');
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  // Logs the user out and shows confirmation toast
  const handleLogout = () => {
    logout();
    showNotification('Logged out successfully');
  };

  // Navigates to the full profile page
  const handleGoToProfile = () => {
    setIsProfileOpen(false);
    navigateTo('profile');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => setIsProfileOpen(false)}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md bg-[#122225] border border-[#1E373D] rounded-2xl shadow-2xl p-6 z-10 overflow-hidden">
        <button
          onClick={() => setIsProfileOpen(false)}
          className="absolute top-4 right-4 bg-[#DC143C] hover:bg-[#B91C1C] text-white p-2 rounded-full transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {isLoggedIn && user ? (
          <div>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-full bg-[#15272B] border-2 border-[#58C1C3] flex items-center justify-center text-[#58C1C3] text-xl font-bold uppercase">
                {user.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#F5F7F7]">{user.name}</h3>
                <p className="text-sm text-[#94AFB5]">{user.email}</p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleGoToProfile}
                className="w-full py-2.5 px-4 bg-[#97CC6F] hover:bg-[#82ba5a] text-[#0C1618] rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open My Profile</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={handleLogout}
                className="w-full py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl font-medium text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-full bg-[#58C1C3]/20 border border-[#58C1C3] flex items-center justify-center text-[#58C1C3]">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#F5F7F7]">
                  {authTab === 'login' ? 'Log In to Plexivia' : 'Create Account'}
                </h3>
                <p className="text-xs text-[#94AFB5]">Customer Account</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0C1618] border border-[#1E373D] mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setErrMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  authTab === 'login'
                    ? 'bg-[#97CC6F] text-[#0C1618]'
                    : 'text-[#94AFB5] hover:text-[#F5F7F7]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setErrMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  authTab === 'register'
                    ? 'bg-[#97CC6F] text-[#0C1618]'
                    : 'text-[#94AFB5] hover:text-[#F5F7F7]'
                }`}
              >
                Register
              </button>
            </div>

            <div className="space-y-3.5 mb-5">
              {authTab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] uppercase mb-1">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#1D353B] border border-[#2B4E56] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#94AFB5] uppercase mb-1">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#1D353B] border border-[#2B4E56] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  required
                />
              </div>

              {authTab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] uppercase mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-[#1D353B] border border-[#2B4E56] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#94AFB5] uppercase mb-1">
                  Password <span className="text-red-400">*</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  className="w-full bg-[#1D353B] border border-[#2B4E56] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  required
                />
              </div>
            </div>

            {errMsg && (
              <p className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {errMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 px-4 bg-[#97CC6F] hover:bg-[#82ba5a] disabled:opacity-60 text-[#0C1618] rounded-xl font-bold text-sm transition-all shadow-lg shadow-[#97CC6F]/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              <span>{authTab === 'login' ? 'Log In' : 'Create Account'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
