import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom';

// Layout
import DashboardLayout from './layouts/dashboardLayout';
import AdminLayout from './layouts/adminLayout';

// Auth & Onboarding
import Login from './pages/auth/login';
import InvitePage from './pages/invite';

// Dashboard
import Overview from './pages/dashboard/overview';
import SalesOverviewPage from './pages/dashboard/reports/salesOverview';
import Analytics from './pages/dashboard/analytics';
import CloudflareAnalytics from './pages/dashboard/cloudflareAnalytics';
import UserProfile from './pages/dashboard/profile';
import Users from './pages/dashboard/users';
import Reports from './pages/dashboard/reportsV2';
import Members from './pages/dashboard/members';
import MemberDetails from './pages/dashboard/memberDetails';
import RegisteredMembers from './pages/dashboard/registeredMembers';
import Trash from './pages/dashboard/trash';
import ActivityLogs from './pages/dashboard/activityLogs';
import Reviews from './pages/dashboard/reviews';
import ProductShowcasesPage from './pages/dashboard/settings/productShowcases';
import MetaPixelPage from './pages/dashboard/settings/metaPixel';
import TikTokPixelPage from './pages/dashboard/settings/tiktokPixel';
import CMSContentPage from './pages/dashboard/settings/cmsContent';
import HeroSliderPage from './pages/dashboard/cms/heroSlider';
import SectionBackgroundsPage from './pages/dashboard/cms/sectionBackgrounds';
import SliderTemplatesPage from './pages/dashboard/cms/sliderTemplates';
import GoogleAnalyticsPage from './pages/dashboard/settings/googleAnalytics';
import SEOSettingsPage from './pages/dashboard/settings/seoSettings';
import PathaoCourierPage from './pages/dashboard/settings/pathaoCourier';
import CouriersSettingsPage from './pages/dashboard/settings/couriers';
import RedxCourierSettingsPage from './pages/dashboard/settings/redxCourier';
import SmtpSettingsPage from './pages/dashboard/settings/smtpSettings';
import WebPushSettingsPage from './pages/dashboard/settings/webPushSettings';
import BusinessSettingsPage from './pages/dashboard/settings/businessSettings';
import SitesOverviewPage from './pages/sites/SitesOverviewPage';
import SiteDetailPage from './pages/sites/SiteDetailPage';
import R2StorageSettingsPage from './pages/dashboard/settings/r2StorageSettings';
import PlexiviaSyncSettingsPage from './pages/dashboard/settings/plexiviaSyncSettings';
import TemplatesPage from './pages/dashboard/templates/index';
import AllMedia from './pages/dashboard/allMedia';
import AdminStylesPage from './pages/dashboard/settings/adminStyles';
import LandingPagesSettings from './pages/dashboard/settings/landingPages';

// Products
import ProductsList from './pages/dashboard/products/productsList';
import MiniatureProductsList from './pages/dashboard/products/miniatureProductsList';
import ProductDetails from './pages/dashboard/products/productDetails';
import AddNewProduct from './pages/dashboard/products/addNewProduct';
import Inventory from './pages/dashboard/products/inventory';
import Coupons from './pages/dashboard/products/coupons';
import GroupOffers from './pages/dashboard/products/groupOffers';
import DirectOffers from './pages/dashboard/products/directOffers';
import PromoPage from './pages/dashboard/products/promo';
import Combos from './pages/dashboard/products/combos';
import ComboEditor from './pages/dashboard/products/comboEditor';
import SizeCharts from './pages/dashboard/products/sizeCharts';
import Categories from './pages/dashboard/products/categories';
import Brands from './pages/dashboard/products/brands';

// Items
import ItemsList from './pages/dashboard/items/itemsList';
import AddNewItem from './pages/dashboard/items/addNewItem';
import ItemDetails from './pages/dashboard/items/itemDetails';
import Attributes from './pages/dashboard/products/attributes';
import EditAttribute from './pages/dashboard/products/editAttribute';

// Orders
import OrdersList from './pages/dashboard/orders/ordersList';
import OrderDetails from './pages/dashboard/orders/orderDetails';
import OrderTracking from './pages/dashboard/orders/orderTracking';
import NewOrder from './pages/dashboard/orders/newOrder';
import InStoreOrders from './pages/dashboard/orders/inStoreOrders';
import CustomOrders from './pages/dashboard/orders/customOrders';
import OrderLeads from './pages/dashboard/orders/orderLeads';
import NewCustomOrder from './pages/dashboard/orders/newCustomOrder';
import AbandonedCheckouts from './pages/dashboard/orders/abandonedCheckouts';
import SpamList from './pages/dashboard/orders/SpamList';
import PathaoOverviewPage from './pages/dashboard/orders/pathao/PathaoOverviewPage';
import PathaoParcelsPage from './pages/dashboard/orders/pathao/PathaoParcelsPage';
import PathaoWebhookPage from './pages/dashboard/orders/pathao/PathaoWebhookPage';
import PathaoSameDayPage from './pages/dashboard/orders/pathao/PathaoSameDayPage';

// Accounts
import BalanceOverview from './pages/dashboard/accounts/balanceOverview';
import AllBills from './pages/dashboard/accounts/allBills';
import AddNewBill from './pages/dashboard/accounts/addNewBill';
import BillSlips from './pages/dashboard/accounts/billSlips';
import BillTypes from './pages/dashboard/accounts/billTypes';
import AllPayments from './pages/dashboard/accounts/allPayments';
import AddNewPayment from './pages/dashboard/accounts/addNewPayment';
import PaymentTypes from './pages/dashboard/accounts/paymentTypes';
import Investors from './pages/dashboard/accounts/investors';
import InvestmentsList from './pages/dashboard/accounts/investmentsList';
import BillingOverview from './pages/dashboard/billing/billingOverview';
import Payments from './pages/dashboard/billing/payments';
import Billings from './pages/dashboard/billing/billings';

// Tools
import MessagesManager from './pages/dashboard/tools/messagesManager';
import BulkImageResize from './pages/dashboard/tools/bulkImageResize';
import MetaCatalog from './pages/dashboard/tools/metaCatalog';
import SystemLogs from './pages/dashboard/tools/systemLogs';
import SupportDesk from './pages/dashboard/tools/supportDesk';
import WhatsappInbox from './pages/dashboard/tools/whatsappInbox';
import MarketingMessages from './pages/dashboard/tools/marketingMessages';

// Operations & cPanel Micro-Frontend
import CPanelManager from './pages/dashboard/cpanel/index';

// RBAC & Guard
import RoleGuard from './components/RoleGuard';
import NotFound from './components/NotFound';
import { RouteErrorElement } from './components/ErrorBoundary';

// Maps an old accounts, billing or reports URL onto its place in the finance workspace
const toFinancePath = (pathname) => {
  const tail = pathname.replace(/^\/(dashboard|admin)/, '');
  if (tail.startsWith('/reports')) return '/finance/reports';
  if (tail === '/billing' || tail === '/billing/') return '/finance/balance';
  if (tail.startsWith('/billing/billings')) return '/finance/bills';
  if (tail.startsWith('/billing/payments')) return '/finance/payments';
  const rest = tail.replace(/^\/accounts/, '').replace(/^\/$/, '');
  return `/finance${rest}`;
};

// Sends legacy finance URLs to the standalone finance workspace
const RedirectToFinance = () => {
  const { pathname, search } = useLocation();
  return <Navigate to={`${toFinancePath(pathname)}${search}`} replace />;
};

// Sends legacy settings and users URLs to the standalone settings workspace
const RedirectToSettings = () => {
  const { pathname, search } = useLocation();
  const tail = pathname.replace(/^\/(dashboard|admin)/, '');
  const target = tail.startsWith('/users') ? '/settings/users' : tail;
  return <Navigate to={`${target}${search}`} replace />;
};

// /settings lands on the first settings page the user may open (Admin cannot open the owner-only Business page)
const SettingsHome = () => {
  const { user } = useAuth();
  const order = [
    ['settings.business', 'business'],
    ['settings.cms-content', 'cms-content'],
    ['settings.seo', 'seo'],
    ['settings.meta-pixel', 'meta-pixel'],
    ['users', 'users'],
  ];
  const hit = order.find(([key]) => hasMenuAccess(user, key));
  return hit ? <Navigate to={hit[1]} replace /> : <NotFound />;
};

const dashboardRoutes = [
      {
        path: '',
        element: (
          <RoleGuard menuKey="overview">
            <Overview />
          </RoleGuard>
        ),
      },
      {
        path: 'profile',
        element: <UserProfile />,
      },
      {
        path: 'cpanel',
        element: (
          <RoleGuard menuKey="cpanel">
            <CPanelManager />
          </RoleGuard>
        ),
      },
      { path: 'users', element: <RedirectToSettings /> },
      { path: 'accounts/*', element: <RedirectToFinance /> },
      { path: 'billing/*', element: <RedirectToFinance /> },
      { path: 'reports', element: <RedirectToFinance /> },
      {
        path: 'reports/sales',
        element: (
          <RoleGuard menuKey="overview">
            <SalesOverviewPage />
          </RoleGuard>
        ),
      },
      {
        path: 'pathao',
        children: [
          {
            path: '',
            element: (
              <RoleGuard menuKey="orders.pathao">
                <PathaoOverviewPage />
              </RoleGuard>
            ),
          },
          {
            path: 'parcels',
            element: (
              <RoleGuard menuKey="orders.pathao">
                <PathaoParcelsPage />
              </RoleGuard>
            ),
          },
          {
            path: 'same-day',
            element: (
              <RoleGuard menuKey="orders.pathao">
                <PathaoSameDayPage />
              </RoleGuard>
            ),
          },
          {
            path: 'webhook',
            element: (
              <RoleGuard menuKey="orders.pathao">
                <PathaoWebhookPage />
              </RoleGuard>
            ),
          },
        ],
      },
      {
        path: 'analytics',
        element: (
          <RoleGuard menuKey="analytics">
            <Analytics />
          </RoleGuard>
        ),
      },
      {
        path: 'cloudflare-analytics',
        element: (
          <RoleGuard menuKey="analytics">
            <CloudflareAnalytics />
          </RoleGuard>
        ),
      },
      { path: 'cloudflare', element: <Navigate to="/dashboard/cloudflare-analytics" replace /> },
      {
        path: 'members',
        element: (
          <RoleGuard menuKey="members">
            <Members />
          </RoleGuard>
        ),
      },
      {
        path: 'registered-members',
        element: (
          <RoleGuard menuKey="members">
            <RegisteredMembers />
          </RoleGuard>
        ),
      },
      {
        path: 'members/:id',
        element: (
          <RoleGuard menuKey="members">
            <MemberDetails />
          </RoleGuard>
        ),
      },
      {
        path: 'customers/:id',
        element: (
          <RoleGuard menuKey="members">
            <MemberDetails />
          </RoleGuard>
        ),
      },
      {
        path: 'reviews',
        element: (
          <RoleGuard menuKey="reviews">
            <Reviews />
          </RoleGuard>
        ),
      },
      {
        path: 'trash',
        element: (
          <RoleGuard menuKey="trash">
            <Trash />
          </RoleGuard>
        ),
      },
      {
        path: 'activity-logs',
        element: (
          <RoleGuard menuKey="activity-logs">
            <ActivityLogs />
          </RoleGuard>
        ),
      },
      {
        path: 'logs',
        element: (
          <RoleGuard menuKey="logs">
            <SystemLogs />
          </RoleGuard>
        ),
      },
      { path: 'settings', element: <Navigate to="products" replace /> },
      {
        path: 'settings/products',
        element: (
          <RoleGuard menuKey="products.showcases">
            <ProductShowcasesPage />
          </RoleGuard>
        ),
      },
      { path: 'settings/*', element: <RedirectToSettings /> },
      {
        path: 'templates',
        element: (
          <RoleGuard menuKey="templates">
            <TemplatesPage />
          </RoleGuard>
        ),
      },
      {
        path: 'media',
        element: (
          <RoleGuard menuKey="tools.media">
            <AllMedia />
          </RoleGuard>
        ),
      },
      {
        path: 'tools',
        children: [
          { path: '', element: <Navigate to="messages" replace /> },
          {
            path: 'messages',
            element: (
              <RoleGuard menuKey="tools.messages">
                <MessagesManager />
              </RoleGuard>
            ),
          },
          {
            path: 'assets',
            element: <Navigate to="/dashboard/settings/cms-content" replace />,
          },
          { path: 'media', element: <Navigate to="/dashboard/media" replace /> },
          {
            path: 'bulk-image-resize',
            element: (
              <RoleGuard menuKey="tools.bulk-image-resize">
                <BulkImageResize />
              </RoleGuard>
            ),
          },
          {
            path: 'meta-catalog',
            element: (
              <RoleGuard menuKey="tools.meta-catalog">
                <MetaCatalog />
              </RoleGuard>
            ),
          },
          {
            path: 'support',
            element: (
              <RoleGuard menuKey="tools.support">
                <SupportDesk />
              </RoleGuard>
            ),
          },
          {
            path: 'whatsapp',
            element: (
              <RoleGuard menuKey="tools.support">
                <WhatsappInbox />
              </RoleGuard>
            ),
          },
          {
            path: 'marketing-messages',
            element: (
              <RoleGuard menuKey="tools.support">
                <MarketingMessages />
              </RoleGuard>
            ),
          },
          { path: 'analytics', element: <Navigate to="/dashboard/analytics" replace /> },
          { path: 'cloudflare-analytics', element: <Navigate to="/dashboard/cloudflare-analytics" replace /> },
          { path: 'cloudflare', element: <Navigate to="/dashboard/cloudflare-analytics" replace /> },
          { path: 'google-analytics', element: <Navigate to="/dashboard/settings/google-analytics" replace /> },
          { path: 'activity-logs', element: <Navigate to="/dashboard/activity-logs" replace /> },
          { path: 'logs', element: <Navigate to="/dashboard/logs" replace /> },
        ],
      },
      { path: 'messages', element: <Navigate to="/dashboard/tools/messages" replace /> },
      {
        path: 'developer',
        children: [
          { path: 'bulk-image-resize', element: <Navigate to="/dashboard/tools/bulk-image-resize" replace /> },
          { path: 'meta-catalog', element: <Navigate to="/dashboard/tools/meta-catalog" replace /> },
          { path: 'logs', element: <Navigate to="/dashboard/logs" replace /> },
        ],
      },
      {
        path: 'products',
        children: [
          {
            path: '',
            element: (
              <RoleGuard menuKey="products.list">
                <ProductsList />
              </RoleGuard>
            ),
          },
          {
            path: 'list',
            element: (
              <RoleGuard menuKey="products.list">
                <ProductsList />
              </RoleGuard>
            ),
          },
          {
            path: 'site/:siteKey',
            element: (
              <RoleGuard menuKey="products.list">
                <ProductsList />
              </RoleGuard>
            ),
          },
          {
            path: 'site/:siteKey/new',
            element: (
              <RoleGuard menuKey="products.new">
                <AddNewProduct />
              </RoleGuard>
            ),
          },
          {
            path: 'site/:siteKey/:id',
            element: (
              <RoleGuard menuKey="products.list">
                <ProductDetails />
              </RoleGuard>
            ),
          },
          {
            path: 'miniature',
            element: (
              <RoleGuard menuKey="products.miniature">
                <MiniatureProductsList />
              </RoleGuard>
            ),
          },
          {
            path: 'new',
            element: (
              <RoleGuard menuKey="products.new">
                <AddNewProduct />
              </RoleGuard>
            ),
          },
          {
            path: 'new/:category',
            element: (
              <RoleGuard menuKey="products.new">
                <AddNewProduct />
              </RoleGuard>
            ),
          },
          {
            path: 'inventory',
            element: (
              <RoleGuard menuKey="products.list">
                <Inventory />
              </RoleGuard>
            ),
          },
          {
            path: 'combos',
            element: (
              <RoleGuard menuKey="products.list">
                <Combos />
              </RoleGuard>
            ),
          },
          {
            path: 'combos/new',
            element: (
              <RoleGuard menuKey="products.list">
                <ComboEditor />
              </RoleGuard>
            ),
          },
          {
            path: 'combos/:id',
            element: (
              <RoleGuard menuKey="products.list">
                <ComboEditor key="edit" />
              </RoleGuard>
            ),
          },
          {
            path: 'promo',
            element: (
              <RoleGuard menuKey="products.coupons">
                <PromoPage />
              </RoleGuard>
            ),
          },
          {
            path: 'group-offers',
            element: (
              <RoleGuard menuKey="products.coupons">
                <GroupOffers />
              </RoleGuard>
            ),
          },
          {
            path: 'direct-offers',
            element: (
              <RoleGuard menuKey="products.coupons">
                <DirectOffers />
              </RoleGuard>
            ),
          },
          {
            path: 'coupons',
            element: (
              <RoleGuard menuKey="products.coupons">
                <Coupons />
              </RoleGuard>
            ),
          },
          {
            path: 'size-charts',
            element: (
              <RoleGuard menuKey="products.size-charts">
                <SizeCharts />
              </RoleGuard>
            ),
          },
          { path: 'reviews', element: <Navigate to="/dashboard/reviews" replace /> },
          {
            path: 'categories',
            element: (
              <RoleGuard menuKey="products.categories">
                <Categories />
              </RoleGuard>
            ),
          },
          {
            path: 'brands',
            element: (
              <RoleGuard menuKey="products.brands">
                <Brands />
              </RoleGuard>
            ),
          },
          {
            path: 'attributes',
            element: (
              <RoleGuard menuKey="products.attributes">
                <Attributes />
              </RoleGuard>
            ),
          },
          {
            path: 'attributes/:id',
            element: (
              <RoleGuard menuKey="products.attributes">
                <EditAttribute />
              </RoleGuard>
            ),
          },
          {
            path: ':id',
            element: (
              <RoleGuard menuKey="products.list">
                <ProductDetails />
              </RoleGuard>
            ),
          },
        ],
      },
      {
        path: 'items',
        children: [
          {
            path: '',
            element: (
              <RoleGuard menuKey="items.list">
                <ItemsList />
              </RoleGuard>
            ),
          },
          {
            path: 'list',
            element: (
              <RoleGuard menuKey="items.list">
                <ItemsList />
              </RoleGuard>
            ),
          },
          {
            path: 'new',
            element: (
              <RoleGuard menuKey="items.new">
                <AddNewItem />
              </RoleGuard>
            ),
          },
          {
            path: ':id',
            element: (
              <RoleGuard menuKey="items.list">
                <ItemDetails />
              </RoleGuard>
            ),
          },
        ],
      },
      {
        path: 'orders',
        children: [
          {
            path: '',
            element: (
              <RoleGuard menuKey="orders.list">
                <OrdersList />
              </RoleGuard>
            ),
          },
          {
            path: 'list',
            element: (
              <RoleGuard menuKey="orders.list">
                <OrdersList />
              </RoleGuard>
            ),
          },
          {
            path: 'in-store',
            element: (
              <RoleGuard menuKey="orders.instore">
                <InStoreOrders />
              </RoleGuard>
            ),
          },
          {
            path: 'instore',
            element: (
              <RoleGuard menuKey="orders.instore">
                <InStoreOrders />
              </RoleGuard>
            ),
          },
          {
            path: 'custom',
            element: (
              <RoleGuard menuKey="orders.custom">
                <CustomOrders />
              </RoleGuard>
            ),
          },
          {
            path: 'leads',
            element: (
              <RoleGuard menuKey="orders.list">
                <OrderLeads />
              </RoleGuard>
            ),
          },
          {
            path: 'custom/new',
            element: (
              <RoleGuard menuKey="orders.custom-new">
                <NewCustomOrder />
              </RoleGuard>
            ),
          },
          {
            path: 'custom-new',
            element: (
              <RoleGuard menuKey="orders.custom-new">
                <NewCustomOrder />
              </RoleGuard>
            ),
          },
          {
            path: 'new',
            element: (
              <RoleGuard menuKey="orders.new">
                <NewOrder />
              </RoleGuard>
            ),
          },
          {
            path: 'abandoned',
            element: (
              <RoleGuard menuKey="orders.list">
                <AbandonedCheckouts />
              </RoleGuard>
            ),
          },
          {
            path: 'spamlist',
            element: (
              <RoleGuard menuKey="orders.spamlist">
                <SpamList />
              </RoleGuard>
            ),
          },
          { path: 'pathao', element: <Navigate to="/dashboard/pathao" replace /> },
          {
            path: ':id/tracking',
            element: (
              <RoleGuard menuKey="orders.list">
                <OrderTracking />
              </RoleGuard>
            ),
          },
          {
            path: ':id',
            element: (
              <RoleGuard menuKey="orders.list">
                <OrderDetails />
              </RoleGuard>
            ),
          },
        ],
      },
      {
        path: '*',
        element: <NotFound />,
      },
    ];

const financeRoutes = [
  { path: '', element: <Navigate to="balance" replace /> },
  {
    path: 'balance',
    element: (
      <RoleGuard menuKey="accounts.balance">
        <BalanceOverview />
      </RoleGuard>
    ),
  },
  {
    path: 'bills',
    children: [
      {
        path: '',
        element: (
          <RoleGuard menuKey="accounts.bills">
            <AllBills />
          </RoleGuard>
        ),
      },
      {
        path: 'new',
        element: (
          <RoleGuard menuKey="accounts.bills.new">
            <AddNewBill />
          </RoleGuard>
        ),
      },
      {
        path: 'slips',
        element: (
          <RoleGuard menuKey="accounts.bills">
            <BillSlips />
          </RoleGuard>
        ),
      },
      {
        path: 'pathao',
        element: (
          <RoleGuard menuKey="accounts.bills">
            <AllBills pathaoOnly />
          </RoleGuard>
        ),
      },
      {
        path: 'types',
        element: (
          <RoleGuard menuKey="accounts.bills.types">
            <BillTypes />
          </RoleGuard>
        ),
      },
      {
        path: 'payment-methods',
        element: (
          <RoleGuard menuKey="accounts.payments.types">
            <PaymentTypes />
          </RoleGuard>
        ),
      },
      {
        path: 'methods',
        element: (
          <RoleGuard menuKey="accounts.payments.types">
            <PaymentTypes />
          </RoleGuard>
        ),
      },
    ],
  },
  {
    path: 'payments',
    children: [
      {
        path: '',
        element: (
          <RoleGuard menuKey="accounts.payments">
            <AllPayments />
          </RoleGuard>
        ),
      },
      {
        path: 'new',
        element: (
          <RoleGuard menuKey="accounts.payments.new">
            <AddNewPayment />
          </RoleGuard>
        ),
      },
      {
        path: 'types',
        element: (
          <RoleGuard menuKey="accounts.payments.types">
            <PaymentTypes />
          </RoleGuard>
        ),
      },
      {
        path: 'methods',
        element: (
          <RoleGuard menuKey="accounts.payments.types">
            <PaymentTypes />
          </RoleGuard>
        ),
      },
      {
        path: 'payment-methods',
        element: (
          <RoleGuard menuKey="accounts.payments.types">
            <PaymentTypes />
          </RoleGuard>
        ),
      },
    ],
  },
  {
    path: 'payment-methods',
    element: (
      <RoleGuard menuKey="accounts.payments.types">
        <PaymentTypes />
      </RoleGuard>
    ),
  },
  {
    path: 'investors',
    element: (
      <RoleGuard menuKey="accounts.investors">
        <Investors />
      </RoleGuard>
    ),
  },
  {
    path: 'investments',
    element: (
      <RoleGuard menuKey="accounts.investments">
        <InvestmentsList />
      </RoleGuard>
    ),
  },
  {
    path: 'reports',
    element: (
      <RoleGuard menuKey="reports">
        <Reports />
      </RoleGuard>
    ),
  },
  { path: '*', element: <NotFound /> },
];

const settingsRoutes = [
  { path: '', element: <SettingsHome /> },
  {
    path: 'users',
    element: (
      <RoleGuard menuKey="users">
        <Users />
      </RoleGuard>
    ),
  },
  {
    path: 'meta-pixel',
    element: (
      <RoleGuard menuKey="settings.meta-pixel">
        <MetaPixelPage />
      </RoleGuard>
    ),
  },
  { path: 'meta-pixel/shop', element: <Navigate to="/settings/meta-pixel" replace /> },
  { path: 'meta-pixel/store', element: <Navigate to="/sites" replace /> },
  {
    path: 'tiktok-pixel',
    element: (
      <RoleGuard menuKey="settings.tiktok-pixel">
        <TikTokPixelPage />
      </RoleGuard>
    ),
  },
  {
    path: 'landing-pages',
    element: (
      <RoleGuard menuKey="settings.landing-pages">
        <LandingPagesSettings />
      </RoleGuard>
    ),
  },
  {
    path: 'cms-content',
    element: (
      <RoleGuard menuKey="settings.cms-content">
        <CMSContentPage />
      </RoleGuard>
    ),
  },
  { path: 'cms-content/shop', element: <Navigate to="/settings/cms-content" replace /> },
  { path: 'cms-content/store', element: <Navigate to="/sites" replace /> },
  {
    path: 'cms-content/slider',
    element: (
      <RoleGuard menuKey="settings.cms-content">
        <HeroSliderPage />
      </RoleGuard>
    ),
  },
  { path: 'cms-content/slider/shop', element: <Navigate to="/settings/cms-content/slider" replace /> },
  { path: 'cms-content/slider/store', element: <Navigate to="/sites" replace /> },
  {
    path: 'cms-content/slider/templates',
    element: (
      <RoleGuard menuKey="settings.cms-content">
        <SliderTemplatesPage />
      </RoleGuard>
    ),
  },
  {
    path: 'cms-content/backgrounds/store',
    element: (
      <RoleGuard menuKey="settings.cms-content">
        <SectionBackgroundsPage key="store" site="store" />
      </RoleGuard>
    ),
  },
  { path: 'cms', element: <Navigate to="cms-content" replace /> },
  {
    path: 'google-analytics',
    element: (
      <RoleGuard menuKey="settings.google-analytics">
        <GoogleAnalyticsPage />
      </RoleGuard>
    ),
  },
  {
    path: 'seo',
    element: (
      <RoleGuard menuKey="settings.seo">
        <SEOSettingsPage />
      </RoleGuard>
    ),
  },
  { path: 'seo/shop', element: <Navigate to="/settings/seo" replace /> },
  { path: 'seo/store', element: <Navigate to="/sites" replace /> },
  {
    path: 'couriers',
    element: (
      <RoleGuard menuKey="settings.couriers">
        <CouriersSettingsPage />
      </RoleGuard>
    ),
  },
  {
    path: 'pathao-courier',
    element: (
      <RoleGuard menuKey="settings.pathao-courier">
        <PathaoCourierPage />
      </RoleGuard>
    ),
  },
  { path: 'pathao', element: <Navigate to="pathao-courier" replace /> },
  {
    path: 'redx-courier',
    element: (
      <RoleGuard menuKey="settings.redx-courier">
        <RedxCourierSettingsPage />
      </RoleGuard>
    ),
  },
  {
    path: 'admin-view/styles',
    element: (
      <RoleGuard menuKey="settings.styles">
        <AdminStylesPage />
      </RoleGuard>
    ),
  },
  {
    path: 'smtp',
    element: (
      <RoleGuard menuKey="settings.smtp">
        <SmtpSettingsPage />
      </RoleGuard>
    ),
  },
  {
    path: 'web-push',
    element: (
      <RoleGuard menuKey="settings.smtp">
        <WebPushSettingsPage />
      </RoleGuard>
    ),
  },
  { path: 'smtp/shop', element: <Navigate to="/settings/smtp" replace /> },
  { path: 'smtp/store', element: <Navigate to="/settings/smtp" replace /> },
  {
    path: 'business',
    element: (
      <RoleGuard menuKey="settings.business">
        <BusinessSettingsPage />
      </RoleGuard>
    ),
  },
  { path: 'white-label', element: <Navigate to="/sites" replace /> },
  { path: 'site-config', element: <Navigate to="/settings/business?tab=site-shop-site" replace /> },
  { path: 'site-config/shop', element: <Navigate to="/settings/business?tab=site-shop-site" replace /> },
  { path: 'site-config/store', element: <Navigate to="/settings/business?tab=site-store-site" replace /> },
  {
    path: 'r2-storage',
    element: (
      <RoleGuard menuKey="settings.r2-storage">
        <R2StorageSettingsPage />
      </RoleGuard>
    ),
  },
  {
    path: 'plexivia-sync',
    element: (
      <RoleGuard menuKey="settings.r2-storage">
        <PlexiviaSyncSettingsPage />
      </RoleGuard>
    ),
  },
  {
    path: 'templates',
    element: (
      <RoleGuard menuKey="settings.templates">
        <TemplatesPage />
      </RoleGuard>
    ),
  },
  { path: '*', element: <NotFound /> },
];

// Blog & SEO workspace: pages load on demand so they stay out of the main bundle
const lazyPage = (loader) => ({
  lazy: async () => ({ Component: (await loader()).default }),
});

// Analytics workspace: store traffic and conversion reports
const analyticsRoutes = [
  { index: true, element: <Navigate to="live" replace /> },
  { path: 'overview', ...lazyPage(() => import('./pages/analytics/overview')) },
  { path: 'conversion', ...lazyPage(() => import('./pages/analytics/conversion')) },
  { path: 'products', ...lazyPage(() => import('./pages/analytics/products')) },
  { path: 'pages', ...lazyPage(() => import('./pages/analytics/pages')) },
  { path: 'live', ...lazyPage(() => import('./pages/analytics/live')) },
  { path: 'capi', ...lazyPage(() => import('./pages/analytics/capi')) },
  { path: 'capi/logs', ...lazyPage(() => import('./pages/analytics/capiLogs')) },
  { path: 'capi/drip', ...lazyPage(() => import('./pages/analytics/capiDrip')) },
  { path: 'settings', ...lazyPage(() => import('./pages/analytics/settings')) },
];

// Lazy page wrapped in a RoleGuard for its own menu key
const guardedLazyPage = (menuKey, loader) => ({
  lazy: async () => {
    const Page = (await loader()).default;
    return { Component: () => <RoleGuard menuKey={menuKey}><Page /></RoleGuard> };
  },
});

// Inventory workspace: unit-level stock items, their history, purchases and vendors
const inventoryRoutes = [
  { index: true, ...lazyPage(() => import('./pages/inventory/stockItems')) },
  { path: 'products', element: <Navigate to="/inventory" replace /> },
  { path: 'items', element: <Navigate to="/inventory" replace /> },
  { path: 'movements', ...lazyPage(() => import('./pages/inventory/movements')) },
  { path: 'receipts', ...lazyPage(() => import('./pages/inventory/receipts')) },
  { path: 'purchases', ...guardedLazyPage('inventory.purchases', () => import('./pages/inventory/purchases')) },
  { path: 'purchases/new', ...guardedLazyPage('inventory.purchases', () => import('./pages/inventory/purchaseEditor')) },
  { path: 'purchases/:id/edit', ...guardedLazyPage('inventory.purchases', () => import('./pages/inventory/purchaseEditor')) },
  { path: 'vendors', ...guardedLazyPage('inventory.purchases', () => import('./pages/inventory/vendors')) },
  { path: '*', element: <NotFound /> },
];

const blogRoutes = [
  { index: true, ...lazyPage(() => import('./pages/blog/overview')) },
  { path: 'posts', ...lazyPage(() => import('./pages/blog/posts')) },
  { path: 'posts/new', ...lazyPage(() => import('./pages/blog/postEditor')) },
  { path: 'posts/:id', ...lazyPage(() => import('./pages/blog/postEditor')) },
  { path: 'categories', ...lazyPage(() => import('./pages/blog/categories')) },
  { path: 'tags', ...lazyPage(() => import('./pages/blog/tags')) },
  { path: 'comments', ...lazyPage(() => import('./pages/blog/comments')) },
  { path: 'seo', ...lazyPage(() => import('./pages/blog/seo/overview')) },
  { path: 'seo/audit', ...lazyPage(() => import('./pages/blog/seo/audit')) },
  { path: 'seo/meta', ...lazyPage(() => import('./pages/blog/seo/meta')) },
  { path: 'seo/social', ...lazyPage(() => import('./pages/blog/seo/social')) },
  { path: 'seo/keywords', ...lazyPage(() => import('./pages/blog/seo/keywords')) },
  { path: 'seo/sitemap', ...lazyPage(() => import('./pages/blog/seo/sitemap')) },
  { path: 'seo/redirects', ...lazyPage(() => import('./pages/blog/seo/redirects')) },
  { path: '*', element: <NotFound /> },
];

const sitesRoutes = [
  {
    index: true,
    element: (
      <RoleGuard menuKey="settings.business">
        <SitesOverviewPage />
      </RoleGuard>
    ),
  },
  {
    path: ':slug',
    element: (
      <RoleGuard menuKey="settings.business">
        <SiteDetailPage />
      </RoleGuard>
    ),
  },
  { path: '*', element: <NotFound /> },
];

// Guards a nested workspace route branch with a shared RoleGuard menu key
const WorkspaceOutletGuard = ({ menuKey }) => (
  <RoleGuard menuKey={menuKey}>
    <Outlet />
  </RoleGuard>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: '/login',
    element: <Login />,
    errorElement: <RouteErrorElement />,
  },
  {
    path: '/invite',
    element: <InvitePage />,
    errorElement: <RouteErrorElement />,
  },
  {
    element: <DashboardLayout />,
    errorElement: <RouteErrorElement />,
    children: [
      {
        path: '/dashboard',
        children: dashboardRoutes,
      },
      {
        path: '/sites',
        children: sitesRoutes,
      },
      {
        path: '/finance',
        children: financeRoutes,
      },
      {
        path: '/settings',
        children: settingsRoutes,
      },
      {
        path: '/analytics',
        element: <WorkspaceOutletGuard menuKey="products.list" />,
        HydrateFallback: () => null,
        children: analyticsRoutes,
      },
      {
        path: '/inventory',
        element: <WorkspaceOutletGuard menuKey="inventory" />,
        HydrateFallback: () => null,
        children: inventoryRoutes,
      },
      {
        path: '/blog',
        element: <WorkspaceOutletGuard menuKey="blog" />,
        HydrateFallback: () => null,
        children: blogRoutes,
      },
    ],
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    errorElement: <RouteErrorElement />,
    children: dashboardRoutes,
  },
  {
    path: '*',
    element: <NotFound />,
  },
]);
