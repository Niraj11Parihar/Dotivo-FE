import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://dotivo-be.onrender.com';

/** Key used to persist the last time the user made a successful API call. */
export const LAST_ACTIVITY_KEY = 'last_activity_at';
/** Key used to persist when the current access token was issued. */
export const TOKEN_ISSUED_KEY = 'token_issued_at';
/** Grace period in milliseconds — 30 days */
export const SESSION_GRACE_MS = 30 * 24 * 60 * 60 * 1000;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // 30s — Render free tier can take up to 30s to wake from sleep
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add auth token
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let onUnauthorizedCallback: (() => void) | null = null;

export const setUnauthorizedCallback = (callback: () => void) => {
  onUnauthorizedCallback = callback;
};

/**
 * Returns true if the user has been active within the last 30 days.
 * Used by authStore to decide whether to honour a 401 or force re-login.
 */
export async function isSessionWithinGrace(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(LAST_ACTIVITY_KEY);
    if (!raw) return false;
    const lastActivity = parseInt(raw, 10);
    return Date.now() - lastActivity < SESSION_GRACE_MS;
  } catch {
    return false;
  }
}

/** Stamp the current time as the last user activity. */
export async function touchLastActivity(): Promise<void> {
  await AsyncStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

// Interceptor to:
//  • Update last_activity_at on every successful response (keeps session alive).
//  • Handle 401 — but only forwards to onUnauthorizedCallback; the actual
//    logout decision is made in authStore with the 30-day grace check.
api.interceptors.response.use(
  async (response) => {
    // Mark user as active on every successful API call
    await touchLastActivity();
    return response;
  },
  async (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[Auth] 401 received — token expired or invalid.');
      await AsyncStorage.removeItem('access_token');
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authService = {
  register: async (data: any) => {
    const response = await api.post('/auth/register', data);
    if (response.data.access_token) {
      await AsyncStorage.setItem('access_token', response.data.access_token);
      await AsyncStorage.setItem(TOKEN_ISSUED_KEY, String(Date.now()));
      await touchLastActivity();
    }
    return response.data;
  },
  login: async (data: any) => {
    const response = await api.post('/auth/login', data);
    if (response.data.access_token) {
      await AsyncStorage.setItem('access_token', response.data.access_token);
      await AsyncStorage.setItem(TOKEN_ISSUED_KEY, String(Date.now()));
      await touchLastActivity();
    }
    return response.data;
  },
  logout: async () => {
    await AsyncStorage.multiRemove(['access_token', LAST_ACTIVITY_KEY, TOKEN_ISSUED_KEY]);
  },
};

// User Services
export const userService = {
  getProfile: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },
  deleteAccount: async () => {
    const response = await api.delete('/users/me');
    return response.data;
  },
  exportData: async () => {
    const response = await api.get('/users/me/export');
    return response.data;
  },
};

// Goal Services
export const goalService = {
  getTemplates: async () => {
    const response = await api.get('/goals');
    return response.data;
  },
  createTemplate: async (data: any) => {
    const response = await api.post('/goals', data);
    return response.data;
  },
  deleteTemplate: async (id: string) => {
    const response = await api.delete(`/goals/${id}`);
    return response.data;
  },
  updateTemplate: async (id: string, data: any) => {
    const response = await api.put(`/goals/${id}`, data);
    return response.data;
  },
};

// Plan & Progress Services
export const planService = {
  getDailyPlan: async (date: string) => {
    const response = await api.get(`/daily-plan?date=${date}`);
    return response.data;
  },
  logProgress: async (data: {
    goalTemplateId: string;
    date: string;
    completedCount: number;
    source: string;
  }) => {
    const response = await api.post('/completions', data);
    return response.data;
  },
  getHistory: async (range: number = 30) => {
    const response = await api.get(`/history?range=${range}`);
    return response.data;
  },
  exportWallpaper: async () => {
    // This calls Phase 4 of your backend guide
    const response = await api.post('/wallpaper/export', {}, { responseType: 'blob' });
    return response.data;
  }
};

export const quoteService = {
  getActiveQuotes: async () => {
    // Falls back to empty object if fails
    try {
      const response = await axios.get(BASE_URL + '/public/quotes');
      return response.data;
    } catch (e) {
      console.warn('Failed to fetch dynamic quotes', e);
      return {};
    }
  }
};

export default api;
