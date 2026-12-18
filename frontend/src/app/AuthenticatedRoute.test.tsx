import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { CoordinatorRoute } from './CoordinatorRoute';
import { AuthenticatedRoute } from './AuthenticatedRoute';
import { clearSession, sessionEstablished, store } from './store';

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function renderGuard(element: ReactNode, routePath: string) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const router = createMemoryRouter(
    [
      {
        element,
        children: [{ path: routePath, element: <p>Guarded page</p> }],
      },
      { path: '/login', element: <p>Login page</p> },
      { path: '/events', element: <p>Events page</p> },
    ],
    { initialEntries: [routePath] },
  );
  act(() => {
    root?.render(
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>,
    );
  });
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container?.remove();
  container = null;
  store.dispatch(clearSession());
});

describe('profile and coordinator route guards', () => {
  it.each(['COORDINATOR', 'VOLUNTEER'] as const)(
    'allows authenticated %s users to access /profile',
    (role) => {
      store.dispatch(sessionEstablished({ token: 'test-token', user: { id: 1, role } }));
      renderGuard(<AuthenticatedRoute />, '/profile');
      expect(container?.textContent).toContain('Guarded page');
    },
  );

  it('keeps coordinator business routes restricted to coordinators', () => {
    store.dispatch(sessionEstablished({ token: 'test-token', user: { id: 1, role: 'VOLUNTEER' } }));
    renderGuard(<CoordinatorRoute />, '/coordinator/events');
    expect(container?.textContent).toContain('Events page');
    expect(container?.textContent).not.toContain('Guarded page');
  });

  it('allows coordinators through coordinator business routes', () => {
    store.dispatch(
      sessionEstablished({ token: 'test-token', user: { id: 1, role: 'COORDINATOR' } }),
    );
    renderGuard(<CoordinatorRoute />, '/coordinator/events');
    expect(container?.textContent).toContain('Guarded page');
  });
});
