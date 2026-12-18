import { act, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import type { PlanEventScheduleQuery } from '@/generated/graphql';
import { PlanSchedulesDrawerView } from './PlanSchedulesDrawerView';

const plan = {
  changes: [],
  issues: [],
  metrics: { shiftsConsidered: 3, confirmed: 2, waitlisted: 1, undecided: 0, issues: 0 },
} satisfies NonNullable<PlanEventScheduleQuery['planEventSchedule']>;

const baseProps: ComponentProps<typeof PlanSchedulesDrawerView> = {
  state: 'empty',
  plan,
  shifts: [],
  scheduleByKey: new Map(),
  volunteerNameById: new Map(),
  decisions: [],
  namesLoading: false,
  onRefresh: () => undefined,
  onToggle: () => undefined,
  onManualDecision: () => undefined,
};

let root: ReturnType<typeof createRoot> | undefined;
let container: HTMLDivElement | undefined;

async function render(state: ComponentProps<typeof PlanSchedulesDrawerView>['state']) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root?.render(<PlanSchedulesDrawerView {...baseProps} state={state} />);
  });
  return container;
}

afterEach(async () => {
  if (root) {
    await act(async () => root?.unmount());
  }
  container?.remove();
  root = undefined;
  container = undefined;
});

describe('PlanSchedulesDrawerView states', () => {
  it('shows a loading skeleton with an accessible status', async () => {
    const view = await render('loading');
    expect(view.querySelector('[role="status"]')?.getAttribute('aria-label')).toBe(
      'Loading schedule plan',
    );
  });

  it('shows the empty message', async () => {
    const view = await render('empty');
    expect(view.textContent).toContain('Nothing to plan');
  });

  it('shows the query error and retry action', async () => {
    const view = await render('error');
    expect(view.textContent).toContain('Unable to load schedule plan');
    expect(view.textContent).toContain('Retry');
  });

  it('shows the stale-plan message and refresh action', async () => {
    const view = await render('stale');
    expect(view.textContent).toContain('Plan is out of date. Refresh.');
    expect(view.textContent).toContain('Refresh plan');
  });

  it('renders plan summary data', async () => {
    const view = await render('data');
    expect(view.textContent).toContain('Shifts');
    expect(view.textContent).toContain('To confirm');
    expect(view.textContent).toContain('3');
  });
});
