import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SchedulesPage } from './SchedulesPage';
import { getScheduleErrorMessage } from '@/features/schedules/utils/scheduleErrors';

const update = vi.fn();
const rows = ['ASSIGNED', 'WAITLISTED', 'INACTIVE', 'ASSIGNED'].map((state, index) => ({
  volunteerId: 5,
  shiftId: index + 1,
  state,
  isAssigned: state === 'ASSIGNED',
  notes: 'Keep me',
  volunteer: { fullName: 'An' },
  shift: {
    shiftName: 'Shift ' + (index + 1),
    eventId: 8,
    shiftDate: '2099-05-01',
    startTime: '09:00',
    endTime: '10:00',
  },
}));
vi.mock('@/generated/graphql', () => ({
  useGetSchedulesQuery: () => ({ data: { schedules: rows }, refetch: vi.fn() }),
  useGetScheduleFormOptionsQuery: () => ({}),
  useGetShiftsQuery: () => ({}),
  useCreateScheduleMutation: () => [vi.fn(), {}],
  useUpdateScheduleMutation: () => [update, {}],
  useDeleteScheduleMutation: () => [vi.fn(), {}],
}));

let box: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  box = document.createElement('div');
  root = createRoot(box);
  act(() => root.render(<SchedulesPage />));
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('labels and filters all three states, with conflicts only on the two assignments', () => {
  expect(box.textContent).not.toContain('PENDING');
  const conflicts = Array.from(box.querySelectorAll('[title^="Overlaps with"]')).map((el) =>
    el.getAttribute('title'),
  );
  expect(conflicts).toEqual(['Overlaps with: Shift 4', 'Overlaps with: Shift 1']);
  for (const [label, ids] of [
    ['Assigned', [1, 4]],
    ['Waitlisted', [2]],
    ['Inactive', [3]],
    ['CONFLICTS', [1, 4]],
  ] as const) {
    const tab = Array.from(box.querySelectorAll('button')).find((el) =>
      el.textContent?.startsWith(label),
    );
    act(() => tab!.click());
    const edits = Array.from(box.querySelectorAll('[aria-label^="Edit Shift"]')).map((el) =>
      el.getAttribute('aria-label'),
    );
    expect(edits).toEqual(ids.map((id) => 'Edit Shift ' + id + ' for An'));
  }
});

it.each([1, 2, 3])(
  'allows changes to assignment only outside the waitlist (row %i)',
  async (id) => {
    act(() =>
      box.querySelector<HTMLButtonElement>(`[aria-label="Edit Shift ${id} for An"]`)!.click(),
    );
    const [unassigned, assigned] = box.querySelectorAll<HTMLButtonElement>(
      'form button[aria-pressed]',
    );
    expect(unassigned.textContent).toBe(id === 2 ? 'Waitlisted' : 'Inactive');
    expect(assigned.textContent).toBe('Assigned');
    expect(assigned.disabled).toBe(id === 2);
    expect(unassigned.disabled).toBe(id === 2);
    expect(assigned.getAttribute('aria-pressed')).toBe(String(id === 1));
    act(() => (id === 1 ? unassigned : assigned).click());
    expect(box.textContent?.includes('Use Promote in the planner')).toBe(id === 2);
    await act(async () => {
      box
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(update).toHaveBeenCalledWith({
      variables: {
        volunteerId: 5,
        shiftId: id,
        input: {
          notes: 'Keep me',
          ...(id === 2 ? {} : { isAssigned: id === 3 }),
        },
      },
    });
  },
);

it('directs stale edit attempts to the planner', () => {
  expect(
    getScheduleErrorMessage({
      graphQLErrors: [{ extensions: { code: 'CONFLICT', reason: 'USE_PROMOTE' } }],
    }),
  ).toContain('Use Promote in the planner');
});
