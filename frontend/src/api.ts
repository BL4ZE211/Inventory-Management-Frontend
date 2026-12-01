import axios from 'axios';

const RAW_BACKEND_URL = (import.meta.env.VITE_BACKEND_API || '').trim().replace(/\/+$/, '');
const API_BASE = RAW_BACKEND_URL.endsWith('/api/v1')
  ? RAW_BACKEND_URL
  : `${RAW_BACKEND_URL}/api/v1`;

// Attach token automatically
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers ?? {};
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// Reject HTML fallback responses & handle 401
axios.interceptors.response.use(
  response => {
    const contentType = String(response.headers?.['content-type'] ?? '');
    if (
      contentType.includes('text/html') ||
      (typeof response.data === 'string' && response.data.trimStart().startsWith('<'))
    ) {
      return Promise.reject(
        new Error('Backend API is unreachable (received HTML instead of JSON).')
      );
    }
    return response;
  },
  error => {
    const status = error.response?.status;
    const detail = error.response?.data?.detail;
    const url = String(error.config?.url ?? '');
    const isAuthValidationFailure =
      status === 401 &&
      (url.includes('/users/test') || detail === 'Could not validate credentials');

    if (isAuthValidationFailure && window.location.pathname !== '/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      localStorage.removeItem('userEmail');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err: any, fallback: string) => {
  if (!err?.response) {
    return err?.message || 'Network error: unable to reach the server.';
  }

  const { status, data } = err.response;
  const detail = data?.detail;

  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((d: any) => {
        const field = Array.isArray(d?.loc) ? d.loc.slice(1).join('.') : '';
        const msg = d?.msg || JSON.stringify(d);
        return field ? `${field}: ${msg}` : msg;
      })
      .join(', ');
  }
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }

  switch (status) {
    case 401:
      return 'You are not authorized to perform this action.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested item was not found.';
    case 409:
      return 'This record already exists.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    case 500:
      return 'Internal server error. Please try again later.';
    default:
      return err?.message || fallback;
  }
};

// Auth
export const login = async (email: string, password: string) => {
  const response = await axios.post(`${API_BASE}/users/login`, { email, password });
  return response.data; // { token, token_type }
};

export const testAuth = async () => {
  const response = await axios.post(`${API_BASE}/users/test`);
  return response.data;
};

// Users (admin only)
export const fetchUsers = async (skip = 0, limit = 50) => {
  const response = await axios.get(`${API_BASE}/users/`, { params: { skip, limit } });
  return response.data;
};

export const registerUser = async (payload: {
  name: string;
  email: string;
  password: string;
  role?: 'admin' | 'manager' | 'staff';
}) => {
  const response = await axios.post(`${API_BASE}/users/register`, payload);
  return response.data;
};

export const updateUser = async (
  id: string,
  payload: { name?: string | null; email?: string | null }
) => {
  const response = await axios.put(`${API_BASE}/users/update/${id}`, payload);
  return response.data;
};

export const updatePassword = async (payload: {
  email: string;
  current_password: string;
  new_password: string;
}) => {
  const response = await axios.put(`${API_BASE}/users/update_password`, payload);
  return response.data;
};

// Categories
export const fetchCategories = async (skip = 0, limit = 50) => {
  const response = await axios.get(`${API_BASE}/categories/`, { params: { skip, limit } });
  return response.data;
};

export const createCategory = async (category: { name: string; category_description: string }) => {
  const response = await axios.post(`${API_BASE}/categories/`, category);
  return response.data;
};

// Products
export const fetchProducts = async (params: Record<string, any> = {}) => {
  const response = await axios.get(`${API_BASE}/product/`, { params });
  return response.data;
};

export const searchProducts = async (params: Record<string, any> = {}) => {
  const response = await axios.get(`${API_BASE}/product/search`, { params });
  return response.data;
};

export const fetchProductSummary = async () => {
  const response = await axios.get(`${API_BASE}/product/summary`);
  return response.data;
};

export const fetchLowStockProducts = async (skip = 0, limit = 10) => {
  const response = await axios.get(`${API_BASE}/product/low-stock`, { params: { skip, limit } });
  return response.data;
};

export const fetchOutOfStockProducts = async (skip = 0, limit = 10) => {
  const response = await axios.get(`${API_BASE}/product/out-of-stock`, { params: { skip, limit } });
  return response.data;
};

export const fetchStockEval = async () => {
  const response = await axios.get(`${API_BASE}/product/stock-eval`);
  return response.data;
};

export const createProduct = async (product: any) => {
  const response = await axios.post(`${API_BASE}/product/`, product);
  return response.data;
};

export const updateProduct = async (id: string, product: any) => {
  const response = await axios.put(`${API_BASE}/product/${id}`, product);
  return response.data;
};

export const archiveProduct = async (id: string) => {
  const response = await axios.patch(`${API_BASE}/product/${id}/archive`);
  return response.data;
};

// Inventory (stock movements)
export const stockIn = async (payload: any) => {
  const response = await axios.post(`${API_BASE}/inventory/stock-in`, payload);
  return response.data;
};

export const stockOut = async (payload: any) => {
  const response = await axios.post(`${API_BASE}/inventory/stock-out`, payload);
  return response.data;
};

export const stockAdjustment = async (payload: any) => {
  const response = await axios.post(`${API_BASE}/inventory/stock-adjustment`, payload);
  return response.data;
};

export const fetchStockHistory = async (productId: string, skip = 0, limit = 20) => {
  const response = await axios.get(`${API_BASE}/inventory/${productId}/history`, {
    params: { skip, limit },
  });
  return response.data;
};

export const fetchStockMovements = async (
  movementType: 'IN' | 'OUT' | 'ADJUSTMENT',
  skip = 0,
  limit = 10
) => {
  const response = await axios.get(`${API_BASE}/inventory/stock-movement`, {
    params: { movement_type: movementType, skip, limit },
  });
  return response.data;
};