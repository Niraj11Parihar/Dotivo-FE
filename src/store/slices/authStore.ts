import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { authService, userService, setUnauthorizedCallback, isSessionWithinGrace, touchLastActivity } from '../../config/restClient';
import { useGoalStore } from './goalStore';

interface User {
  _id: string;
  name: string;
  email: string;
  plan: 'free' | 'premium';
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isGuest: boolean;

  // Actions
  login: (credentials: any) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  checkToken: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,
  isInitialized: false,
  isGuest: false,

  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.login(credentials);
      await AsyncStorage.removeItem('is_guest');
      set({ user: data.user, token: data.access_token, isAuthenticated: true, isGuest: false, isLoading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Login failed', isLoading: false });
      throw error;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register(data);
      await AsyncStorage.removeItem('is_guest');
      set({ user: response.user, token: response.access_token, isAuthenticated: true, isGuest: false, isLoading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Registration failed', isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try { await authService.logout(); } catch (e) {}
    await AsyncStorage.removeItem('is_guest');
    useGoalStore.getState().clearStore();
    set({ user: null, token: null, isAuthenticated: false, isGuest: false });
  },

  deleteAccount: async () => {
    try { await authService.logout(); } catch (e) {}
    await AsyncStorage.removeItem('is_guest');
    useGoalStore.getState().clearStore();
    set({ user: null, token: null, isAuthenticated: false, isGuest: false });
  },

  continueAsGuest: async () => {
    await AsyncStorage.setItem('is_guest', 'true');
    set({ isGuest: true });
  },

  checkToken: async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      const isGuestStr = await AsyncStorage.getItem('is_guest');
      const isGuest = isGuestStr === 'true';

      if (token) {
        // Bootstrap last_activity_at for users who logged in before this feature existed.
        // This ensures existing users aren't force-logged-out on first JWT expiry after upgrade.
        const existingActivity = await AsyncStorage.getItem('last_activity_at');
        if (!existingActivity) {
          await touchLastActivity();
          console.log('[Auth] Bootstrapped last_activity_at for existing user.');
        }

        // Set token immediately so axios interceptor has it before any fetches
        set({ token, isAuthenticated: true, isGuest: false, isInitialized: true });
        // Validate token in background — errors handled gracefully in fetchProfile
        get().fetchProfile(); // intentionally not awaited to not block app startup
      } else if (isGuest) {
        set({ isInitialized: true, isGuest: true });
      } else {
        set({ isInitialized: true, isGuest: false });
      }
    } catch (e) {
      set({ isInitialized: true });
    }
  },

  fetchProfile: async () => {
    const attemptFetch = async (): Promise<boolean> => {
      try {
        const user = await userService.getProfile();
        // response interceptor already stamps touchLastActivity(), but stamp again for safety
        set({ user });
        return true;
      } catch (error: any) {
        const status = error?.response?.status;

        if (status === 401) {
          // Check whether the user has been active within the last 30 days.
          // If yes → keep them logged in (server JWT expired but session is still valid).
          // If no  → token is truly stale, force re-login.
          const withinGrace = await isSessionWithinGrace();
          if (withinGrace) {
            console.log('[Auth] JWT expired but within 30-day grace — staying logged in.');
            return true; // treated as success — user stays logged in with cached data
          }
          console.log('[Auth] JWT expired and outside 30-day grace — forcing re-login.');
          await get().logout();
          return true; // done — don't retry after logout
        }

        // No response at all → server sleeping (Render cold start) or no internet
        return false;
      }
    };

    const ok = await attemptFetch();
    if (!ok) {
      // Server likely waking up (Render cold start can take 10-30s).
      // Wait 7 seconds and try once more before giving up.
      console.log('[Auth] Server unreachable — retrying profile fetch in 7s (server may be waking up)...');
      await new Promise(resolve => setTimeout(resolve, 7000));
      const retryOk = await attemptFetch();
      if (!retryOk) {
        // Still failing — network truly unavailable or server down. Keep user logged in.
        console.log('[Auth] Profile fetch failed after retry — keeping user logged in with cached data.');
      }
    }
  }
}));

// Subscribe to 401 Unauthorized responses to potentially clear auth state.
// We apply the same 30-day grace check here — don't kick active users out.
setUnauthorizedCallback(async () => {
  const withinGrace = await isSessionWithinGrace();
  if (withinGrace) {
    console.log('[Auth] 401 intercepted but session within 30-day grace — not logging out.');
    return;
  }
  console.log('[Auth] 401 intercepted and outside grace period — clearing auth state.');
  await AsyncStorage.removeItem('is_guest');
  useGoalStore.getState().clearStore();
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isGuest: false });
});

