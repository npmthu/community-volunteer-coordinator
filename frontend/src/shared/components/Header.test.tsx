import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { Header } from './Header';

let root: Root | null = null;
let container: HTMLDivElement | null = null;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container?.remove();
  container = null;
});

describe('Header profile link', () => {
  it.each(['COORDINATOR', 'VOLUNTEER'] as const)(
    'shows My Profile for %s users at /profile',
    (role) => {
      container = document.createElement('div');
      document.body.append(container);
      root = createRoot(container);
      act(() => {
        root?.render(
          <MemoryRouter>
            <Header user={{ role, fullName: 'Taylor', email: 'taylor@example.com' }} />
          </MemoryRouter>,
        );
      });
      const accountButton = container.querySelector('button[aria-haspopup="menu"]');
      act(() => (accountButton as HTMLButtonElement).click());
      const profileLink = container.querySelector('a[role="menuitem"][href="/profile"]');
      expect(profileLink?.textContent).toContain('My Profile');
    },
  );
});
