import { SITE_CONFIG } from '../config/siteConfig';

const API_BASE_URL = (SITE_CONFIG.apiBaseUrl || 'https://api.surokkha.store').replace(/\/$/, '');
const AUTH_URL = `${API_BASE_URL}/api/v1/customer-auth`;
const TOKEN_KEY = 'surokkha-customer-token';

export const SESSION_EVENT = 'surokkha-customer-session';

// Read the stored customer JWT token from localStorage
export const getCustomerToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

// Persist or clear the customer JWT token and notify listeners
const setCustomerToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
  window.dispatchEvent(new Event(SESSION_EVENT));
};

// Perform a JSON request against the customer-auth API
const request = async (path, { method = 'GET', body, token } = {}) => {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${AUTH_URL}${path}?lang=en`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.message || 'Something went wrong. Please try again.');
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return data;
};

// Save the session token from an auth response and return the customer object
const startSession = (res) => {
  setCustomerToken(res.data.accessToken);
  return res.data.bonusApplied ? { ...res.data.customer, bonusApplied: res.data.bonusApplied } : res.data.customer;
};

// Require an active customer token for authenticated endpoints
const authed = () => {
  const token = getCustomerToken();
  if (!token) throw new Error('Please log in to continue');
  return { token };
};

// Register a new customer account and trigger email verification
export const registerCustomer = (payload) => request('/register', { method: 'POST', body: payload });

// Verify customer email with a 6-digit OTP and start a session
export const verifyEmail = async (payload) => startSession(await request('/verify-email', { method: 'POST', body: payload }));

// Resend the 6-digit email verification code
export const resendVerification = (email) => request('/resend-verification', { method: 'POST', body: { email } });

// Log in an existing customer with email and password
export const loginCustomer = async (payload) => startSession(await request('/login', { method: 'POST', body: payload }));

// Send a password-reset or membership-claim 6-digit OTP email
export const forgotPassword = (email, purpose = 'password-reset') =>
  request('/forgot-password', { method: 'POST', body: purpose === 'membership' ? { email, purpose } : { email } });

// Reset customer password using the emailed OTP and start a session
export const resetPassword = async (payload) => startSession(await request('/reset-password', { method: 'POST', body: payload }));

// Fetch the currently logged-in customer profile or return null
export const fetchCurrentCustomer = async () => {
  const token = getCustomerToken();
  if (!token) return null;
  try {
    const res = await request('/me', { token });
    return res.data.customer;
  } catch (err) {
    if (err.status === 401 || err.status === 403) setCustomerToken(null);
    return null;
  }
};

// Clear the active customer session
export const logoutCustomer = () => setCustomerToken(null);

// Fetch preset promo offers available to the logged-in customer
export const fetchMyPromo = async () => {
  const token = getCustomerToken();
  if (!token) return null;
  try {
    return (await request('/promo', { token })).data;
  } catch {
    return null;
  }
};

// Fetch the logged-in customer's latest checkout billing and shipping details
export const fetchCheckoutDetails = async () => {
  const token = getCustomerToken();
  if (!token) return null;
  try {
    return (await request('/checkout-details', { token })).data;
  } catch {
    return null;
  }
};

// Fetch the logged-in customer's orders, newest first
export const fetchMyOrders = async () => {
  const res = await request('/orders', authed());
  return res.data;
};

// Fetch the logged-in customer's saved delivery addresses
export const fetchMyAddresses = async () => {
  const res = await request('/addresses', authed());
  return res.data;
};

// Replace the logged-in customer's saved delivery addresses
export const saveMyAddresses = async (addresses) => {
  const res = await request('/addresses', { method: 'PUT', body: { addresses }, ...authed() });
  return res.data;
};

export const register = registerCustomer;
export const login = loginCustomer;
export const logout = logoutCustomer;
