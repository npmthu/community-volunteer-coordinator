import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { VolunteerShiftsPage } from './VolunteerShiftsPage';

const join = vi.fn(),
  leave = vi.fn(),
  joinEvent = vi.fn(),
  leaveEvent = vi.fn();
const apply = vi.fn(),
  cancel = vi.fn(),
  refresh = vi.fn(),
  schedules = vi.fn();
const initial = {
  id: 7,
  eventId: 2,
  shiftDate: '2099-02-01',
  startTime: '09:00',
  endTime: '10:00',
  shiftName: 'Morning',
  slotsLeft: 0,
  canApply: false,
  hasTimeConflict: false,
  viewerWaitlisted: false,
  viewerSignedUp: false,
  canJoinWaitlist: true,
};
let shift = { ...initial };
vi.mock('@/generated/graphql', () => ({
  useAuthMeQuery: () => ({ data: { me: { id: 5 } } }),
  useAvailableShiftsQuery: () => ({ data: { availableShifts: [shift] }, refetch: refresh }),
  useGetEventsQuery: () => ({ data: { events: [{ id: 2, title: 'Drive' }] } }),
  useGetMySchedulesQuery: () => ({ refetch: schedules }),
  useJoinShiftWaitlistMutation: () => [join],
  useLeaveShiftWaitlistMutation: () => [leave],
  useJoinEventWaitlistMutation: () => [joinEvent],
  useLeaveEventWaitlistMutation: () => [leaveEvent],
  useSignUpForShiftMutation: () => [apply, {}],
  useCancelSignupMutation: () => [cancel, {}],
}));
let root: Root;
let box: HTMLDivElement;
const button = (text: string) =>
  Array.from(box.querySelectorAll('button')).find((el) => el.textContent === text);
async function click(text: string) {
  await act(async () => {
    button(text)!.click();
  });
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  box = document.createElement('div');
  root = createRoot(box);
  shift = { ...initial };
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
async function open(values: Partial<typeof initial> = {}) {
  Object.assign(shift, values);
  act(() => root.render(<VolunteerShiftsPage />));
  await click('View');
}

it('offers a full shift waitlist and refreshes both shift queries and schedules', async () => {
  await open();
  expect(button('Apply')).toBeUndefined();
  await click('Join waitlist');
  expect(join).toHaveBeenCalledWith({ variables: { shiftId: 7 } });
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(schedules).toHaveBeenCalledOnce();
  expect(box.querySelector('[role=status]')?.textContent).toContain('joined');
});

it('shows membership in the card and modal, and lets the volunteer leave', async () => {
  await open({ viewerWaitlisted: true, canJoinWaitlist: false });
  expect(box.querySelector('article')?.textContent).toContain('Waitlisted');
  expect(box.querySelector('[role=dialog]')?.textContent).toContain('Waitlisted');
  await click('Leave waitlist');
  expect(leave).toHaveBeenCalledWith({ variables: { shiftId: 7 } });
  expect(cancel).not.toHaveBeenCalled();
  leaveEvent.mockResolvedValue({ data: { leaveEventWaitlist: [{}] } });
  await click('Leave all event waitlists');
  expect(leaveEvent).toHaveBeenCalledWith({ variables: { eventId: 2 } });
  expect(box.textContent).toContain('Left 1 shift waitlist.');
});

it.each([true, false])(
  'keeps direct signup when a slot opens (waitlisted %s)',
  async (viewerWaitlisted) => {
    await open({
      slotsLeft: 1,
      canApply: true,
      viewerWaitlisted,
      canJoinWaitlist: !viewerWaitlisted,
    });
    expect(button('Join waitlist')).toBeUndefined();
    expect(!!button('Leave waitlist')).toBe(viewerWaitlisted);
    await click('Apply');
    expect(apply).toHaveBeenCalledWith({ variables: { shiftId: 7 } });
  },
);

it('keeps cancellation for assignments', async () => {
  await open({ viewerSignedUp: true, canJoinWaitlist: false });
  expect(button('Join waitlist')).toBeUndefined();
  await click('Cancel registration');
  expect(cancel).toHaveBeenCalledOnce();
});

it('disables conflicting shifts and hides waitlist actions', async () => {
  await open({ slotsLeft: 1, hasTimeConflict: true, canJoinWaitlist: false });
  expect(button('Conflict')?.disabled).toBe(true);
  expect(box.textContent).not.toContain('Join waitlist');
});

it('explains event-wide joins, including an empty response', async () => {
  await open();
  joinEvent.mockResolvedValue({ data: { joinEventWaitlist: [] } });
  expect(box.textContent).toContain('every upcoming shift waitlist');
  await click('Join waitlist for any shift');
  expect(joinEvent).toHaveBeenCalledWith({ variables: { eventId: 2 } });
  expect(box.textContent).toContain('No waitlists changed.');
});

it('shows reasons inline when joining fails', async () => {
  await open();
  join.mockRejectedValue({ graphQLErrors: [{ extensions: { reason: 'ALREADY_ASSIGNED' } }] });
  await click('Join waitlist');
  expect(box.querySelector('[role=status]')?.textContent).toContain('already assigned');
  expect(refresh).not.toHaveBeenCalled();
});

it('never carries a draft from signup into cancellation', async () => {
  await open({ slotsLeft: 1, canApply: true });
  const input = box.querySelector<HTMLInputElement>('#shift-note')!;
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(input, 'Available early');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  apply.mockImplementationOnce(async () => {
    Object.assign(shift, { viewerSignedUp: true, canApply: false, canJoinWaitlist: false });
  });
  await click('Apply');
  await click('Cancel registration');
  expect(cancel).toHaveBeenCalledWith({ variables: { shiftId: 7, note: null } });
});
