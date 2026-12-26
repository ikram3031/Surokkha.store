import React, { useEffect, useMemo, useState } from 'react';
import LocationSelect, { useThanas } from './LocationSelect';
import { DISTRICTS } from '../data/districts';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import { fetchMyAddresses, fetchMyOrders, saveMyAddresses } from '../utils/customerAuth';
import { getSiteWhatsappUrl, getSiteTelUrl } from '../config/siteConfig';

const DISTRICT_NAMES = DISTRICTS.map((d) => d.name);

const COURIER_NAMES = { pathao: 'Pathao', steadfast: 'Steadfast', redx: 'RedX' };

const ORDERS_PER_PAGE = 10;

// Renders the right arrow icon.
const ArrowRightIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

// Renders the left chevron icon.
const ChevronLeftIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

// Renders the right chevron icon.
const ChevronRightIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

// Renders the layout grid icon.
const LayoutGridIcon = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <rect width="7" height="7" x="3" y="3" rx="1" />
    <rect width="7" height="7" x="14" y="3" rx="1" />
    <rect width="7" height="7" x="14" y="14" rx="1" />
    <rect width="7" height="7" x="3" y="14" rx="1" />
  </svg>
);

// Renders the log out icon.
const LogOutIcon = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" x2="9" y1="12" y2="12" />
  </svg>
);

// Renders the map pin icon.
const MapPinIcon = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

// Renders the package icon.
const PackageIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m7.5 4.27 9 5.15" />
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="m3.3 7 8.7 5 8.7-5" />
    <path d="M12 22V12" />
  </svg>
);

// Renders the pencil icon.
const PencilIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    <path d="m15 5 4 4" />
  </svg>
);

// Renders the phone icon.
const PhoneIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

// Renders the plus icon.
const PlusIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

// Renders the search icon.
const SearchIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

// Renders the shield check icon.
const ShieldCheckIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

// Renders the shopping bag icon.
const ShoppingBagIcon = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

// Renders the trash icon.
const Trash2Icon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    <line x1="10" x2="10" y1="11" y2="17" />
    <line x1="14" x2="14" y1="11" y2="17" />
  </svg>
);

// Renders the truck icon.
const TruckIcon = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
    <path d="M15 18H9" />
    <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
    <circle cx="17" cy="18" r="2" />
    <circle cx="7" cy="18" r="2" />
  </svg>
);

// Renders the close icon.
const XIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

// Extracts up to two uppercase initials from a customer's full name.
const getInitials = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Returns true when an order is still in progress.
const isActiveOrder = (o) => ['pending', 'confirmed', 'shipped', 'out'].includes(o.status);

// Returns a comparable timestamp for sorting orders newest first.
const getOrderTime = (o) => new Date(o.updatedAt || o.createdAt || 0).getTime();

// Resolves a display name for the order's courier provider.
const getCourierName = (o) =>
  o?.courier?.provider ? COURIER_NAMES[o.courier.provider.toLowerCase()] || o.courier.provider : '—';

// Renders a thumbnail for an order item or a fallback package icon.
const ItemThumb = ({ image, size = 'w-12 h-12' }) => {
  if (image) {
    return <img src={image} alt="" loading="lazy" className={`${size} rounded-lg object-cover shrink-0 bg-[#EADFD0]`} />;
  }
  return (
    <div className={`${size} rounded-lg bg-[#F5D9E0] grid place-items-center shrink-0`}>
      <PackageIcon className="w-5 h-5 text-[#6B1028]/60" />
    </div>
  );
};

// Renders the post-login customer member dashboard with overview, orders, tracking, and addresses.
export const CustomerDashboard = ({ customer, onSignOut }) => {
  const { isBn, formatNumber, formatPrice } = useTranslation();
  const showToast = useStore((state) => state.showToast);

  // Selects English or Bengali copy based on the active language.
  const L = (en, bnText) => (isBn ? bnText : en);

  // Formats a numeric value in the active language digits.
  const bn = (val) => formatNumber(val);

  // Formats a BDT amount with the taka symbol.
  const taka = (val) => formatPrice(val);

  const statusMeta = useMemo(
    () => ({
      pending: { label: L('Pending', 'অপেক্ষমাণ'), cls: 'bg-slate-100 text-slate-700 border-slate-200', step: 0 },
      confirmed: { label: L('Confirmed', 'কনফার্মড'), cls: 'bg-sky-50 text-sky-800 border-sky-200', step: 1 },
      shipped: { label: L('Shipped', 'পাঠানো হয়েছে'), cls: 'bg-indigo-50 text-indigo-800 border-indigo-200', step: 3 },
      out: { label: L('Out for Delivery', 'ডেলিভারির পথে'), cls: 'bg-amber-50 text-amber-800 border-amber-200', step: 4 },
      delivered: { label: L('Delivered', 'ডেলিভারি সম্পন্ন'), cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', step: 5 },
      cancelled: { label: L('Cancelled', 'বাতিল'), cls: 'bg-red-50 text-red-700 border-red-200', step: -1 },
      returned: { label: L('Returned', 'ফেরত'), cls: 'bg-stone-100 text-stone-700 border-stone-300', step: -1 },
    }),
    [isBn],
  );

  const trackSteps = useMemo(
    () => [
      { t: L('Order Placed', 'অর্ডার গ্রহণ'), d: L('We have received your order.', 'আমরা আপনার অর্ডার পেয়েছি।') },
      { t: L('Order Confirmed', 'অর্ডার কনফার্মড'), d: L('Confirmed by phone call with our team.', 'আমাদের টিম ফোনে কনফার্ম করেছে।') },
      { t: L('Packed Securely', 'নিরাপদভাবে প্যাক করা'), d: L('Sealed in sturdy packaging so it arrives intact.', 'মজবুত প্যাকেটে সিল করা, অক্ষত অবস্থায় পৌঁছাবে।') },
      { t: L('Handed to Courier', 'কুরিয়ারে হস্তান্তর'), d: L('Picked up by the courier partner.', 'কুরিয়ার পার্টনার পার্সেল সংগ্রহ করেছে।') },
      { t: L('Out for Delivery', 'ডেলিভারির পথে'), d: L('Rider is on the way to your address.', 'রাইডার আপনার ঠিকানার পথে আছেন।') },
      { t: L('Delivered', 'ডেলিভারি সম্পন্ন'), d: L('Parcel received and payment collected.', 'পার্সেল গ্রহণ ও পেমেন্ট সম্পন্ন হয়েছে।') },
    ],
    [isBn],
  );

  const addrLabels = useMemo(
    () => ({
      Home: L('Home', 'বাসা'),
      Office: L('Office', 'অফিস'),
      Other: L('Other', 'অন্যান্য'),
    }),
    [isBn],
  );

  // Translates an address label into the active language.
  const getAddrLabel = (label) => addrLabels[label] ?? label;

  // Formats an ISO timestamp into a short date string.
  const fmtDate = (iso) =>
    iso ? new Date(iso).toLocaleDateString(L('en-GB', 'bn-BD'), { day: '2-digit', month: 'short', year: 'numeric' }) : '';

  // Formats an ISO timestamp into a short date and time string.
  const fmtDateTime = (iso) =>
    iso
      ? new Date(iso).toLocaleString(L('en-GB', 'bn-BD'), {
          day: '2-digit',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
      : '';

  // Builds the known timestamp for each delivery tracking step.
  const getStepTimes = (o) => [
    fmtDateTime(o.createdAt),
    '',
    '',
    fmtDateTime(o.courier?.dispatchedAt),
    o.status === 'out' ? fmtDateTime(o.courier?.lastEventAt) : '',
    fmtDateTime(o.courier?.deliveredAt || (o.status === 'delivered' ? o.updatedAt : null)),
  ];

  // Returns the localized payment method label for an order.
  const getPayLabel = (o) =>
    o.paymentMethod === 'cod' || !o.paymentMethod ? L('Cash on Delivery', 'ক্যাশ অন ডেলিভারি') : o.paymentMethod.toUpperCase();

  // Renders a status pill badge for an order status.
  const renderStatusBadge = (status) => {
    const meta = statusMeta[status] || statusMeta.pending;
    return (
      <span className={`inline-flex items-center text-xs font-semibold border px-2.5 py-1 rounded-full ${meta.cls}`}>
        {meta.label}
      </span>
    );
  };

  const [tab, setTab] = useState('overview');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [trackInput, setTrackInput] = useState('');
  const [trackedOrderId, setTrackedOrderId] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [trackError, setTrackError] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [savingAddresses, setSavingAddresses] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    division: '',
    district: '',
    area: '',
    address: '',
    label: 'Home',
    isDefault: false,
  });

  const { options: formThanas } = useThanas(formState.district);

  useEffect(() => {
    let alive = true;
    fetchMyOrders()
      .then((list) => {
        if (!alive) return;
        const safeList = Array.isArray(list) ? list : [];
        setOrders(safeList);
        const first = safeList.find(isActiveOrder) || safeList[0];
        if (first) {
          setTrackInput(first.id);
          setTrackedOrderId(first.id);
        }
      })
      .catch((err) => {
        if (alive) {
          setOrdersError(err instanceof Error ? err.message : L('Could not load your orders', 'আপনার অর্ডার লোড করা যায়নি'));
        }
      })
      .finally(() => {
        if (alive) setOrdersLoading(false);
      });

    fetchMyAddresses()
      .then((list) => {
        if (alive) setAddresses(Array.isArray(list) ? list : []);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  // Persists the updated address list to the backend and rolls back on failure.
  const persistAddresses = async (next, okMessage) => {
    const prev = addresses;
    setAddresses(next);
    setSavingAddresses(true);
    try {
      const saved = await saveMyAddresses(next);
      setAddresses(Array.isArray(saved) ? saved : next);
      showToast(okMessage);
      return true;
    } catch (err) {
      setAddresses(prev);
      showToast(err instanceof Error ? err.message : L('Could not save the address', 'ঠিকানা সংরক্ষণ করা যায়নি'));
      return false;
    } finally {
      setSavingAddresses(false);
    }
  };

  const firstName = String(customer?.name || '').trim().split(/\s+/)[0] || 'there';
  const initials = getInitials(customer?.name);
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const activeOrder = orders.find((o) => o.status === 'out') || orders.find(isActiveOrder) || null;
  const inTransit = orders.filter((o) => o.status === 'shipped' || o.status === 'out').length;
  const totalSpent = orders.filter((o) => o.status === 'delivered').reduce((sum, o) => sum + Number(o.total || 0), 0);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders
      .filter((o) => !q || o.id.toLowerCase().includes(q) || (o.items || []).some((i) => i.name.toLowerCase().includes(q)))
      .sort((a, b) => getOrderTime(b) - getOrderTime(a));
  }, [orderSearch, orders]);

  const orderPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const currentOrderPage = Math.min(orderPage, orderPages);
  const pagedOrders = filteredOrders.slice(
    (currentOrderPage - 1) * ORDERS_PER_PAGE,
    currentOrderPage * ORDERS_PER_PAGE,
  );

  // Changes the active orders page and scrolls to the top.
  const goToOrderPage = (p) => {
    setOrderPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const trackedOrder = useMemo(() => {
    const clean = trackedOrderId.trim().toLowerCase().replace(/^#/, '');
    return clean ? orders.find((o) => o.id.toLowerCase() === clean) || null : null;
  }, [trackedOrderId, orders]);

  // Switches the active dashboard tab and scrolls to the top.
  const switchTab = (next) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Opens the tracking tab pre-filled with the selected order ID.
  const openTracking = (id) => {
    setTrackInput(id);
    setTrackedOrderId(id);
    setTrackError(false);
    switchTab('tracking');
  };

  // Handles submitting the order tracking search form.
  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const clean = trackInput.trim().toLowerCase().replace(/^#/, '');
    const found = orders.find((o) => o.id.toLowerCase() === clean);
    if (!found) {
      setTrackError(true);
      setTrackedOrderId('');
    } else {
      setTrackError(false);
      setTrackedOrderId(found.id);
    }
  };

  // Opens the address modal for creating a new address or editing an existing one.
  const openAddressModal = (addr) => {
    if (addr) {
      setEditingId(addr.id);
      setFormState({
        name: addr.name,
        phone: addr.phone,
        division: addr.division || '',
        district: addr.district,
        area: addr.area,
        address: addr.address,
        label: addr.label || 'Home',
        isDefault: Boolean(addr.isDefault),
      });
    } else {
      setEditingId(null);
      setFormState({
        name: customer?.name || '',
        phone: customer?.phone || '',
        division: '',
        district: '',
        area: '',
        address: '',
        label: 'Home',
        isDefault: addresses.length === 0,
      });
    }
    setModalOpen(true);
  };

  // Validates and saves the address form submission.
  const saveAddress = async (e) => {
    e.preventDefault();
    if (!formState.district || !formState.area) {
      showToast(!formState.district ? L('Select a district', 'জেলা নির্বাচন করুন') : L('Select a thana / upazila', 'থানা / উপজেলা নির্বাচন করুন'));
      return;
    }
    let next = addresses.map((a) => (formState.isDefault ? { ...a, isDefault: false } : a));
    if (editingId !== null) {
      next = next.map((a) => (a.id === editingId ? { id: editingId, ...formState } : a));
    } else {
      next = [...next, { id: Date.now(), ...formState }];
    }
    if (!next.some((a) => a.isDefault) && next.length > 0) {
      next[0] = { ...next[0], isDefault: true };
    }
    const ok = await persistAddresses(
      next,
      editingId !== null ? L('Address updated', 'ঠিকানা আপডেট হয়েছে') : L('Address added', 'ঠিকানা যোগ হয়েছে'),
    );
    if (ok) setModalOpen(false);
  };

  // Marks the chosen address as the default delivery address.
  const setDefaultAddress = (id) => {
    persistAddresses(
      addresses.map((a) => ({ ...a, isDefault: a.id === id })),
      L('Default address updated', 'ডিফল্ট ঠিকানা আপডেট হয়েছে'),
    );
  };

  // Confirms and removes a saved address.
  const deleteAddress = (id) => {
    if (!window.confirm(L('Remove this address?', 'এই ঠিকানাটি মুছে ফেলবেন?'))) return;
    persistAddresses(
      addresses.filter((a) => a.id !== id),
      L('Address removed', 'ঠিকানা মুছে ফেলা হয়েছে'),
    );
  };

  const navItems = [
    { id: 'overview', label: L('Overview', 'সারসংক্ষেপ'), icon: <LayoutGridIcon /> },
    {
      id: 'orders',
      label: L('My Orders', 'আমার অর্ডার'),
      icon: <ShoppingBagIcon />,
      badge: orders.length,
    },
    { id: 'tracking', label: L('Track Order', 'অর্ডার ট্র্যাক'), icon: <TruckIcon /> },
    { id: 'addresses', label: L('Addresses', 'ঠিকানা'), icon: <MapPinIcon /> },
  ];

  // Renders the active order progress card on the overview tab.
  const renderActiveOrderCard = () => {
    if (!activeOrder) return null;
    const steps = [
      L('Placed', 'অর্ডার গ্রহণ'),
      L('Confirmed', 'কনফার্মড'),
      L('Shipped', 'পাঠানো হয়েছে'),
      L('Out for Delivery', 'ডেলিভারির পথে'),
      L('Delivered', 'ডেলিভারি সম্পন্ন'),
    ];
    const stepMap = { pending: 0, confirmed: 1, shipped: 2, out: 3, delivered: 4, cancelled: 0, returned: 0 };
    const cur = stepMap[activeOrder.status] ?? 0;

    return (
      <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#EADFD0]">
          <div>
            <h2 className="font-serif text-xl">{L('Active Order', 'চলমান অর্ডার')}</h2>
            <p className="text-sm text-[#5E4E52]">
              {L('Order', 'অর্ডার')} <span className="font-semibold text-[#1C1215]">#{activeOrder.id}</span> · {L('placed', 'অর্ডারের তারিখ')}{' '}
              {fmtDate(activeOrder.createdAt)}
            </p>
          </div>
          {renderStatusBadge(activeOrder.status)}
        </div>
        <div className="px-5 sm:px-6 py-6">
          <div className="relative">
            <div className="absolute top-3 left-[10%] right-[10%] h-0.5 bg-[#EADFD0]" />
            <div
              className="absolute top-3 left-[10%] h-0.5 bg-[#6B1028]"
              style={{ width: `${(cur / (steps.length - 1)) * 80}%` }}
            />
            <ol className="relative grid grid-cols-5 text-center text-[11px] sm:text-xs">
              {steps.map((label, i) => (
                <li key={label}>
                  {i < cur ? (
                    <span className="mx-auto w-6 h-6 rounded-full bg-[#6B1028] text-[#FAF6F0] grid place-items-center">✓</span>
                  ) : i === cur ? (
                    <span className="mx-auto w-6 h-6 rounded-full bg-[#6B1028] ring-4 ring-[#F5D9E0] grid place-items-center">
                      <span className="w-2 h-2 bg-[#FAF6F0] rounded-full" />
                    </span>
                  ) : (
                    <span className="mx-auto w-6 h-6 rounded-full bg-white border-2 border-[#EADFD0] block" />
                  )}
                  <p className={`mt-2 ${i <= cur ? 'font-semibold' : 'text-[#5E4E52]'} ${i === cur ? 'text-[#6B1028]' : ''}`}>
                    {label}
                  </p>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 bg-[#FAF6F0] rounded-xl p-4">
            <div className="text-sm">
              <p className="text-[#5E4E52]">{L('Expected delivery', 'সম্ভাব্য ডেলিভারি')}</p>
              <p className="font-semibold">{activeOrder.status === 'out' ? L('Today', 'আজ') : L('2–3 days', '২–৩ দিন')}</p>
            </div>
            <div className="text-sm">
              <p className="text-[#5E4E52]">{activeOrder.paymentStatus === 'paid' ? L('Paid', 'পরিশোধিত') : L('Pay on delivery', 'ডেলিভারিতে পরিশোধ')}</p>
              <p className="font-semibold text-lg text-[#6B1028]">{taka(activeOrder.total)}</p>
            </div>
            <button
              type="button"
              onClick={() => openTracking(activeOrder.id)}
              className="px-5 py-2.5 rounded-xl bg-[#1C1215] text-[#FAF6F0] text-sm font-semibold hover:bg-[#6B1028] transition cursor-pointer"
            >
              {L('Track Order', 'অর্ডার ট্র্যাক করুন')}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#FAF6F0] text-[#1C1215] min-h-[85vh] antialiased">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-10">
        <div className="mb-6 lg:mb-8">
          <p className="text-xs uppercase tracking-[.2em] text-[#B8955A] font-semibold">{L('My Account', 'আমার অ্যাকাউন্ট')}</p>
          <h1 className="font-serif text-3xl sm:text-4xl mt-1 tracking-tight">{L('Welcome back', 'আবার স্বাগতম')}, {firstName}</h1>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[260px_1fr] gap-6 lg:gap-8">
          <aside>
            <div className="hidden lg:block bg-white rounded-2xl shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] border border-[#EADFD0] p-5 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#6B1028] text-[#FAF6F0] grid place-items-center font-serif text-lg shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{customer?.name}</p>
                  <p className="text-sm text-[#5E4E52] truncate">{customer?.phone || customer?.email}</p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-[#EADFD0] text-xs text-[#5E4E52] flex justify-between">
                <span>{L('Member', 'সদস্য')}</span>
                <span className="font-semibold text-[#1C1215]">{L('Verified', 'যাচাইকৃত')}</span>
              </div>
            </div>

            <nav className="flex lg:flex-col gap-2 lg:pb-2 lg:bg-white lg:rounded-2xl lg:shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] lg:border lg:border-[#EADFD0] lg:p-2">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    aria-label={item.label}
                    className={`group relative flex-1 lg:flex-none flex items-center justify-center lg:justify-start gap-3 px-0 lg:px-4 py-3 lg:py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#1C1215] text-[#FAF6F0]'
                        : 'bg-white lg:bg-transparent border border-[#EADFD0] lg:border-0 text-[#5E4E52] hover:bg-[#F4EDE3] hover:text-[#1C1215]'
                    }`}
                  >
                    {item.icon}
                    <span className="hidden lg:inline">{item.label}</span>
                    <span
                      role="tooltip"
                      className="lg:hidden pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 z-20 whitespace-nowrap rounded-lg bg-[#1C1215] px-2.5 py-1.5 text-xs font-medium text-[#FAF6F0] shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 before:absolute before:bottom-full before:left-1/2 before:-translate-x-1/2 before:border-4 before:border-transparent before:border-b-[#1C1215] before:content-['']"
                    >
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`absolute top-1 right-1 lg:static lg:ml-auto text-[10px] lg:text-[11px] leading-none px-1.5 lg:px-2 py-0.5 rounded-full ${
                          active ? 'bg-white/15 text-[#FAF6F0]' : 'bg-[#FBEEF1] text-[#6B1028]'
                        }`}
                      >
                        {bn(item.badge)}
                      </span>
                    )}
                  </button>
                );
              })}
              <div className="hidden lg:block h-px bg-[#EADFD0] my-1" />
              <button
                type="button"
                onClick={onSignOut}
                className="hidden lg:flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 transition cursor-pointer"
              >
                <LogOutIcon />
                <span>{L('Log out', 'লগ আউট')}</span>
              </button>
            </nav>

            <div className="hidden lg:block mt-4 rounded-2xl bg-[#24171B] text-[#FAF6F0] p-5">
              <p className="font-serif text-lg">{L('Need help?', 'সাহায্য দরকার?')}</p>
              <p className="text-sm text-[#FAF6F0]/75 mt-1 leading-relaxed">
                {L('Our team is available 10 AM – 10 PM, every day.', 'আমাদের টিম প্রতিদিন সকাল ১০টা – রাত ১০টা পর্যন্ত আছে।')}
              </p>
              <a
                href={getSiteWhatsappUrl()}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#E9D9BC] hover:text-white"
              >
                {L('Chat with us', 'আমাদের সাথে কথা বলুন')}
                <ArrowRightIcon />
              </a>
            </div>
          </aside>

          <section className="min-w-0">
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-4 sm:p-5">
                    <p className="text-xs sm:text-sm text-[#5E4E52] font-medium">{L('Total Orders', 'মোট অর্ডার')}</p>
                    <p className="text-2xl sm:text-3xl font-semibold mt-2">{bn(orders.length)}</p>
                    <p className="text-xs text-[#5E4E52] mt-1">{L('All time', 'এখন পর্যন্ত')}</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-4 sm:p-5">
                    <p className="text-xs sm:text-sm text-[#5E4E52] font-medium">{L('In Transit', 'পথে আছে')}</p>
                    <p className="text-2xl sm:text-3xl font-semibold mt-2 text-amber-700">{bn(inTransit)}</p>
                    <p className="text-xs text-[#5E4E52] mt-1">{L('Arriving soon', 'শীঘ্রই পৌঁছাবে')}</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-4 sm:p-5">
                    <p className="text-xs sm:text-sm text-[#5E4E52] font-medium">{L('Delivered', 'ডেলিভারি সম্পন্ন')}</p>
                    <p className="text-2xl sm:text-3xl font-semibold mt-2 text-emerald-700">
                      {bn(orders.filter((o) => o.status === 'delivered').length)}
                    </p>
                    <p className="text-xs text-[#5E4E52] mt-1">{L('Successfully received', 'সফলভাবে গ্রহণ করা হয়েছে')}</p>
                  </div>
                  <div className="bg-[#6B1028] rounded-2xl shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-4 sm:p-5 text-[#FAF6F0]">
                    <p className="text-xs sm:text-sm text-[#FAF6F0]/80 font-medium">{L('Total Spent', 'মোট খরচ')}</p>
                    <p className="text-2xl sm:text-3xl font-semibold mt-2">{taka(totalSpent)}</p>
                    <p className="text-xs text-[#FAF6F0]/75 mt-1">{L('On delivered orders', 'ডেলিভারি সম্পন্ন অর্ডারে')}</p>
                  </div>
                </div>

                {ordersLoading && (
                  <div className="bg-white rounded-2xl border border-[#EADFD0] p-8 text-center text-sm text-[#5E4E52]">
                    {L('Loading your orders…', 'আপনার অর্ডার লোড হচ্ছে…')}
                  </div>
                )}
                {ordersError && (
                  <div className="bg-red-50 rounded-2xl border border-red-200 p-4 text-sm text-red-700">{ordersError}</div>
                )}

                {renderActiveOrderCard()}

                <div className="grid xl:grid-cols-[1fr_320px] gap-6">
                  <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)]">
                    <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#EADFD0]">
                      <h2 className="font-serif text-xl">{L('Recent Orders', 'সাম্প্রতিক অর্ডার')}</h2>
                      <button
                        type="button"
                        onClick={() => switchTab('orders')}
                        className="text-sm font-semibold text-[#6B1028] hover:underline cursor-pointer"
                      >
                        {L('View all', 'সব দেখুন')}
                      </button>
                    </div>
                    <div className="divide-y divide-[#EADFD0]">
                      {!ordersLoading && orders.length === 0 && (
                        <p className="px-6 py-8 text-center text-sm text-[#5E4E52]">{L("You haven't placed any orders yet.", 'আপনি এখনো কোনো অর্ডার করেননি।')}</p>
                      )}
                      {orders.slice(0, 4).map((o) => (
                        <div key={o.id} className="flex items-center gap-4 px-5 sm:px-6 py-4">
                          <ItemThumb image={o.items?.[0]?.image} />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium truncate">
                              {o.items?.[0]?.name || `#${o.id}`}
                              {(o.items?.length || 0) > 1 && (
                                <span className="text-[#5E4E52] font-normal"> +{bn(o.items.length - 1)} {L('more', 'টি আরও')}</span>
                              )}
                            </p>
                            <p className="text-xs text-[#5E4E52] mt-0.5">
                              #{o.id} · {fmtDate(o.createdAt)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-semibold">{taka(o.total)}</p>
                            <div className="mt-1">
                              {renderStatusBadge(o.status)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {defaultAddress && (
                    <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-5 sm:p-6 h-fit">
                      <div className="flex items-center justify-between">
                        <h2 className="font-serif text-xl">{L('Default Address', 'ডিফল্ট ঠিকানা')}</h2>
                        <button
                          type="button"
                          onClick={() => switchTab('addresses')}
                          className="text-sm font-semibold text-[#6B1028] hover:underline cursor-pointer"
                        >
                          {L('Manage', 'পরিচালনা')}
                        </button>
                      </div>
                      <div className="mt-4 text-sm leading-relaxed">
                        <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-[#FBEEF1] text-[#6B1028] px-2 py-0.5 rounded">
                          {getAddrLabel(defaultAddress.label)}
                        </span>
                        <p className="font-semibold mt-2">{defaultAddress.name}</p>
                        <p className="text-[#5E4E52]">{defaultAddress.phone}</p>
                        <p className="text-[#5E4E52] mt-1">
                          {defaultAddress.address}, {defaultAddress.area}, {defaultAddress.district}
                        </p>
                      </div>
                      <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#FAF6F0] p-3">
                        <ShieldCheckIcon className="w-5 h-5 text-[#B8955A] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#5E4E52] leading-relaxed">
                          {L('All parcels are packed securely in sturdy sealed cartons.', 'সব পার্সেল মজবুত কার্টনে যত্নসহকারে সিল করে প্যাক করা হয়।')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'orders' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl">{L('My Orders', 'আমার অর্ডার')}</h2>
                    <p className="text-sm text-[#5E4E52]">{L('View and track all your orders', 'আপনার সব অর্ডার দেখুন ও ট্র্যাক করুন')}</p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <SearchIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5E4E52]" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => {
                        setOrderSearch(e.target.value);
                        setOrderPage(1);
                      }}
                      placeholder={L('Search by order ID or product', 'অর্ডার আইডি বা প্রোডাক্ট দিয়ে খুঁজুন')}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#EADFD0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6B1028]/20 focus:border-[#6B1028]"
                    />
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#EADFD0] p-10 text-center">
                    <p className="font-serif text-xl">{L('No orders found', 'কোনো অর্ডার পাওয়া যায়নি')}</p>
                    <p className="text-sm text-[#5E4E52] mt-1">{L('Try a different search term.', 'অন্য শব্দ দিয়ে খুঁজে দেখুন।')}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pagedOrders.map((o) => {
                      const trackable = !['cancelled', 'returned'].includes(o.status);
                      return (
                        <article
                          key={o.id}
                          className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] overflow-hidden"
                        >
                          <header className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-[#FAF6F0]/60 border-b border-[#EADFD0]">
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                              <span className="font-semibold">#{o.id}</span>
                              <span className="text-[#5E4E52]">{fmtDate(o.createdAt)}</span>
                              <span className="text-[#5E4E52]">{getPayLabel(o)}</span>
                            </div>
                            {renderStatusBadge(o.status)}
                          </header>
                          <div className="px-5 sm:px-6 py-4 space-y-3">
                            {(o.items || []).map((it, idx) => (
                              <div key={idx} className="flex items-center gap-4">
                                <ItemThumb image={it.image} size="w-14 h-14" />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium">{it.name}</p>
                                  <p className="text-xs text-[#5E4E52]">
                                    {L('Qty', 'পরিমাণ')} {bn(it.qty)}
                                    {it.size ? ` · ${it.size}` : ''}
                                  </p>
                                </div>
                                <p className="font-medium">{taka(it.price * it.qty)}</p>
                              </div>
                            ))}
                          </div>
                          <footer className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-[#EADFD0]">
                            <p className="text-sm text-[#5E4E52]">
                              {L('Total', 'সর্বমোট')}{' '}
                              <span className="font-semibold text-lg text-[#1C1215] ml-1">{taka(o.total)}</span>{' '}
                              <span className="text-xs">{L(`(incl. ৳${o.shipping} delivery)`, `(ডেলিভারি চার্জ ${taka(o.shipping)} সহ)`)}</span>
                            </p>
                            <div className="flex gap-2">
                              {o.status === 'pending' && (
                                <a
                                  href={getSiteWhatsappUrl(`I want to cancel order #${o.id}`)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer"
                                >
                                  {L('Cancel', 'বাতিল')}
                                </a>
                              )}
                              {trackable ? (
                                <button
                                  type="button"
                                  onClick={() => openTracking(o.id)}
                                  className="px-4 py-2 rounded-xl bg-[#1C1215] text-[#FAF6F0] text-sm font-semibold hover:bg-[#6B1028] transition cursor-pointer"
                                >
                                  {L('Track Order', 'অর্ডার ট্র্যাক করুন')}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openTracking(o.id)}
                                  className="px-4 py-2 rounded-xl border border-[#EADFD0] text-sm font-semibold hover:bg-[#FAF6F0] cursor-pointer"
                                >
                                  {L('View Details', 'বিস্তারিত দেখুন')}
                                </button>
                              )}
                            </div>
                          </footer>
                        </article>
                      );
                    })}
                  </div>
                )}

                {orderPages > 1 && (
                  <nav
                    aria-label={L('Order pages', 'অর্ডারের পেজ')}
                    className="flex items-center justify-between gap-3 pt-1"
                  >
                    <button
                      type="button"
                      onClick={() => goToOrderPage(currentOrderPage - 1)}
                      disabled={currentOrderPage === 1}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#EADFD0] bg-white text-sm font-semibold text-[#1C1215] hover:bg-[#F4EDE3] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                    >
                      <ChevronLeftIcon />
                      {L('Previous', 'আগের')}
                    </button>
                    <p className="text-sm text-[#5E4E52]">
                      {L('Page', 'পেজ')} {bn(currentOrderPage)} / {bn(orderPages)}
                    </p>
                    <button
                      type="button"
                      onClick={() => goToOrderPage(currentOrderPage + 1)}
                      disabled={currentOrderPage === orderPages}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#EADFD0] bg-white text-sm font-semibold text-[#1C1215] hover:bg-[#F4EDE3] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                    >
                      {L('Next', 'পরের')}
                      <ChevronRightIcon />
                    </button>
                  </nav>
                )}
              </div>
            )}

            {tab === 'tracking' && (
              <div className="space-y-6">
                <div className="bg-[#24171B] text-[#FAF6F0] rounded-2xl p-6 sm:p-8 relative overflow-hidden">
                  <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[#6B1028]/40 blur-2xl" />
                  <div className="relative">
                    <h2 className="font-serif text-2xl sm:text-3xl">{L('Track Your Order', 'আপনার অর্ডার ট্র্যাক করুন')}</h2>
                    <p className="text-sm text-[#FAF6F0]/75 mt-1">
                      {L('Enter your order ID to see live delivery status.', 'ডেলিভারির সর্বশেষ অবস্থা দেখতে অর্ডার আইডি লিখুন।')}
                    </p>
                    <form onSubmit={handleTrackSubmit} className="mt-5 flex flex-col sm:flex-row gap-3 max-w-xl">
                      <input
                        type="text"
                        value={trackInput}
                        onChange={(e) => setTrackInput(e.target.value)}
                        placeholder={orders[0]?.id ? `${L('e.g.', 'যেমন:')} ${orders[0].id}` : L('Order ID', 'অর্ডার আইডি')}
                        className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/15 placeholder:text-[#FAF6F0]/50 text-[#FAF6F0] text-sm focus:outline-none focus:border-[#B8955A]"
                      />
                      <button
                        type="submit"
                        className="px-6 py-3 rounded-xl bg-[#B8955A] text-[#140C0F] font-semibold text-sm hover:bg-[#E9D9BC] transition cursor-pointer"
                      >
                        {L('Track', 'ট্র্যাক করুন')}
                      </button>
                    </form>
                    {trackError && (
                      <p className="text-sm text-red-300 mt-3">
                        {L("We couldn't find that order in your account. Please check the ID and try again.", 'আপনার অ্যাকাউন্টে এই অর্ডারটি পাওয়া যায়নি। আইডি দেখে আবার চেষ্টা করুন।')}
                      </p>
                    )}
                  </div>
                </div>

                {trackedOrder && (
                  <div className="grid xl:grid-cols-[1fr_340px] gap-6">
                    <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)]">
                      <div className="flex flex-wrap items-start justify-between gap-3 px-5 sm:px-6 py-5 border-b border-[#EADFD0]">
                        <div>
                          <p className="text-sm text-[#5E4E52]">{L('Order', 'অর্ডার')}</p>
                          <p className="font-serif text-2xl">#{trackedOrder.id}</p>
                          <p className="text-sm text-[#5E4E52] mt-1">{L('Placed on', 'অর্ডারের তারিখ:')} {fmtDate(trackedOrder.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          {renderStatusBadge(trackedOrder.status)}
                          <p className="text-sm mt-2">
                            {trackedOrder.status === 'delivered' ? (
                              `${L('Delivered on', 'ডেলিভারি হয়েছে')} ${fmtDate(trackedOrder.courier?.deliveredAt || trackedOrder.updatedAt)}`
                            ) : (
                              <>
                                {L('Expected:', 'সম্ভাব্য:')}{' '}
                                <span className="font-semibold">
                                  {trackedOrder.status === 'out' ? L('Today', 'আজ') : ['cancelled', 'returned'].includes(trackedOrder.status) ? '—' : L('2–3 days', '২–৩ দিন')}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-px bg-[#EADFD0] border-b border-[#EADFD0]">
                        <div className="bg-white px-5 sm:px-6 py-4">
                          <p className="text-xs text-[#5E4E52]">{L('Courier', 'কুরিয়ার')}</p>
                          <p className="font-semibold mt-0.5">{getCourierName(trackedOrder)}</p>
                        </div>
                        <div className="bg-white px-5 sm:px-6 py-4">
                          <p className="text-xs text-[#5E4E52]">{L('Consignment ID', 'কনসাইনমেন্ট আইডি')}</p>
                          <p className="font-semibold mt-0.5 break-all">{trackedOrder.courier?.consignmentId || '—'}</p>
                        </div>
                        <div className="bg-white px-5 sm:px-6 py-4">
                          <p className="text-xs text-[#5E4E52]">{L('Payment', 'পেমেন্ট')}</p>
                          <p className="font-semibold mt-0.5">{getPayLabel(trackedOrder)}</p>
                        </div>
                      </div>
                      <div className="px-5 sm:px-6 py-6">
                        <h3 className="font-serif text-lg mb-5">{L('Delivery Progress', 'ডেলিভারির অগ্রগতি')}</h3>
                        <ol>
                          {trackSteps.map((s, i) => {
                            const cur = (statusMeta[trackedOrder.status] || statusMeta.pending).step;
                            const time = getStepTimes(trackedOrder)[i];
                            const doneAll = trackedOrder.status === 'delivered';
                            const done = i < cur || doneAll;
                            const active = i === cur && !doneAll;
                            return (
                              <li key={s.t} className="relative pb-7 last:pb-0">
                                {i < trackSteps.length - 1 && (
                                  <span
                                    className={`absolute left-4 top-8 -ml-px h-full w-0.5 ${
                                      i < cur || doneAll ? 'bg-[#6B1028]' : 'bg-[#EADFD0]'
                                    }`}
                                  />
                                )}
                                <div className="relative flex gap-4">
                                  {done ? (
                                    <span className="w-8 h-8 rounded-full bg-[#6B1028] text-[#FAF6F0] grid place-items-center text-sm shrink-0">
                                      ✓
                                    </span>
                                  ) : active ? (
                                    <span className="w-8 h-8 rounded-full bg-[#6B1028] ring-4 ring-[#F5D9E0] grid place-items-center shrink-0">
                                      <span className="w-2.5 h-2.5 rounded-full bg-[#FAF6F0]" />
                                    </span>
                                  ) : (
                                    <span className="w-8 h-8 rounded-full border-2 border-[#EADFD0] bg-white shrink-0" />
                                  )}
                                  <div className="flex-1 pt-1">
                                    <div className="flex flex-wrap justify-between gap-x-4">
                                      <p
                                        className={`font-semibold ${!done && !active ? 'text-[#5E4E52]' : ''} ${
                                          active ? 'text-[#6B1028]' : ''
                                        }`}
                                      >
                                        {s.t}
                                      </p>
                                      <p className="text-xs text-[#5E4E52]">
                                        {done || active ? time : L('Pending', 'অপেক্ষমাণ')}
                                      </p>
                                    </div>
                                    <p className="text-sm text-[#5E4E52] mt-0.5">{s.d}</p>
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {trackedOrder.courier?.status && (
                        <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-5">
                          <p className="text-xs uppercase tracking-wider font-bold text-[#B8955A]">{L('Courier Update', 'কুরিয়ার আপডেট')}</p>
                          <div className="flex items-center gap-3 mt-3">
                            <div className="w-11 h-11 rounded-full bg-[#EADFD0] grid place-items-center">
                              <TruckIcon className="w-5 h-5 text-[#6B1028]" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold">{trackedOrder.courier.status}</p>
                              <p className="text-sm text-[#5E4E52]">
                                {getCourierName(trackedOrder)} · {fmtDateTime(trackedOrder.courier.lastEventAt)}
                              </p>
                            </div>
                            <a
                              href={getSiteTelUrl()}
                              className="w-10 h-10 rounded-full bg-[#6B1028] text-[#FAF6F0] grid place-items-center hover:bg-[#4E0B1D]"
                              aria-label={L('Call support', 'সাপোর্টে কল করুন')}
                            >
                              <PhoneIcon />
                            </a>
                          </div>
                        </div>
                      )}

                      {trackedOrder.shippingInfo && (
                        <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-5">
                          <p className="text-xs uppercase tracking-wider font-bold text-[#B8955A]">{L('Delivery Address', 'ডেলিভারি ঠিকানা')}</p>
                          <p className="font-semibold mt-3">{trackedOrder.shippingInfo.fullName}</p>
                          <p className="text-sm text-[#5E4E52]">{trackedOrder.shippingInfo.phone}</p>
                          <p className="text-sm text-[#5E4E52] mt-1">
                            {[trackedOrder.shippingInfo.address, trackedOrder.shippingInfo.thana, trackedOrder.shippingInfo.district]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                      )}

                      <div className="bg-white rounded-2xl border border-[#EADFD0] shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-5">
                        <p className="text-xs uppercase tracking-wider font-bold text-[#B8955A]">{L('Order Summary', 'অর্ডার সামারি')}</p>
                        <div className="mt-3 space-y-3">
                          {(trackedOrder.items || []).map((it, idx) => (
                            <div key={idx} className="flex items-center gap-3">
                              <ItemThumb image={it.image} size="w-10 h-10" />
                              <p className="text-sm flex-1">
                                {it.name} <span className="text-[#5E4E52]">× {bn(it.qty)}</span>
                              </p>
                              <p className="text-sm font-medium">{taka(it.price * it.qty)}</p>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 pt-4 border-t border-[#EADFD0] space-y-1.5 text-sm">
                          <div className="flex justify-between text-[#5E4E52]">
                            <span>{L('Subtotal', 'সাবটোটাল')}</span>
                            <span>{taka(trackedOrder.subtotal)}</span>
                          </div>
                          <div className="flex justify-between text-[#5E4E52]">
                            <span>{L('Delivery', 'ডেলিভারি')}</span>
                            <span>{taka(trackedOrder.shipping)}</span>
                          </div>
                          {trackedOrder.discount > 0 && (
                            <div className="flex justify-between text-emerald-700">
                              <span>{L('Discount', 'ছাড়')}</span>
                              <span>−{taka(trackedOrder.discount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between font-semibold pt-1.5">
                            <span>{trackedOrder.status === 'delivered' || trackedOrder.paymentStatus === 'paid' ? L('Paid', 'পরিশোধিত') : L('Pay on delivery', 'ডেলিভারিতে পরিশোধ')}</span>
                            <span className="text-lg text-[#6B1028]">{taka(trackedOrder.total)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl">{L('Delivery Addresses', 'ডেলিভারি ঠিকানা')}</h2>
                    <p className="text-sm text-[#5E4E52]">{L('Manage where your orders are delivered', 'আপনার অর্ডার কোথায় ডেলিভারি হবে তা পরিচালনা করুন')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddressModal()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B1028] text-[#FAF6F0] text-sm font-semibold hover:bg-[#4E0B1D] transition cursor-pointer"
                  >
                    <PlusIcon />
                    {L('Add New Address', 'নতুন ঠিকানা যোগ করুন')}
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      className={`bg-white rounded-2xl border ${
                        a.isDefault ? 'border-[#6B1028] ring-1 ring-[#6B1028]/20' : 'border-[#EADFD0]'
                      } shadow-[0_1px_2px_rgba(28,18,21,.04),0_8px_24px_-12px_rgba(28,18,21,.12)] p-5 flex flex-col`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider bg-[#FBEEF1] text-[#6B1028] px-2 py-0.5 rounded">
                            {getAddrLabel(a.label)}
                          </span>
                          {a.isDefault && (
                            <span className="text-[11px] font-bold uppercase tracking-wider bg-[#1C1215] text-[#FAF6F0] px-2 py-0.5 rounded">
                              {L('Default', 'ডিফল্ট')}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => openAddressModal(a)}
                            className="p-2 rounded-lg text-[#5E4E52] hover:bg-[#FAF6F0] hover:text-[#1C1215] cursor-pointer"
                            aria-label={L('Edit', 'এডিট')}
                          >
                            <PencilIcon />
                          </button>
                          {!a.isDefault && (
                            <button
                              type="button"
                              onClick={() => deleteAddress(a.id)}
                              className="p-2 rounded-lg text-[#5E4E52] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              aria-label={L('Delete', 'মুছুন')}
                            >
                              <Trash2Icon />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="font-semibold mt-4">{a.name}</p>
                      <p className="text-sm text-[#5E4E52]">{a.phone}</p>
                      <p className="text-sm text-[#5E4E52] mt-2 leading-relaxed flex-1">
                        {a.address}, {a.area}
                        <br />
                        {a.district}
                      </p>
                      {!a.isDefault ? (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(a.id)}
                          className="mt-4 self-start text-sm font-semibold text-[#6B1028] hover:underline cursor-pointer"
                        >
                          {L('Set as default', 'ডিফল্ট করুন')}
                        </button>
                      ) : (
                        <p className="mt-4 text-xs text-[#5E4E52]">{L('Used for new orders automatically', 'নতুন অর্ডারে স্বয়ংক্রিয়ভাবে ব্যবহার হবে')}</p>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => openAddressModal()}
                    className="rounded-2xl border-2 border-dashed border-[#EADFD0] hover:border-[#6B1028]/40 hover:bg-white transition p-5 min-h-[200px] grid place-items-center text-[#5E4E52] hover:text-[#6B1028] cursor-pointer"
                  >
                    <span className="flex flex-col items-center gap-2 text-sm font-semibold">
                      <span className="w-10 h-10 rounded-full bg-[#F4EDE3] grid place-items-center">
                        <PlusIcon className="w-5 h-5" />
                      </span>
                      {L('Add New Address', 'নতুন ঠিকানা যোগ করুন')}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-[#140C0F]/60" onClick={() => setModalOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EADFD0] sticky top-0 bg-white">
              <h3 className="font-serif text-xl">{editingId !== null ? L('Edit Address', 'ঠিকানা এডিট করুন') : L('Add New Address', 'নতুন ঠিকানা যোগ করুন')}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#FAF6F0] cursor-pointer"
                aria-label={L('Close', 'বন্ধ করুন')}
              >
                <XIcon />
              </button>
            </div>
            <form onSubmit={saveAddress} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm font-semibold">{L('Full Name', 'পূর্ণ নাম')}</span>
                  <input
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-[#EADFD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#6B1028]/20 focus:border-[#6B1028]"
                    placeholder={L('Your name', 'আপনার নাম')}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-semibold">{L('Phone Number', 'মোবাইল নম্বর')}</span>
                  <input
                    required
                    value={formState.phone}
                    onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                    className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-[#EADFD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#6B1028]/20 focus:border-[#6B1028]"
                    placeholder="01XXXXXXXXX"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-semibold">{L('District', 'জেলা')}</span>
                  <div className="mt-1.5">
                    <LocationSelect
                      id="addrDistrict"
                      value={formState.district}
                      options={DISTRICT_NAMES}
                      onSelect={(name) => setFormState((s) => ({ ...s, district: name, area: '' }))}
                      placeholder={L('Select district', 'জেলা নির্বাচন করুন')}
                    />
                  </div>
                </div>
                <div>
                  <span className="text-sm font-semibold">{L('Thana / Upazila', 'থানা / উপজেলা')}</span>
                  <div className="mt-1.5">
                    <LocationSelect
                      id="addrThana"
                      value={formState.area}
                      options={formThanas}
                      disabled={!formState.district}
                      onSelect={(name) => setFormState((s) => ({ ...s, area: name }))}
                      placeholder={formState.district ? L('Select thana', 'থানা নির্বাচন করুন') : L('District first', 'আগে জেলা')}
                    />
                  </div>
                </div>
              </div>
              <label className="block">
                <span className="text-sm font-semibold">{L('Full Address', 'বিস্তারিত ঠিকানা')}</span>
                <textarea
                  rows={2}
                  required
                  value={formState.address}
                  onChange={(e) => setFormState((s) => ({ ...s, address: e.target.value }))}
                  className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-[#EADFD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#6B1028]/20 focus:border-[#6B1028]"
                  placeholder={L('House, road, block, landmark', 'বাড়ি, রোড, ব্লক, পরিচিত স্থান')}
                />
              </label>
              <div>
                <span className="text-sm font-semibold">{L('Label', 'লেবেল')}</span>
                <div className="mt-1.5 flex gap-2">
                  {['Home', 'Office', 'Other'].map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setFormState((s) => ({ ...s, label: lbl }))}
                      className={`px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition ${
                        formState.label === lbl
                          ? 'border-[#6B1028] bg-[#FBEEF1] text-[#6B1028]'
                          : 'border-[#EADFD0] text-[#1C1215]'
                      }`}
                    >
                      {getAddrLabel(lbl)}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.isDefault}
                  onChange={(e) => setFormState((s) => ({ ...s, isDefault: e.target.checked }))}
                  className="w-4 h-4 accent-[#6B1028]"
                />
                <span className="text-sm">{L('Set as default delivery address', 'ডিফল্ট ডেলিভারি ঠিকানা হিসেবে সেট করুন')}</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-[#EADFD0] text-sm font-semibold hover:bg-[#FAF6F0] cursor-pointer"
                >
                  {L('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  disabled={savingAddresses}
                  className="flex-1 py-3 rounded-xl bg-[#6B1028] text-[#FAF6F0] text-sm font-semibold hover:bg-[#4E0B1D] cursor-pointer disabled:opacity-60"
                >
                  {savingAddresses ? L('Saving…', 'সংরক্ষণ হচ্ছে…') : L('Save Address', 'ঠিকানা সংরক্ষণ করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
