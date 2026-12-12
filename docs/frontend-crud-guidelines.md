# Frontend CRUD guidelines

Guidelines for building React CRUD screens in this repository. Follow the existing
stack and conventions in [Team conventions](./conventions.md) and
[Architecture](./architecture.md).

## Reuse and add shared UI first

Treat components from an older project as a starter kit, not as application code.
Copy only generic, presentational components such as Button, Input, Select, Modal,
ConfirmDialog, Table, Card, Badge, Toast, Skeleton, and EmptyState.

- Check that the component is yours to reuse before copying code from a company,
  internship, or another person's repository.
- Leave behind old API calls, Redux slices, routes, business wording, and
  app-specific behavior.
- Components receive data through props and report user actions through callbacks.
  Keep fetching, Apollo operations, and global state in feature code.
- Use strict TypeScript; do not use `any`. Remove console logs, hard-coded URLs,
  keys, colors, and app-specific strings.
- Use the existing Tailwind theme and CSS variables in
  `frontend/src/styles.css` for colors, fonts, and spacing.
- Do not add a UI library or other dependency without team approval.
- Check labels and accessible names, keyboard and focus behavior in dialogs, and
  narrow-screen layouts.

Shared components in this repository currently live in
`frontend/src/shared/components/`. Put any newly adopted starter-kit components
there and submit them in one separate shared-UI PR before feature PRs depend on
them. Keep them presentational and include a short usage example for each. Reuse
existing components where they already meet the need. The current shared set
includes Button, Input, Select, ConfirmDialog, Table, Badge, and Dialog (the
modal primitive); Card, Toast, Skeleton, and EmptyState do not currently have
dedicated shared components.

## Feature structure

Keep GraphQL operations and feature UI together. For example:

```text
frontend/src/
  features/
    shifts/
      graphql/
        shifts.graphql
      components/
        ShiftForm.tsx
        ShiftTable.tsx
        ShiftRow.tsx
      hooks/
        useShiftForm.ts
  pages/
    EditShiftPage.tsx
```

Keep pages thin: read route parameters, compose feature components, and connect
them to the router. Put reusable feature UI in the feature folder. A form hook is
useful when it keeps form behavior out of the component; do not add a hook just
to wrap trivial code.

## GraphQL and types

1. Define queries and mutations in `.graphql` files under `frontend/src/`.
   The code generator discovers `frontend/src/**/*.graphql`.
2. Run `npm run codegen` from the repository root after changing operations.
   Import the generated hooks and operation types from
   `frontend/src/generated/graphql.tsx`; never edit generated files by hand.
3. Do not hand-write API types. For a form tied to a create operation, derive its
   type from the generated operation variables, for example:

   ```ts
   type CreateShiftInput = CreateShiftMutationVariables['input'];
   ```

   Use the generated update variables for update forms. Use the ID type in the
   schema: the current shift schema uses `Int!` IDs (`number` in generated
   TypeScript), not strings or UUIDs.

4. Keep server state in Apollo Client. Redux is for client-only state (currently
   auth); do not mirror query results in Redux.
5. Select `id` and every field the UI needs. Apollo normalization can update an
   existing entity when a mutation returns the same ID and changed fields, but
   it does not automatically add or remove items from every list.
6. Prefer refetching the relevant list after create and delete. For updates,
   rely on normalization only when the mutation returns the updated entity and
   the list query selects its ID; otherwise refetch. Use the simplest reliable
   strategy for the feature and await refetches when the UI should reflect the
   change before completion.
7. Skip optimistic updates for the first version unless the team specifically
   needs them.

The checked-in shift schema is the frontend API contract. It currently calls the
display name `shiftName` and declares `eventId` and `id` as integers. It does not
currently expose a shift status or a cancel mutation. See the current
[Shift documentation](./shifts.md) for the supported behavior. Do not infer a
shift status from an event status or invent fields and operations in the
frontend.

## CRUD screen behavior

- **Loading:** show a skeleton or other non-blocking loading state.
- **Error:** show a clear message and a retry action where retrying makes sense.
  GraphQL errors expose an `extensions.code` (for example `BAD_USER_INPUT`,
  `FORBIDDEN`, `NOT_FOUND`, or `CONFLICT`) and a message in this backend. Use the
  actual returned shape; only read a `reason` field if the API defines and
  returns one. Show field-level errors when they map to a field, otherwise use
  the screen's error message or an existing notification pattern.
- **Empty:** explain that there is no data and provide a relevant call to action
  when the user can create or find an item.
- **Data:** render the result and the actions permitted for the current user.

Use the generated query and mutation hooks to drive these states. Disable submit
and destructive-action controls while their mutation is in flight to prevent
double submissions. On mutation failure, keep the user's form values available
and surface the error rather than showing success.

Protect coordinator-only routes and hide coordinator-only actions from
volunteers, but treat the backend as the authority for permissions. The current
frontend auth state is a stub; coordinate any authentication-dependent screen
work with the backend contract.

## Forms, dates, and destructive actions

- Use React Hook Form and Zod for forms. Mirror server validation for fast
  feedback, but treat server validation as authoritative. For shifts, the
  documented rules include a 1–100 character name, end time later than start
  time, quota of at least 1, and a shift date within the event date range.
  React Hook Form and Zod are not currently declared in
  `frontend/package.json`; get team approval before adding them, as with any
  dependency.
- Keep date and time input values as strings in `YYYY-MM-DD` and `HH:mm` form,
  using native `type="date"` and `type="time"` inputs. Do not round-trip these
  values through `new Date()`, which can shift a calendar day across time zones.
  Shift times in the backend documentation are UTC.
- Associate every input with a visible label and connect validation text to its
  input accessibly.
- Confirm destructive actions with the shared ConfirmDialog. If the backend
  rejects deleting a shift because it has sign-ups, explain that it cannot be
  deleted and offer the supported alternative. Do not present a cancel action
  until the backend exposes it.

## Pull requests and checks

Keep the shared-UI work in one separate PR. Then make feature PRs small and
reviewable, following the same screen/operation pattern rather than combining
unrelated CRUD work. Include the checklist below in each CRUD PR. Link the
relevant backend test or Bruno request, and attach screenshots for the changed
screen.

| Check                                                                     | Done |
| ------------------------------------------------------------------------- | :--: |
| Uses generated hooks and operation types; no hand-written API types       |  ☐   |
| Handles loading, error, empty, and data states                            |  ☐   |
| Shows client validation and relevant server errors                        |  ☐   |
| Disables submit while the mutation is pending                             |  ☐   |
| Refreshes or correctly updates lists after create, update, and delete     |  ☐   |
| Confirms destructive actions                                              |  ☐   |
| Works at phone width                                                      |  ☐   |
| Tested against the backend, or links the relevant Bruno request           |  ☐   |
| Includes screenshots                                                      |  ☐   |
| `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass |  ☐   |

Run these checks from the repository root. `npm run typecheck` and `npm run build`
regenerate GraphQL types as part of their scripts; still run `npm run codegen`
when you want to update generated hooks immediately after editing operations.
