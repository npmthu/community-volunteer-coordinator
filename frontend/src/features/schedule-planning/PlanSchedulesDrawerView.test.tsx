import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PlanEventScheduleQuery } from '@/generated/graphql';
import { PlanSchedulesDrawerView } from './PlanSchedulesDrawerView';

const plan: PlanEventScheduleQuery['planEventSchedule'] = {
  metrics: { shiftsConsidered: 1, assigned: 1, openSlots: 2, flaggedAssignments: 1 },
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
      warnings: [
        {
          volunteerId: 7,
          volunteerName: 'An',
          inactive: true,
          missingSkills: ['First Aid'],
          needsExperience: true,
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
    expect(view).toContain('Missing First Aid');
    expect(view).toContain('No recorded experience');
    expect(view).toContain('Overlaps another assigned shift');
    expect(view).not.toContain('<button');
    expect(view).not.toContain('<input');
  });
});
