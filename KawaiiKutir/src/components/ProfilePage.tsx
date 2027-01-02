import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  User,
  Package,
  Truck,
  LogOut,
  Check,
  Search,
  MapPin,
  Phone,
  Mail,
  ShoppingBag,
  PackageCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { OrderDetails } from '../types';
import { OptimizedImage } from './OptimizedImage';

const TRACKING_STEPS: {
  key: OrderDetails['status'];
  label: string;
  description: string;
}[] = [
  {
    key: 'processing',
    label: 'Order Processing',
    description: 'Handpacking your kawaii items with care',
  },
  {
    key: 'shipped',
    label: 'Shipped',
    description: 'Handed over to carrier & in transit',
  },
  {
    key: 'out-for-delivery',
    label: 'Out for Delivery',
    description: 'Arriving at your destination soon',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Package delivered to your address',
  },
];

const STATUS_LABELS: Record<OrderDetails['status'], string> = {
  processing: 'Processing',
  shipped: 'Shipped',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
};

export const ProfilePage: React.FC = () => {
  const {
    getCurrentMember,
    logoutMember,
    updateMemberInfo,
    openAuthModal,
    setActivePage,
    profileTab,
    setProfileTab,
    orders,
    trackedOrderId,
    setTrackedOrderId,
    updateOrderStatus,
    currency,
  } = useStore();

  const member = getCurrentMember();

  const [formState, setFormState] = useState({
    fullName: member?.fullName || '',
    email: member?.email || '',
    phone: member?.phone || '',
    address: member?.address || '',
    city: member?.city || '',
    zipCode: member?.zipCode || '',
    country: member?.country || '',
  });
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const [trackingQuery, setTrackingQuery] = useState(trackedOrderId || '');

  useEffect(() => {
    if (member) {
      setFormState({
        fullName: member.fullName,
        email: member.email,
        phone: member.phone || '',
        address: member.address || '',
        city: member.city || '',
        zipCode: member.zipCode || '',
        country: member.country || '',
      });
    }
  }, [member?.id, member?.fullName, member?.email, member?.phone, member?.address, member?.city, member?.zipCode, member?.country]);

  useEffect(() => {
    if (trackedOrderId) {
      setTrackingQuery(trackedOrderId);
    }
  }, [trackedOrderId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const memberOrders = member
    ? orders.filter(
        (o) =>
          o.memberId === member.id ||
          o.shippingAddress.email.toLowerCase() === member.email.toLowerCase()
      )
    : [];

  const activeTrackedOrder =
    orders.find(
      (o) =>
        o.orderId.toLowerCase() === (trackedOrderId || '').trim().toLowerCase() ||
        o.trackingNumber.toLowerCase() === (trackedOrderId || '').trim().toLowerCase()
    ) || null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');

    const res = updateMemberInfo(formState);
    if (res.ok) {
      setSaveMessage('Member information updated successfully!');
      setTimeout(() => setSaveMessage(''), 3000);
    } else {
      setSaveError(res.error || 'Could not update profile.');
    }
  };

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingQuery.trim()) {
      setTrackedOrderId(trackingQuery.trim());
    }
  };

  const handleAdvanceStatus = (order: OrderDetails) => {
    const orderFlow: OrderDetails['status'][] = [
      'processing',
      'shipped',
      'out-for-delivery',
      'delivered',
    ];
    const currentIdx = orderFlow.indexOf(order.status);
    if (currentIdx < orderFlow.length - 1) {
      updateOrderStatus(order.orderId, orderFlow[currentIdx + 1]);
    }
  };

  const renderTrackingContent = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-gray-900">Track Your Order</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Enter your Order ID (e.g. KK-123456) or select one of your recent orders below.
          </p>
        </div>

        <form onSubmit={handleTrackSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-pink-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              placeholder="Enter Order ID or Tracking Number (e.g. KK-123456)"
              className="w-full text-xs sm:text-sm pl-10 pr-4 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
            />
          </div>
          <button
            type="submit"
            className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            Track Order
          </button>
        </form>

        {memberOrders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-gray-500">Your orders:</span>
            {memberOrders.slice(0, 5).map((o) => (
              <button
                key={o.orderId}
                type="button"
                onClick={() => {
                  setTrackingQuery(o.orderId);
                  setTrackedOrderId(o.orderId);
                }}
                className={`text-xs font-mono font-bold px-3 py-1 rounded-lg border transition-colors cursor-pointer ${
                  activeTrackedOrder?.orderId === o.orderId
                    ? 'bg-pink-500 text-white border-pink-500'
                    : 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100'
                }`}
              >
                {o.orderId}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTrackedOrder ? (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-pink-100">
            <div>
              <div className="text-xs text-gray-500">Order ID</div>
              <div className="text-lg font-black text-gray-900 font-mono">
                {activeTrackedOrder.orderId}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                Tracking #: <span className="font-mono font-semibold text-pink-600">{activeTrackedOrder.trackingNumber}</span>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-xs text-gray-500">Estimated Delivery</div>
              <div className="text-sm font-bold text-emerald-600">
                {activeTrackedOrder.estimatedDelivery}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                Status: <span className="font-bold text-gray-800">{STATUS_LABELS[activeTrackedOrder.status]}</span>
              </div>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Shipment Progress
              </h3>
              {activeTrackedOrder.status !== 'delivered' && (
                <button
                  type="button"
                  onClick={() => handleAdvanceStatus(activeTrackedOrder)}
                  className="text-xs font-bold text-pink-600 hover:text-pink-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Simulate Next Update</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {TRACKING_STEPS.map((step, idx) => {
                const currentIdx = TRACKING_STEPS.findIndex(
                  (s) => s.key === activeTrackedOrder.status
                );
                const isCompleted = idx <= currentIdx;
                const isCurrent = idx === currentIdx;

                return (
                  <div
                    key={step.key}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'border-pink-400 bg-pink-50/70 shadow-2xs'
                        : isCompleted
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-gray-100 bg-gray-50/50 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0 ${
                          isCompleted
                            ? isCurrent
                              ? 'bg-pink-500'
                              : 'bg-emerald-500'
                            : 'bg-gray-300'
                        }`}
                      >
                        {isCompleted ? (
                          isCurrent && step.key !== 'delivered' ? (
                            <Truck className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <span className="text-xs font-bold text-gray-900">{step.label}</span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-snug">{step.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipping Destination & Items */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-pink-100">
            <div className="bg-pink-50/40 p-4 rounded-2xl border border-pink-100 space-y-1.5 text-xs">
              <div className="font-bold text-gray-900 flex items-center gap-1.5 mb-1">
                <MapPin className="w-3.5 h-3.5 text-pink-500" />
                <span>Shipping Destination</span>
              </div>
              <div className="font-semibold text-gray-800">
                {activeTrackedOrder.shippingAddress.fullName}
              </div>
              <div className="text-gray-600">{activeTrackedOrder.shippingAddress.address}</div>
              <div className="text-gray-600">
                {activeTrackedOrder.shippingAddress.city}, {activeTrackedOrder.shippingAddress.zipCode}
              </div>
              <div className="text-gray-500">{activeTrackedOrder.shippingAddress.email}</div>
            </div>

            <div className="bg-pink-50/40 p-4 rounded-2xl border border-pink-100 space-y-2">
              <div className="font-bold text-xs text-gray-900 flex items-center justify-between">
                <span>Items ({activeTrackedOrder.items.length})</span>
                <span className="text-pink-600 font-black">
                  Total: {currency}
                  {activeTrackedOrder.total.toFixed(2)}
                </span>
              </div>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {activeTrackedOrder.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs">
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-white border border-pink-100 shrink-0">
                      <OptimizedImage
                        src={item.product.images[0]}
                        alt={item.product.title}
                        aspectRatio="aspect-square"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-800 truncate">
                        {item.product.title}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        Qty: {item.quantity}
                        {item.selectedVariant ? ` • ${item.selectedVariant.name}` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 border border-pink-100 text-center space-y-2">
          <PackageCheck className="w-10 h-10 text-pink-300 mx-auto" />
          <h3 className="font-bold text-sm text-gray-800">
            {trackedOrderId
              ? `No order found matching "${trackedOrderId}"`
              : 'Enter an Order ID above to view live tracking'}
          </h3>
          <p className="text-xs text-gray-500">
            Place an order from your cart to generate an Order ID and tracking number.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-fade-in">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-pink-100">
        <button
          onClick={() => setActivePage('home')}
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-pink-600 transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Shop</span>
        </button>

        {member && (
          <button
            onClick={logoutMember}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-rose-600 bg-pink-50 hover:bg-rose-50 px-3.5 py-2 rounded-xl border border-pink-100 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        )}
      </div>

      {!member ? (
        <div className="space-y-8">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-xs text-center max-w-xl mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center mx-auto">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900">Member Account</h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Sign in or create a Kawaii Kutir membership account to manage your profile, view your order history, and track shipments.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => openAuthModal('login')}
                className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-sm px-6 py-2.5 rounded-2xl shadow-sm transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="bg-white hover:bg-pink-50 text-pink-600 font-bold text-sm px-6 py-2.5 rounded-2xl border border-pink-200 transition-colors cursor-pointer"
              >
                Register Account
              </button>
            </div>
          </div>

          {/* Allow guest order tracking by Order ID */}
          {renderTrackingContent()}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Member Summary Header */}
          <div className="bg-gradient-to-r from-pink-50 via-white to-purple-50 rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-400 text-white font-black text-xl flex items-center justify-center shadow-sm shrink-0">
                {member.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900">
                  {member.fullName}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500">{member.email}</p>
                <p className="text-[11px] text-pink-600 font-semibold mt-0.5">
                  Member since {member.joinedAt} • {memberOrders.length} Order
                  {memberOrders.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setProfileTab('info')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  profileTab === 'info'
                    ? 'bg-pink-500 text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-pink-50 border border-pink-100'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Member Info</span>
              </button>

              <button
                onClick={() => setProfileTab('orders')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  profileTab === 'orders'
                    ? 'bg-pink-500 text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-pink-50 border border-pink-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Order List ({memberOrders.length})</span>
              </button>

              <button
                onClick={() => setProfileTab('tracking')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  profileTab === 'tracking'
                    ? 'bg-pink-500 text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-pink-50 border border-pink-100'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Order Tracking</span>
              </button>
            </div>
          </div>

          {/* Tab 1: Member Info Update */}
          {profileTab === 'info' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-xs space-y-5"
            >
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">Member Information</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Update your personal details and default shipping address for faster checkout.
                </p>
              </div>

              {saveError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                  {saveError}
                </div>
              )}

              {saveMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Full Name<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={formState.fullName}
                      onChange={(e) =>
                        setFormState({ ...formState, fullName: e.target.value })
                      }
                      className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Email Address<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Phone Number<span className="text-rose-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={formState.country}
                    onChange={(e) => setFormState({ ...formState, country: e.target.value })}
                    placeholder="United States"
                    className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Street Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-pink-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={formState.address}
                      onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                      placeholder="742 Sakura Blossom Way"
                      className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    placeholder="San Francisco"
                    className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Zip / Postal Code
                  </label>
                  <input
                    type="text"
                    value={formState.zipCode}
                    onChange={(e) => setFormState({ ...formState, zipCode: e.target.value })}
                    placeholder="94107"
                    className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-2xl shadow-sm transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* Tab 2: Order List */}
          {profileTab === 'orders' && (
            <div className="space-y-4">
              {memberOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 border border-pink-100 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-pink-300 mx-auto" />
                  <h3 className="font-bold text-base text-gray-900">No Orders Yet</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">
                    Once you complete a purchase, your order history and tracking numbers will appear here.
                  </p>
                  <button
                    onClick={() => setActivePage('home')}
                    className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-sm transition-colors cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                memberOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="bg-white rounded-3xl p-5 border border-pink-100 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-pink-50">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sm text-gray-900">
                            {order.orderId}
                          </span>
                          <span className="text-xs font-semibold text-pink-600">
                            • {STATUS_LABELS[order.status]}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Placed on {order.createdAt} • Tracking: {order.trackingNumber}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-[11px] text-gray-500">Total</div>
                          <div className="font-black text-sm text-gray-900">
                            {currency}
                            {order.total.toFixed(2)}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setTrackedOrderId(order.orderId);
                            setTrackingQuery(order.orderId);
                            setProfileTab('tracking');
                          }}
                          className="inline-flex items-center gap-1.5 bg-pink-100 hover:bg-pink-500 text-pink-700 hover:text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Track Order</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2.5 bg-pink-50/40 p-2 rounded-xl border border-pink-100/70"
                        >
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-white border border-pink-100 shrink-0">
                            <OptimizedImage
                              src={item.product.images[0]}
                              alt={item.product.title}
                              aspectRatio="aspect-square"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-gray-800 truncate">
                              {item.product.title}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              Qty: {item.quantity} • {currency}
                              {(item.product.price * item.quantity).toFixed(2)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab 3: Order Tracking */}
          {profileTab === 'tracking' && renderTrackingContent()}
        </div>
      )}
    </div>
  );
};
