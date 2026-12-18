import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type UserRole = 'COORDINATOR' | 'VOLUNTEER' | (string & {});
export type AuthStatus = 'anonymous' | 'hydrating' | 'authenticated';

export interface AuthUser {
  id: number;
  email?: string | null;
  fullName?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
}

export interface SetCredentialsPayload {
  token: string;
  user: AuthUser;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;
}

export const AUTH_TOKEN_STORAGE_KEY = 'cvc.auth.token';

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return token && token.trim().length > 0 ? token : null;
  } catch {
    return null;
  }
}

function persistToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (private mode/quota); in-memory state still works.
  }
}

const storedToken = readStoredToken();

const initialAuthState: AuthState = {
  token: storedToken,
  user: null,
  status: storedToken ? 'hydrating' : 'anonymous',
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    authHydrationStarted(state) {
      state.status = 'hydrating';
      state.error = null;
    },
    tokenStored(state, action: PayloadAction<string>) {
      state.token = action.payload;
      state.user = null;
      state.status = 'hydrating';
      state.error = null;
      persistToken(action.payload);
    },
    sessionEstablished(state, action: PayloadAction<SetCredentialsPayload>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.status = 'authenticated';
      state.error = null;
      persistToken(action.payload.token);
    },
    setCredentials(state, action: PayloadAction<SetCredentialsPayload>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.status = 'authenticated';
      state.error = null;
      persistToken(action.payload.token);
    },
    userHydrated(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
      state.status = 'authenticated';
      state.error = null;
    },
    authError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    clearSession(state) {
      state.token = null;
      state.user = null;
      state.status = 'anonymous';
      state.error = null;
      persistToken(null);
    },
    clearAuth(state) {
      state.token = null;
      state.user = null;
      state.status = 'anonymous';
      state.error = null;
      persistToken(null);
    },
  },
});

export const {
  authHydrationStarted,
  tokenStored,
  sessionEstablished,
  setCredentials,
  userHydrated,
  authError,
  clearSession,
  clearAuth,
} = authSlice.actions;

export const store = configureStore({ reducer: { auth: authSlice.reducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export function getStoredAuthToken(): string | null {
  return readStoredToken();
}

export function selectAuth(state: RootState) {
  return state.auth;
}

export function selectAuthToken(state: RootState) {
  return state.auth.token;
}

export function selectCurrentUser(state: RootState) {
  return state.auth.user;
}

export function selectIsAuthenticated(state: RootState) {
  return state.auth.status === 'authenticated' && state.auth.user !== null;
}

export function selectIsCoordinator(state: RootState) {
  return state.auth.user?.role === 'COORDINATOR';
}

export function selectAuthStatus(state: RootState) {
  return state.auth.status;
}
