import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { UpdateShiftMutationVariables } from '@/generated/graphql';
import type { ComboboxProps } from '@/shared/components/Combobox';
import { ShiftFormDialog, type Shift } from './ShiftFormDialog';

const skills = ['First aid', 'Cooking', 'Driving', 'Teaching'].map((name, id) => ({
  id: id + 1,
  name,
}));
const updateShift =
  vi.fn<(options: { variables: UpdateShiftMutationVariables }) => Promise<void>>();
vi.mock('@/generated/graphql', () => ({
  useGetSkillsQuery: () => ({ data: { skills } }),
  useCreateShiftMutation: () => [vi.fn(), { loading: false }],
  useUpdateShiftMutation: () => [updateShift, { loading: false }],
}));
vi.mock('@/shared/components/Dialog', () => ({
  Dialog: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/shared/components/Combobox', () => ({
  Combobox: ({ options, selectedIds, onToggle }: ComboboxProps) =>
    options.map((option) => (
      <button
        key={option.id}
        type="button"
        data-skill={option.id}
        aria-pressed={selectedIds.includes(option.id)}
        disabled={option.disabled}
        onClick={() => onToggle(option.id)}
      >
        {option.name}
      </button>
    )),
}));

const shift: Shift = {
  id: 5,
  eventId: 1,
  shiftName: 'Morning',
  shiftDate: '2099-05-02',
  startTime: '08:00',
  endTime: '10:00',
  quota: 4,
  description: null,
  expRequired: false,
  signedUpCount: 0,
  slotsLeft: 4,
  requiredSkills: skills.slice(0, 2),
};
let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  root = createRoot(container);
  act(() =>
    root.render(
      <ShiftFormDialog
        eventId={1}
        eventTitle="Drive"
        eventStartDate="2099-05-01"
        eventEndDate="2099-05-04"
        shift={shift}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function option(id: number) {
  return container.querySelector<HTMLButtonElement>(`[data-skill="${id}"]`)!;
}

async function submit() {
  await act(async () => {
    container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  expect(updateShift).toHaveBeenCalledOnce();
  return updateShift.mock.calls[0][0].variables.input;
}

it('prefills required skills and omits them when only the experience flag changes', async () => {
  expect(option(1).getAttribute('aria-pressed')).toBe('true');
  expect(option(2).getAttribute('aria-pressed')).toBe('true');
  act(() => container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click());
  const input = await submit();
  expect(input.expRequired).toBe(true);
  expect(input).not.toHaveProperty('skillIds');
});

it('prevents a fourth skill and allows replacing one at the limit', async () => {
  act(() => option(3).click());
  expect(container.textContent).toContain('3 of 3 skills selected');
  expect(option(4).disabled).toBe(true);
  act(() => option(1).click());
  expect(option(4).disabled).toBe(false);
  act(() => option(4).click());
  expect((await submit()).skillIds).toEqual([2, 3, 4]);
});

it('sends an explicit empty list when the last requirement is removed', async () => {
  act(() => option(1).click());
  act(() => option(2).click());
  expect((await submit()).skillIds).toEqual([]);
});
