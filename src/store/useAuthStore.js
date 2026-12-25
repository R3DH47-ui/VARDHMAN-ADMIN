import { create } from 'zustand';
import { demoAuthService } from '@/demo';

/**
 * In-memory Demo Auth Store (no backend / SecureStore / network calls).
 */
export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  authError: null,

  hydrate: async () => {
    set({ isLoading: false });
  },

  login: async (email, password) => {
    set({ authError: null });
    try {
      const { user, token } = demoAuthService.loginWithCredentials(email, password);
      set({
        user,
        token,
        isAuthenticated: true,
        isLoading: false,
        authError: null,
      });
      return user;
    } catch (err) {
      const message = err?.message || 'Unable to sign in.';
      set({ authError: message });
      throw err;
    }
  },

  loginAsDemo: async (role = 'admin') => {
    const { user, token } = demoAuthService.loginAsRole(role);
    set({
      user,
      token,
      isAuthenticated: true,
      isLoading: false,
      authError: null,
    });
    return user;
  },

  logout: async () => {
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      authError: null,
    });
  },

  clearError: () => set({ authError: null }),
}));
