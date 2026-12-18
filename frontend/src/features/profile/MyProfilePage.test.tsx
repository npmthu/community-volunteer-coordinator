import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MyProfilePage } from './MyProfilePage';
import { phoneNumberSchema } from './profile.validation';

const mocks = vi.hoisted(() => ({
  profile: null as null | {
    id: number;
    email: string;
    role: 'COORDINATOR' | 'VOLUNTEER';
    fullName: string;
    phone: string | null;
    avatarUrl: string | null;
    skills: Array<{ id: number; name: string }>;
  },
  save: vi.fn(),
  dispatch: vi.fn(),
}));

vi.mock('@/generated/graphql', () => ({
  useGetMyProfileQuery: () => ({
    data: {
      me: mocks.profile,
      myVolunteerSkills: mocks.profile?.role === 'VOLUNTEER' ? mocks.profile.skills : [],
    },
    loading: false,
    error: undefined,
  }),
  useUpdateMyProfileMutation: () => [mocks.save],
}));
vi.mock('react-redux', () => ({ useDispatch: () => mocks.dispatch }));

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function renderProfile(role: 'COORDINATOR' | 'VOLUNTEER') {
  mocks.profile = {
    id: 7,
    email: 'current@example.com',
    role,
    fullName: 'Current Name',
    phone: '0912345678',
    avatarUrl: null,
    skills: [{ id: 3, name: 'Teamwork' }],
  };
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(<MyProfilePage />));
}

beforeEach(() => {
  mocks.save.mockReset();
  mocks.dispatch.mockReset();
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container?.remove();
  container = null;
});

function clickButton(label: string) {
  const button = [...(container?.querySelectorAll('button') ?? [])].find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (!button) throw new Error(`Missing button: ${label}`);
  act(() => button.click());
}

describe('profile phone validation', () => {
  it('accepts empty, Vietnamese, and international numbers without formatting changes', () => {
    for (const phone of [
      '',
      '1234567',
      '123456789012345',
      '0912 345 678',
      '+1 (415) 555-2671',
      '+44-20-1234-5678',
    ]) {
      expect(phoneNumberSchema.parse(phone)).toBe(phone);
    }
  });

  it('requires 7–15 digits and only supported separators', () => {
    for (const phone of ['123456', '1234567890123456', '++1234567', '123-456-AB']) {
      expect(phoneNumberSchema.safeParse(phone).success).toBe(false);
    }
  });
});

describe('My Profile role behavior', () => {
  it.each(['COORDINATOR', 'VOLUNTEER'] as const)(
    '%s sees a read-only email and no delete action',
    (role) => {
      renderProfile(role);
      clickButton('Edit Profile');
      const email = container?.querySelector<HTMLInputElement>('#email');
      expect(email?.value).toBe('current@example.com');
      expect(email?.readOnly).toBe(true);
      expect(container?.textContent).not.toContain('Delete Profile');
      expect(container?.textContent).not.toContain('DeleteMyAccount');
      expect(container?.textContent?.includes('Teamwork')).toBe(role === 'VOLUNTEER');
    },
  );

  it('submits the email from the profile query, not an editable form value', async () => {
    renderProfile('VOLUNTEER');
    mocks.save.mockResolvedValue({
      data: {
        updateMyProfile: {
          ...mocks.profile,
          fullName: 'Updated Name',
        },
      },
    });
    clickButton('Edit Profile');
    await act(async () => {
      const form = container?.querySelector('form');
      form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(mocks.save).toHaveBeenCalledWith({
      variables: {
        fullName: 'Current Name',
        email: 'current@example.com',
        phone: '0912345678',
        avatarUrl: null,
      },
    });
  });
});
