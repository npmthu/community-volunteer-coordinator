import { describe, expect, it } from 'vitest';
import {
  authHydrationStarted,
  clearSession,
  sessionEstablished,
  store,
  userHydrated,
} from './store';

describe('auth state', () => {
  it('tracks token, user and hydration status', () => {
    store.dispatch(clearSession());
    expect(store.getState().auth.status).toBe('anonymous');
    expect(store.getState().auth.token).toBeNull();

    store.dispatch(authHydrationStarted());
    expect(store.getState().auth.status).toBe('hydrating');

    store.dispatch(
      sessionEstablished({
        token: 'test-token',
        user: { id: 1, role: 'COORDINATOR', email: 'c@example.com', fullName: 'Coord' },
      }),
    );

    const state = store.getState().auth;
    expect(state.token).toBe('test-token');
    expect(state.user?.role).toBe('COORDINATOR');
    expect(state.status).toBe('authenticated');

    store.dispatch(userHydrated({ id: 1, role: 'COORDINATOR' }));
    expect(store.getState().auth.user?.id).toBe(1);

    store.dispatch(clearSession());
    expect(store.getState().auth.status).toBe('anonymous');
  });
});
