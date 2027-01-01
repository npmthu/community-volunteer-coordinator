import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PlanSchedulesDrawer } from './PlanSchedulesDrawer';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import type { PlanEventScheduleQuery } from '@/generated/graphql';
import { PlanSchedulesDrawerView } from './PlanSchedulesDrawerView';

const plan: PlanEventScheduleQuery['planEventSchedule'] = {
  metrics: {
    shiftsConsidered: 1,
    assigned: 1,
    openSlots: 2,
    flaggedAssignments: 1,
    openIssues: 3,
    suggestions: 0,
  },
  shifts: [
    {
      shiftId: 1,
      shiftName: 'Medical tent',
      shiftDate: '2027-01-01',
      startTime: '09:00',
      endTime: '11:00',
      requiredSkills: ['First Aid'],
      expRequired: true,
      quota: 3,
      assigned: 1,
      openSlots: 2,
      activeAssigned: 0,
      issues: [],
      suggestions: [],
      warnings: [
        {
          volunteerId: 7,
          volunteerName: 'An',
          inactive: true,
          hasTimeConflict: true,
        },
      ],
    },
  ],
};

describe('PlanSchedulesDrawerView', () => {
  it('announces loading and errors without showing stale data', () => {
    const loading = renderToStaticMarkup(<PlanSchedulesDrawerView loading />);
    expect(loading).toContain('role="status"');
    const error = renderToStaticMarkup(
      <PlanSchedulesDrawerView loading={false} plan={plan} error="Access denied" />,
    );
    expect(error).toContain('role="alert"');
    expect(error).toContain('Access denied');
    expect(error).not.toContain('Medical tent');
  });

  it('explains when there are no future shifts', () => {
    const empty = renderToStaticMarkup(
      <PlanSchedulesDrawerView loading={false} plan={{ ...plan, shifts: [] }} />,
    );
    expect(empty).toContain('no upcoming shifts');
  });

  it('shows capacity and assignment warnings without decision controls', () => {
    const view = renderToStaticMarkup(<PlanSchedulesDrawerView loading={false} plan={plan} />);
    expect(view).toContain('Medical tent');
    expect(view).toContain('2 open');
    expect(view).toContain('1 of 3 assigned');
    expect(view).toContain('Inactive account');
    expect(view).toContain('Overlaps another assigned shift');
    expect(view).not.toContain('<button');
    expect(view).not.toContain('<input');
  });
});

const promote = vi.fn();
const refetch = vi.fn();
vi.mock('@/generated/graphql', () => ({
  usePlanEventScheduleQuery: () => ({ data: { planEventSchedule: preview }, refetch }),
  usePromoteFromWaitlistMutation: () => [promote],
  GetShiftsDocument: {},
}));
vi.mock('@headlessui/react', () => ({
  Dialog: ({ children }: { children: ReactNode }) => children,
  DialogTitle: 'h1',
  DialogPanel: 'div',
}));

const preview: PlanEventScheduleQuery['planEventSchedule'] = {
  ...plan,
  shifts: [
    {
      ...plan.shifts[0],
      issues: [
        {
          type: 'SHORT_STAFF',
          detail: '2 more volunteers needed',
          resolvedBySuggestions: false,
          unresolvedReason: 'ALREADY_SUGGESTED',
        },
        {
          type: 'SKILL_GAP',
          detail: 'First Aid',
          resolvedBySuggestions: false,
          unresolvedReason: 'NO_SKILLED_CANDIDATE',
        },
        { type: 'NO_EXPERIENCE', detail: '', resolvedBySuggestions: true, unresolvedReason: null },
      ],
      suggestions: [
        {
          volunteerId: 9,
          volunteerName: 'Bo',
          waitlistedAt: '2027-01-01T00:00:00Z',
          fixes: ['Fills one slot', 'Adds experience'],
        },
      ],
    },
  ],
};

describe('planner promotions', () => {
  let box: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    box = document.createElement('div');
    root = createRoot(box);
    act(() => root.render(<PlanSchedulesDrawer eventId={5} onClose={vi.fn()} />));
  });
  afterEach(() => {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  async function clickPromote() {
    await act(async () => {
      box.querySelector<HTMLButtonElement>('[aria-label="Promote Bo to Medical tent"]')!.click();
    });
  }

  it('shows collective gaps, remaining reasons and what each promotion fixes', () => {
    expect(box.textContent).toContain('Short staff');
    expect(box.textContent).toContain('Skill gap · First Aid');
    expect(box.textContent).toContain('No experienced volunteer');
    expect(box.textContent).toContain('Unresolved · No one waiting has this skill.');
    expect(box.textContent).toContain('Covered if promoted');
    expect(box.textContent).toContain('Fills one slot · Adds experience');
    expect(promote).not.toHaveBeenCalled();
  });

  it('promotes just the selected person and refreshes the plan', async () => {
    await clickPromote();
    expect(promote).toHaveBeenCalledOnce();
    expect(promote).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { shiftId: 1, volunteerId: 9 } }),
    );
    expect(refetch).toHaveBeenCalledOnce();
    expect(box.querySelector('[role=status]')?.textContent).toContain('assigned');
  });

  it.each([
    ['TIME_OVERLAP', 'Conflicts with existing schedule'],
    ['SHIFT_FULL', 'Out of slots'],
    ['NOT_WAITLISTED', 'no longer on the waitlist'],
    ['SHIFT_STARTED', 'already started'],
  ])('maps %s to feedback and keeps the plan visible', async (reason, text) => {
    promote.mockRejectedValueOnce({ graphQLErrors: [{ extensions: { reason } }] });
    await clickPromote();
    expect(box.querySelector('[role=alert]')?.textContent).toContain(text);
    expect(refetch).not.toHaveBeenCalled();
    expect(box.textContent).toContain('Medical tent');
  });
});
