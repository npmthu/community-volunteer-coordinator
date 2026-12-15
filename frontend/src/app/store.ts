import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type UserRole = 'COORDINATOR' | 'VOLUNTEER';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface AuthState {
  authenticated: boolean;
  token: string | null;
  user: AuthUser | null;
}

export interface SetCredentialsPayload {
  token: string;
  user: AuthUser;
}

const AUTH_TOKEN_STORAGE_KEY = 'nabgives_auth_token';
const AUTH_USER_STORAGE_KEY = 'nabgives_auth_user';

export function readStoredAuth(): AuthState {
  if (typeof window === 'undefined') {
    return { authenticated: false, token: null, user: null };
  }

  try {
    const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    const rawUser = window.localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!token || !rawUser) {
      return { authenticated: false, token: null, user: null };
    }
    const parsedUser = JSON.parse(rawUser) as AuthUser;
    if (
      !parsedUser ||
      typeof parsedUser.email !== 'string' ||
      typeof parsedUser.role !== 'string'
    ) {
      return { authenticated: false, token: null, user: null };
    }
    return {
      authenticated: true,
      token,
      user: parsedUser,
    };
  } catch {
    return { authenticated: false, token: null, user: null };
  }
}

export function writeStoredAuth(token: string, user: AuthUser): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
}

const initialAuthState: AuthState = readStoredAuth();

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    setAuthenticated(state, action: PayloadAction<boolean>) {
      state.authenticated = action.payload;
      if (!action.payload) {
        state.token = null;
        state.user = null;
        clearStoredAuth();
      }
    },
    setCredentials(state, action: PayloadAction<SetCredentialsPayload>) {
      state.authenticated = true;
      state.token = action.payload.token;
      state.user = action.payload.user;
      writeStoredAuth(action.payload.token, action.payload.user);
    },
    clearAuth(state) {
      state.authenticated = false;
      state.token = null;
      state.user = null;
      clearStoredAuth();
    },
  },
});

export const { setAuthenticated, setCredentials, clearAuth } = authSlice.actions;
export const store = configureStore({ reducer: { auth: authSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
