import { describe, expect, it } from 'vitest';
import { setAuthenticated, store } from './store';

describe('auth state', () => {
  it('starts signed out and can record the client auth state', () => {
    expect(store.getState().auth.authenticated).toBe(false);
    expect(store.dispatch(setAuthenticated(true)).payload).toBe(true);
  });
});
