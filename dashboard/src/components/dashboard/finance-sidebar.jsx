import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BarChart3, CreditCard, PlusCircle, Receipt, Scale, Tag, TrendingUp, Truck, Users } from 'lucide-react';

import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import {
  SecondaryMobileStrip,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Builds RBAC-filtered navigation sections and mobile links for the /finance workspace
export const useFinanceNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const can = (key) => hasMenuAccess(user, key);

  const paymentMethodsActive =
    pathname === '/finance/payments/methods' ||
    pathname === '/finance/payments/types' ||
    pathname === '/finance/bills/payment-methods' ||
    pathname === '/finance/payment-methods';

  const showBills = can('accounts') || can('accounts.bills');
  const showPayments = can('accounts') || can('accounts.payments');
  const showInvestments = can('accounts') || can('accounts.investors') || can('accounts.investments');
  const showReports = can('reports') || can('admin');

  const accountItems = [
    {
      to: '/finance/balance',
      active: pathname === '/finance' || pathname === '/finance/balance',
      icon: Scale,
      label: t('nav.account_balance', 'Account Balance'),
    },
  ];

  const billItems = showBills
    ? [
        {
          to: '/finance/bills/new',
          active: pathname === '/finance/bills/new',
          icon: PlusCircle,
          label: t('nav.add_bill', 'Add New'),
        },
        {
          to: '/finance/bills/types',
          active: pathname === '/finance/bills/types',
          icon: Tag,
          label: t('nav.bill_types', 'Bill Types'),
        },
        {
          to: '/finance/bills',
          active: pathname === '/finance/bills' || pathname === '/finance/bills/slips',
          icon: Receipt,
          label: t('nav.all_bills', 'All Bills'),
        },
        {
          to: '/finance/bills/pathao',
          active: pathname === '/finance/bills/pathao',
          icon: Truck,
          label: t('nav.pathao_bills', 'Pathao'),
        },
      ]
    : [];

  const paymentItems = showPayments
    ? [
        {
          to: '/finance/payments/new',
          active: pathname === '/finance/payments/new',
          icon: PlusCircle,
          label: t('nav.add_payment', 'Add New'),
        },
        {
          to: '/finance/payments/methods',
          active: paymentMethodsActive,
          icon: CreditCard,
          label: t('nav.payment_methods', 'Payment Methods'),
        },
        {
          to: '/finance/payments',
          active: pathname === '/finance/payments',
          icon: Receipt,
          label: t('nav.all_payments', 'All Payments'),
        },
      ]
    : [];

  const investmentItems = showInvestments
    ? [
        {
          to: '/finance/investors',
          active: pathname === '/finance/investors',
          icon: Users,
          label: t('nav.investors', 'Investors'),
        },
        {
          to: '/finance/investments',
          active: pathname === '/finance/investments',
          icon: TrendingUp,
          label: t('nav.investments_list', 'Investments'),
        },
      ]
    : [];

  const reportItems = showReports
    ? [
        {
          to: '/finance/reports',
          active: pathname.startsWith('/finance/reports'),
          icon: BarChart3,
          label: t('nav.reports', 'Reports'),
        },
      ]
    : [];

  return {
    t,
    accountItems,
    billItems,
    paymentItems,
    investmentItems,
    reportItems,
    mobileItems: [
      ...accountItems,
      ...billItems,
      ...paymentItems,
      ...investmentItems,
      ...reportItems,
    ],
  };
};

// Renders the contextual secondary sidebar for the /finance Central Ledger workspace
export const FinanceSidebar = ({ className = '' } = {}) => {
  const { t, accountItems, billItems, paymentItems, investmentItems, reportItems } = useFinanceNav();

  return (
    <SecondarySidebarShell
      eyebrow="Central Ledger"
      title={t('finance.workspace', 'Finance')}
      subtitle="Balance, bills, payments & reports"
      className={className}
    >
      <SecondaryNavGroupLabel>{t('finance.group_accounts', 'Accounts')}</SecondaryNavGroupLabel>
      {accountItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}

      {billItems.length > 0 && (
        <>
          <SecondaryNavGroupLabel>{t('nav.bills', 'Bills')}</SecondaryNavGroupLabel>
          {billItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}
        </>
      )}

      {paymentItems.length > 0 && (
        <>
          <SecondaryNavGroupLabel>{t('nav.payments', 'Payments')}</SecondaryNavGroupLabel>
          {paymentItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}
        </>
      )}

      {investmentItems.length > 0 && (
        <>
          <SecondaryNavGroupLabel>{t('nav.investments', 'Investments')}</SecondaryNavGroupLabel>
          {investmentItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}
        </>
      )}

      {reportItems.length > 0 && (
        <>
          <SecondaryNavGroupLabel>{t('nav.reports', 'Reports')}</SecondaryNavGroupLabel>
          {reportItems.map((item) => (
            <SecondaryNavLink key={item.to} {...item} />
          ))}
        </>
      )}
    </SecondarySidebarShell>
  );
};

// Renders the horizontal mobile navigation strip for the /finance workspace
export const FinanceMobileStrip = () => {
  const { mobileItems } = useFinanceNav();
  return <SecondaryMobileStrip items={mobileItems} />;
};

export default FinanceSidebar;
