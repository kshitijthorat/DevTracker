import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'devtrack_token';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt =
      url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    return Promise.reject(error);
  }
);

/**
 * Extracts a user-friendly error message and field error list from an Axios error.
 */
export function parseApiError(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  const fieldErrors = Array.isArray(data?.errors) ? data.errors : [];
  const message =
    fieldErrors.length > 0
      ? fieldErrors.map((item) => item.message).join(' • ')
      : data?.message || err?.message || fallback;

  return { message, fieldErrors };
}

export default api;
