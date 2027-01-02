import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../store/useStore';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    loginMember,
    registerMember,
    members,
  } = useStore();

  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError('');
    setRegisterStep(1);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }, [authModalMode, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const isRegister = authModalMode === 'register';

  const handleNextStep = () => {
    setError('');
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanFirst || !cleanLast) {
      setError('Please enter both your first name and last name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!cleanPhone) {
      setError('Please enter your phone number.');
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === cleanEmail)) {
      setError('An account with this email already exists.');
      return;
    }

    setRegisterStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isRegister && registerStep === 1) {
      handleNextStep();
      return;
    }

    if (isRegister) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        const res = await registerMember({
          fullName: `${firstName.trim()} ${lastName.trim()}`,
          email,
          phone,
          password,
        });
        if (!res.ok) {
          setError(res.error || 'Registration failed.');
        }
      } else {
        const res = await loginMember(email, password);
        if (!res.ok) {
          setError(res.error || 'Sign in failed.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="fixed inset-0" onClick={closeAuthModal} aria-hidden="true" />

      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden z-10 border border-pink-100 my-auto">
        {/* Header */}
        <div className="p-5 border-b border-pink-100 bg-pink-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-pink-500 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-black text-base text-gray-900">
                {isRegister ? 'Join Kawaii Kutir' : 'Welcome Back'}
              </h2>
              <p className="text-[11px] text-gray-500">
                {isRegister
                  ? `Step ${registerStep} of 2 • ${
                      registerStep === 1 ? 'Personal & contact details' : 'Set your password'
                    }`
                  : 'Sign in to view your profile & orders'}
              </p>
            </div>
          </div>

          <button
            onClick={closeAuthModal}
            className="p-2 rounded-full hover:bg-pink-100 text-gray-500 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 bg-pink-50/70 p-1 rounded-2xl border border-pink-100">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                !isRegister
                  ? 'bg-white text-pink-600 shadow-xs'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                isRegister
                  ? 'bg-white text-pink-600 shadow-xs'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        {/* Form Body with Consistent Height Across Login & Register Steps */}
        <form
          onSubmit={handleSubmit}
          className="p-5 min-h-[290px] flex flex-col justify-between gap-4"
        >
          <div className="space-y-3.5">
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold px-3 py-2 rounded-xl">
                {error}
              </div>
            )}

            {!isRegister ? (
              /* Sign In: 2 Fields */
              <>
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Email Address<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Password<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full text-xs pl-9 pr-9 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            ) : registerStep === 1 ? (
              /* Register Step 1: Row 1 (First Name + Last Name), Row 2 (Email + Phone) */
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                      First Name<span className="text-rose-500 ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-pink-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Aimi"
                        className="w-full text-xs pl-8 pr-2.5 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                      Last Name<span className="text-rose-500 ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-pink-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Tanaka"
                        className="w-full text-xs pl-8 pr-2.5 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                      Email Address<span className="text-rose-500 ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-pink-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full text-xs pl-8 pr-2.5 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                      Phone Number<span className="text-rose-500 ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-pink-400 absolute left-3 top-3" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 555 123 4567"
                        className="w-full text-xs pl-8 pr-2.5 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                      />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Register Step 2: Password & Confirm Password */
              <>
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Password<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full text-xs pl-9 pr-9 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Confirm Password<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="space-y-2.5">
            {isRegister && registerStep === 2 ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setRegisterStep(1);
                  }}
                  className="px-4 py-3 bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold text-sm rounded-2xl border border-pink-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>{submitting ? 'Creating...' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? 'Please wait...'
                    : isRegister
                    ? 'Next'
                    : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <p className="text-center text-xs text-gray-500">
              {isRegister ? 'Already a member? ' : "Don't have an account? "}
              <button
                type="button"
                onClick={() => openAuthModal(isRegister ? 'login' : 'register')}
                className="text-pink-600 font-bold hover:underline cursor-pointer"
              >
                {isRegister ? 'Sign In' : 'Register'}
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
