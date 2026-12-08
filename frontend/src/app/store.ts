import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
  authenticated: boolean;
}

const initialAuthState: AuthState = { authenticated: false };

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    setAuthenticated(state, action: PayloadAction<boolean>) {
      state.authenticated = action.payload;
    },
  },
});

export const { setAuthenticated } = authSlice.actions;
export const store = configureStore({ reducer: { auth: authSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
