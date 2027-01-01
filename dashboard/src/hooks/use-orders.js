import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

// Dashboard label for each stored order status spelling, matching the backend status filter aliases
const FULFILLMENT_LABELS = {
  pending: 'Pending', unfulfilled: 'Pending', new: 'Pending', placed: 'Pending',
  processing: 'Processing', confirmed: 'Processing',
  hold: 'Hold', on_hold: 'Hold', 'on hold': 'Hold',
  shipped: 'Shipped',
  completed: 'Completed', delivered: 'Completed',
  cancelled: 'Cancelled', canceled: 'Cancelled',
  fake: 'Fake',
  return: 'Return', returned: 'Return',
};

// Label for an order status; a missing status is Pending and an unknown one is shown as stored so it is never hidden
const fulfillmentLabel = (status) => {
  const key = String(status ?? '').trim().toLowerCase();
  if (!key) return 'Pending';
  return FULFILLMENT_LABELS[key] || String(status).trim();
};

// Fetches a paginated and filtered list of orders from the backend API
export const fetchOrders = async (params) => {
  const limit = params?.limit ?? 15;
  const page = params?.page ?? 1;

  try {
    const queryParams = {
      limit,
      page,
    };
    if (params?.status) queryParams.status = params.status.toLowerCase();
    if (params?.paymentStatus) queryParams.paymentStatus = params.paymentStatus.toLowerCase();
    if (params?.search) queryParams.search = params.search;
    if (params?.orderType) queryParams.orderType = params.orderType;
    if (params?.dateFrom) queryParams.dateFrom = params.dateFrom;
    if (params?.dateTo) queryParams.dateTo = params.dateTo;
    if (params?.sortBy) queryParams.sortBy = params.sortBy;
    if (params?.sortDir) queryParams.sortDir = params.sortDir;

    const response = await apiClient.get('/api/v1/orders', { params: queryParams });
    const responseData = response.data;

    const rawOrderList = Array.isArray(responseData)
      ? responseData
      : responseData?.data ?? [];
    const orderList = Array.isArray(rawOrderList) ? rawOrderList : [];
    const meta = responseData?.meta ?? {
      total: orderList.length,
      page,
      limit,
      totalPages: Math.ceil(orderList.length / limit),
    };

    const orders = orderList.map((o) => {
      const fulfillment = fulfillmentLabel(o.status);

      let paymentStatus = 'Pending';
      if (o.paymentStatus) {
        const p = o.paymentStatus.toLowerCase();
        if (p === 'paid') paymentStatus = 'Paid';
        else if (p === 'partial' || p === 'partially_paid') paymentStatus = 'Partial';
        else if (p === 'failed') paymentStatus = 'Failed';
        else if (p === 'cancelled' || p === 'canceled') paymentStatus = 'Canceled';
        else if (p === 'returned') paymentStatus = 'Returned';
        else paymentStatus = 'Pending';
      } else {
        const isPaid = fulfillment === 'Completed';
        paymentStatus = isPaid ? 'Paid' : 'Pending';
      }

      const id = o._id || o.id || `UNKNOWN-${Math.random().toString(36).slice(2, 10)}`;
      const totalAmount = o.totals?.total ?? o.totalAmount ?? 0;
      const shippingFee = Number(o.totals?.shippingFee ?? o.totals?.deliveryCharge ?? o.shippingTotalAmount ?? o.shippingFee ?? 0) || 0;
      const discount = Number(o.discountTotalAmount ?? o.totals?.discount ?? 0) || 0;
      let productAmount = 0;
      if (o.totals?.subtotal != null) {
        productAmount = Math.max(0, Number(o.totals.subtotal) - discount);
      } else if (o.subtotal != null) {
        productAmount = Math.max(0, Number(o.subtotal) - discount);
      } else {
        productAmount = Math.max(0, Number(totalAmount || 0) - shippingFee);
      }
      const paidAmount = o.paidAmount ?? (paymentStatus === 'Paid' ? totalAmount : 0);

      return {
        ...o,
        id,
        orderNumber: o.orderNumber || `ORD-${o._id?.slice(-8) || id}`,
        customerName: o.billingInfo?.fullName || o.shippingInfo?.fullName || o.customer?.fullName || 'Guest Customer',
        customer: o.customer || o.billingInfo || o.shippingInfo || {},
        date: o.createdAt || new Date().toISOString(),
        totalAmount,
        productAmount,
        paidAmount,
        paymentStatus,
        orderStatus: fulfillment,
      };
    });

    return {
      data: orders,
      meta: {
        total: meta.total ?? orders.length,
        page: meta.page ?? page,
        limit: meta.limit ?? limit,
        totalPages: meta.totalPages ?? Math.ceil((meta.total ?? orders.length) / limit),
      },
    };
  } catch (err) {
    console.warn('Backend API orders request failed:', err);
  }

  return {
    data: [],
    meta: { total: 0, page, limit, totalPages: 0 },
  };
};

// React Query hook to fetch paginated and filtered orders
// `options` is passed to useQuery as-is (e.g. { enabled: false }); existing callers need no change
export const useOrders = (params, options = {}) => {
  return useQuery({
    queryKey: ['orders', params],
    queryFn: () => fetchOrders(params),
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
    ...options,
  });
};

// Fetches detailed information for a single order by ID
const fetchOrderById = async (id) => {
  const response = await apiClient.get(`/api/v1/orders/${id}`);
  if (!response.data?.data) {
    throw new Error('Order not found');
  }
  return response.data.data;
};

// React Query hook to fetch a single order by ID
export const useOrder = (id) => {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrderById(id),
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
};
