import axios from 'axios';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

let coldStartListeners = new Set();
let pendingRequests = 0;
let coldStartTimer = null;
let isColdStarting = false;

function notifyColdStart(active) {
  if (isColdStarting === active) return;
  isColdStarting = active;
  coldStartListeners.forEach((cb) => cb(active));
}

export function subscribeColdStart(listener) {
  coldStartListeners.add(listener);
  listener(isColdStarting);
  return () => {
    coldStartListeners.delete(listener);
  };
}

function beginRequestTracking() {
  pendingRequests += 1;
  if (pendingRequests === 1 && !coldStartTimer) {
    coldStartTimer = setTimeout(() => {
      if (pendingRequests > 0) {
        notifyColdStart(true);
      }
    }, 3500);
  }
}

function endRequestTracking() {
  pendingRequests = Math.max(0, pendingRequests - 1);
  if (pendingRequests === 0) {
    if (coldStartTimer) {
      clearTimeout(coldStartTimer);
      coldStartTimer = null;
    }
    notifyColdStart(false);
  }
}

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 45000,
});

api.interceptors.request.use(
  (config) => {
    beginRequestTracking();
    const token = localStorage.getItem('civicledger_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    endRequestTracking();
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    endRequestTracking();
    return response;
  },
  (error) => {
    endRequestTracking();
    if (error.response?.status === 401) {
      const reqUrl = error.config?.url || '';
      if (!reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/register')) {
        localStorage.removeItem('civicledger_token');
        window.dispatchEvent(new CustomEvent('civicledger:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Request failed. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export default api;
