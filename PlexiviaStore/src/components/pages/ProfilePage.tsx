import React, { useState, useRef } from 'react';
import {
  User,
  Package,
  Truck,
  MapPin,
  Lock,
  Camera,
  Trash2,
  Plus,
  CheckCircle2,
  Clock,
  LogOut,
  Eye,
  EyeOff,
  Search,
  Edit3,
  Star,
  Check,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PageHeader } from '../common/PageHeader';
import { CONFIG } from '../../config';
import { Address, OrderRecord } from '../../types';

type ProfileTab = 'overview' | 'orders' | 'tracking' | 'addresses' | 'password';

export const ProfilePage: React.FC = () => {
  const {
    user,
    isLoggedIn,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    addresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    orders,
    wishlist,
    navigateTo,
    showNotification,
  } = useStore();

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');

  // Login form state when logged out
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Profile edit state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Order tracking state
  const [trackingQuery, setTrackingQuery] = useState(orders[0]?.orderNumber || '');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Address form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: 'Dhaka',
    postalCode: '',
    isDefault: false,
  });

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotification('Please select a valid image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ avatar: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: profileName.trim(),
      email: profileEmail.trim(),
      phone: profilePhone.trim(),
    });
  };

  const handleOpenTrackOrder = (order: OrderRecord) => {
    setTrackingQuery(order.orderNumber);
    setActiveTab('tracking');
  };

  const trackedOrder = orders.find(
    (o) =>
      o.orderNumber.toLowerCase() === trackingQuery.trim().toLowerCase() ||
      o.trackingCode.toLowerCase() === trackingQuery.trim().toLowerCase()
  );

  const handleStartAddAddress = () => {
    setEditingAddressId(null);
    setAddrForm({
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      street: '',
      city: 'Dhaka',
      postalCode: '',
      isDefault: addresses.length === 0,
    });
    setShowAddressForm(true);
  };

  const handleStartEditAddress = (addr: Address) => {
    setEditingAddressId(addr.id);
    setAddrForm({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    setShowAddressForm(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAddressId) {
      updateAddress(editingAddressId, addrForm);
    } else {
      addAddress(addrForm);
    }
    setShowAddressForm(false);
    setEditingAddressId(null);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    const res = changePassword(currentPassword, newPassword);
    if (!res.success) {
      setPasswordError(res.message);
      return;
    }

    setPasswordSuccess(res.message);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const navTabs: Array<{ id: ProfileTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Profile Overview', icon: <User className="w-4 h-4" /> },
    { id: 'orders', label: `My Orders (${orders.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'tracking', label: 'Order Tracking', icon: <Truck className="w-4 h-4" /> },
    { id: 'addresses', label: `Addresses (${addresses.length})`, icon: <MapPin className="w-4 h-4" /> },
    { id: 'password', label: 'Change Password', icon: <Lock className="w-4 h-4" /> },
  ];

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="w-full bg-plexivia-surface pb-16">
      <PageHeader
        kicker="Customer Account"
        title="My Profile"
        subtitle="Manage your profile picture, saved addresses, recent orders, live tracking, and security settings"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'My Profile' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        {!isLoggedIn || !user ? (
          <div className="max-w-md mx-auto bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="text-center mb-6">
              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-plexivia-cyan/15 border border-plexivia-cyan flex items-center justify-center text-plexivia-cyan">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-plexivia-white">
                {authTab === 'login' ? 'Log In to Your Account' : 'Create Your Account'}
              </h2>
              <p className="text-xs text-plexivia-muted mt-1">
                Access your orders, tracking updates, and saved addresses.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-plexivia-dark border border-plexivia-border mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  authTab === 'login'
                    ? 'bg-plexivia-green text-plexivia-dark'
                    : 'text-plexivia-muted hover:text-plexivia-white'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  authTab === 'register'
                    ? 'bg-plexivia-green text-plexivia-dark'
                    : 'text-plexivia-muted hover:text-plexivia-white'
                }`}
              >
                Register
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAuthError('');
                setAuthBusy(true);
                try {
                  if (authTab === 'login') {
                    await login(loginEmail, loginPassword);
                    setProfileEmail(loginEmail);
                    showNotification('Logged in successfully');
                  } else {
                    await register(loginName, loginEmail, loginPassword, loginPhone);
                    setProfileName(loginName);
                    setProfileEmail(loginEmail);
                    showNotification('Account created successfully');
                  }
                  setLoginPassword('');
                } catch (err: unknown) {
                  setAuthError(err instanceof Error ? err.message : 'Authentication failed');
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="space-y-4"
            >
              {authTab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                />
              </div>
              {authTab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                  Password <span className="text-red-400">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                />
              </div>
              {authError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 px-4 bg-plexivia-green hover:bg-plexivia-green disabled:opacity-60 text-plexivia-dark font-bold text-sm rounded-xl transition-colors cursor-pointer"
              >
                {authBusy
                  ? 'Please wait...'
                  : authTab === 'login'
                    ? 'Log In'
                    : 'Create Account'}
              </button>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT SIDEBAR: Avatar Card + Navigation Tabs */}
            <aside className="lg:col-span-4 space-y-4">
              {/* Mini Profile Card */}
              <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-5 flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-full bg-plexivia-card border-2 border-plexivia-cyan overflow-hidden flex items-center justify-center flex-shrink-0">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-black text-plexivia-cyan">
                      {getInitials(user.name)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-plexivia-white truncate">{user.name}</h2>
                  <p className="text-xs text-plexivia-muted truncate">{user.email}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('overview')}
                    className="text-[11px] font-semibold text-plexivia-cyan hover:text-plexivia-green mt-1 transition-colors"
                  >
                    Change photo
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <nav className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-2 space-y-1">
                {navTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                        isActive
                          ? 'bg-plexivia-cyan/15 text-plexivia-cyan border border-plexivia-cyan/30'
                          : 'text-plexivia-muted hover:text-plexivia-white hover:bg-plexivia-card border border-transparent'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}

                <div className="pt-2 mt-2 border-t border-plexivia-border">
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      showNotification('Logged out');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              </nav>
            </aside>

            {/* RIGHT MAIN CONTENT PANEL */}
            <div className="lg:col-span-8">
              {/* TAB 1: PROFILE OVERVIEW & PHOTO UPLOAD */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Stats Strip */}
                  <div className="grid grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="bg-plexivia-surface border border-plexivia-border hover:border-plexivia-cyan/50 rounded-2xl p-4 text-left transition-all"
                    >
                      <div className="text-2xl font-black text-plexivia-cyan tabular-nums">
                        {orders.length}
                      </div>
                      <div className="text-xs text-plexivia-muted mt-0.5">Total Orders</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('addresses')}
                      className="bg-plexivia-surface border border-plexivia-border hover:border-plexivia-cyan/50 rounded-2xl p-4 text-left transition-all"
                    >
                      <div className="text-2xl font-black text-plexivia-green tabular-nums">
                        {addresses.length}
                      </div>
                      <div className="text-xs text-plexivia-muted mt-0.5">Saved Addresses</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('wishlist')}
                      className="bg-plexivia-surface border border-plexivia-border hover:border-plexivia-cyan/50 rounded-2xl p-4 text-left transition-all"
                    >
                      <div className="text-2xl font-black text-plexivia-white tabular-nums">
                        {wishlist.length}
                      </div>
                      <div className="text-xs text-plexivia-muted mt-0.5">Wishlist Items</div>
                    </button>
                  </div>

                  {/* Profile Picture & Personal Details Card */}
                  <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sm:p-8 space-y-6">
                    <h3 className="text-base font-bold text-plexivia-white">
                      Personal Information & Profile Picture
                    </h3>

                    {/* Profile Picture Upload Row */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl bg-plexivia-card border border-plexivia-border">
                      <div className="relative w-20 h-20 rounded-full bg-plexivia-dark border-2 border-plexivia-cyan overflow-hidden flex items-center justify-center flex-shrink-0">
                        {user.avatar ? (
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xl font-black text-plexivia-cyan">
                            {getInitials(user.name)}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 space-y-2">
                        <div className="text-sm font-semibold text-plexivia-white">
                          Profile Photo
                        </div>
                        <p className="text-xs text-plexivia-muted">
                          Upload a JPG, PNG, or WebP portrait for your account.
                        </p>
                        <div className="flex items-center gap-2.5 flex-wrap pt-1">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-plexivia-cyan hover:bg-plexivia-green text-plexivia-dark font-bold text-xs transition-colors"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Upload Photo</span>
                          </button>

                          {user.avatar && (
                            <button
                              type="button"
                              onClick={() => updateProfile({ avatar: undefined })}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 font-semibold text-xs transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Editable Profile Fields */}
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={profilePhone}
                            onChange={(e) => setProfilePhone(e.target.value)}
                            placeholder="+880 1700-000000"
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                        />
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm transition-colors"
                        >
                          Save Changes
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 2: RECENT ORDERS LIST */}
              {activeTab === 'orders' && (
                <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-plexivia-white">Recent Orders</h3>
                      <p className="text-xs text-plexivia-muted">
                        Review your purchase history and track active deliveries
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('shop')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-plexivia-cyan hover:bg-plexivia-green text-plexivia-dark text-xs font-bold transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Shop More</span>
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="py-12 text-center bg-plexivia-card border border-plexivia-border rounded-xl">
                      <Package className="w-10 h-10 text-plexivia-muted mx-auto mb-3" />
                      <p className="text-sm font-semibold text-plexivia-white">No orders yet</p>
                      <p className="text-xs text-plexivia-muted mt-1">
                        Once you place an order, it will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => {
                        const isExpanded = expandedOrderId === order.id;
                        const isDelivered = order.status === 'Delivered';
                        return (
                          <div
                            key={order.id}
                            className="bg-plexivia-card border border-plexivia-border rounded-2xl p-4 sm:p-5 space-y-4"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-plexivia-border">
                              <div>
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <span className="font-mono text-sm font-bold text-plexivia-white">
                                    {order.orderNumber}
                                  </span>
                                  <span
                                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                      isDelivered
                                        ? 'bg-plexivia-green/15 text-plexivia-green border border-plexivia-green/30'
                                        : 'bg-plexivia-cyan/15 text-plexivia-cyan border border-plexivia-cyan/30'
                                    }`}
                                  >
                                    {order.status}
                                  </span>
                                </div>
                                <p className="text-xs text-plexivia-muted mt-1">
                                  Placed on {order.date} · {order.items.length}{' '}
                                  {order.items.length === 1 ? 'item' : 'items'}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-base font-extrabold text-plexivia-green tabular-nums mr-2">
                                  {CONFIG.currencySymbol}
                                  {order.total.toLocaleString()}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedOrderId(isExpanded ? null : order.id)
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-plexivia-surface border border-plexivia-border hover:border-plexivia-cyan text-xs font-semibold text-plexivia-white transition-colors"
                                >
                                  {isExpanded ? 'Hide Details' : 'Details'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenTrackOrder(order)}
                                  className="px-3 py-1.5 rounded-lg bg-plexivia-cyan hover:bg-plexivia-green text-plexivia-dark text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Track Order</span>
                                </button>
                              </div>
                            </div>

                            {/* Item Previews */}
                            <div className="flex items-center gap-3 overflow-x-auto pb-1">
                              {order.items.map((item, idx) => (
                                <div
                                  key={`${item.productId}-${idx}`}
                                  className="flex items-center gap-2.5 bg-plexivia-surface border border-plexivia-border rounded-xl p-2 pr-3 flex-shrink-0"
                                >
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-10 h-10 rounded-lg object-cover bg-plexivia-dark"
                                  />
                                  <div className="text-xs">
                                    <div className="font-semibold text-plexivia-white max-w-[140px] truncate">
                                      {item.name}
                                    </div>
                                    <div className="text-[11px] text-plexivia-muted">
                                      Qty {item.quantity} · {CONFIG.currencySymbol}
                                      {item.price.toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Expanded Details */}
                            {isExpanded && (
                              <div className="pt-3 border-t border-plexivia-border grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-plexivia-muted">
                                <div>
                                  <span className="font-semibold text-plexivia-white block mb-0.5">
                                    Shipping Address
                                  </span>
                                  <span>{order.shippingAddress}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-plexivia-white block mb-0.5">
                                    Payment & Tracking
                                  </span>
                                  <span className="uppercase">{order.paymentMethod}</span> ·{' '}
                                  <span className="font-mono text-plexivia-cyan">
                                    {order.trackingCode}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: ORDER TRACKING */}
              {activeTab === 'tracking' && (
                <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-plexivia-white">Track Your Order</h3>
                    <p className="text-xs text-plexivia-muted mt-0.5">
                      Enter your order number or tracking ID to view real-time fulfillment progress
                    </p>
                  </div>

                  {/* Tracking Search Input */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-plexivia-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={trackingQuery}
                        onChange={(e) => setTrackingQuery(e.target.value)}
                        placeholder="Enter Order # (e.g. PLX-84920)"
                        className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-sm text-plexivia-white"
                      />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {orders.slice(0, 3).map((ord) => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setTrackingQuery(ord.orderNumber)}
                          className={`px-3 py-2 rounded-xl text-xs font-mono font-semibold border transition-colors ${
                            trackingQuery.trim().toLowerCase() === ord.orderNumber.toLowerCase()
                              ? 'bg-plexivia-cyan/15 border-plexivia-cyan text-plexivia-cyan'
                              : 'bg-plexivia-card border-plexivia-border text-plexivia-muted hover:text-plexivia-white'
                          }`}
                        >
                          {ord.orderNumber}
                        </button>
                      ))}
                    </div>
                  </div>

                  {trackedOrder ? (
                    <div className="space-y-6 pt-2">
                      {/* Summary Banner */}
                      <div className="p-4 rounded-xl bg-plexivia-card border border-plexivia-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-plexivia-muted">
                            Tracking ID:{' '}
                            <span className="font-mono text-plexivia-cyan font-bold">
                              {trackedOrder.trackingCode}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-plexivia-white mt-1">
                            Current Status:{' '}
                            <span className="text-plexivia-green">{trackedOrder.status}</span>
                          </div>
                          <div className="text-xs text-plexivia-muted mt-0.5">
                            Destination: {trackedOrder.shippingAddress}
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <div className="text-xs text-plexivia-muted">Order Total</div>
                          <div className="text-base font-extrabold text-plexivia-white tabular-nums">
                            {CONFIG.currencySymbol}
                            {trackedOrder.total.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Vertical Timeline */}
                      <div className="space-y-4 pl-2">
                        {trackedOrder.timeline.map((step, index) => {
                          const isLast = index === trackedOrder.timeline.length - 1;
                          return (
                            <div key={step.step} className="relative flex items-start gap-4">
                              {!isLast && (
                                <div
                                  className={`absolute left-3.5 top-7 bottom-[-16px] w-0.5 ${
                                    step.completed ? 'bg-plexivia-cyan' : 'bg-plexivia-border'
                                  }`}
                                />
                              )}
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border ${
                                  step.completed
                                    ? 'bg-plexivia-cyan/20 border-plexivia-cyan text-plexivia-cyan'
                                    : 'bg-plexivia-card border-plexivia-border text-plexivia-muted'
                                }`}
                              >
                                {step.completed ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5" />
                                )}
                              </div>

                              <div className="flex-1 pb-2">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span
                                    className={`text-sm font-bold ${
                                      step.completed ? 'text-plexivia-white' : 'text-plexivia-muted'
                                    }`}
                                  >
                                    {step.step}
                                  </span>
                                  <span className="text-[11px] text-plexivia-muted font-mono">
                                    {step.date}
                                  </span>
                                </div>
                                <p className="text-xs text-plexivia-muted mt-0.5">
                                  {step.description}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="py-10 text-center bg-plexivia-card border border-plexivia-border rounded-xl">
                      <Truck className="w-8 h-8 text-plexivia-muted mx-auto mb-2" />
                      <p className="text-sm font-semibold text-plexivia-white">
                        No order found for "{trackingQuery}"
                      </p>
                      <p className="text-xs text-plexivia-muted mt-1">
                        Check your order number or select one of your recent orders above.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: SAVED ADDRESSES */}
              {activeTab === 'addresses' && (
                <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-plexivia-white">Saved Addresses</h3>
                      <p className="text-xs text-plexivia-muted">
                        Manage shipping locations for faster checkout
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartAddAddress}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-plexivia-cyan hover:bg-plexivia-green text-plexivia-dark font-bold text-xs transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Address</span>
                    </button>
                  </div>

                  {showAddressForm && (
                    <form
                      onSubmit={handleSaveAddress}
                      className="p-5 rounded-2xl bg-plexivia-card border border-plexivia-cyan/40 space-y-4"
                    >
                      <h4 className="text-sm font-bold text-plexivia-cyan">
                        {editingAddressId ? 'Edit Address' : 'New Delivery Address'}
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                            Label (e.g. Home, Office)
                          </label>
                          <input
                            type="text"
                            required
                            value={addrForm.label}
                            onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2 text-sm text-plexivia-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                            Recipient Name
                          </label>
                          <input
                            type="text"
                            required
                            value={addrForm.fullName}
                            onChange={(e) =>
                              setAddrForm({ ...addrForm, fullName: e.target.value })
                            }
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2 text-sm text-plexivia-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            required
                            value={addrForm.phone}
                            onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2 text-sm text-plexivia-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                            Street Address
                          </label>
                          <input
                            type="text"
                            required
                            value={addrForm.street}
                            onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2 text-sm text-plexivia-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            required
                            value={addrForm.city}
                            onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2 text-sm text-plexivia-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                            Postal Code
                          </label>
                          <input
                            type="text"
                            required
                            value={addrForm.postalCode}
                            onChange={(e) =>
                              setAddrForm({ ...addrForm, postalCode: e.target.value })
                            }
                            className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2 text-sm text-plexivia-white"
                          />
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-plexivia-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={addrForm.isDefault}
                          onChange={(e) =>
                            setAddrForm({ ...addrForm, isDefault: e.target.checked })
                          }
                          className="accent-plexivia-cyan"
                        />
                        <span>Set as default shipping address</span>
                      </label>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-xs transition-colors"
                        >
                          Save Address
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddressForm(false)}
                          className="px-4 py-2 rounded-xl bg-plexivia-surface border border-plexivia-border text-plexivia-muted hover:text-plexivia-white text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${
                          addr.isDefault
                            ? 'bg-plexivia-card border-plexivia-cyan/60'
                            : 'bg-plexivia-card border-plexivia-border'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-plexivia-cyan">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-plexivia-green/15 text-plexivia-green border border-plexivia-green/30">
                                <Star className="w-3 h-3 fill-current" />
                                Default
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-plexivia-white">{addr.fullName}</div>
                          <div className="text-xs text-plexivia-muted leading-relaxed">
                            {addr.street}, {addr.city} {addr.postalCode}
                          </div>
                          <div className="text-xs text-plexivia-muted">{addr.phone}</div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-plexivia-border">
                          {!addr.isDefault ? (
                            <button
                              type="button"
                              onClick={() => setDefaultAddress(addr.id)}
                              className="text-xs font-semibold text-plexivia-cyan hover:text-plexivia-green inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Set Default</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-plexivia-green font-medium">
                              Primary shipping address
                            </span>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEditAddress(addr)}
                              className="p-1.5 rounded-lg bg-plexivia-surface border border-plexivia-border text-plexivia-muted hover:text-plexivia-cyan hover:border-plexivia-cyan transition-colors"
                              aria-label="Edit address"
                              title="Edit address"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteAddress(addr.id)}
                              className="p-1.5 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 transition-colors"
                              aria-label="Delete address"
                              title="Delete address"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: CHANGE PASSWORD */}
              {activeTab === 'password' && (
                <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sm:p-8 max-w-xl">
                  <h3 className="text-lg font-bold text-plexivia-white">Change Password</h3>
                  <p className="text-xs text-plexivia-muted mt-1 mb-6">
                    Choose a strong password with at least 6 characters to keep your account secure.
                  </p>

                  <form onSubmit={handlePasswordSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPw ? 'text' : 'password'}
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-plexivia-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPw((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-plexivia-muted hover:text-plexivia-white"
                          aria-label="Toggle current password visibility"
                        >
                          {showCurrentPw ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPw ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-plexivia-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPw((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-plexivia-muted hover:text-plexivia-white"
                          aria-label="Toggle new password visibility"
                        >
                          {showNewPw ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-plexivia-muted uppercase mb-1.5">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                      />
                    </div>

                    {passwordError && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                        {passwordError}
                      </div>
                    )}

                    {passwordSuccess && (
                      <div className="p-3 rounded-xl bg-plexivia-green/15 border border-plexivia-green/30 text-plexivia-green text-xs">
                        {passwordSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm transition-colors"
                    >
                      Update Password
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
