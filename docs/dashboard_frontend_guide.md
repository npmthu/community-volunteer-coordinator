# Frontend Dashboard Implementation Guide

**Status:** UI and data integration implemented; official authentication, routing and final testing are pending.

## 1. Objectives and scope

The Coordinator Dashboard provides a centralized view of events, volunteers and operations. Users can select a date range, switch tabs, select KPIs to inspect trends and navigate to event details.

| Tab        | Features                                                       |
| ---------- | -------------------------------------------------------------- |
| Overview   | KPIs, trends, event status and categories, upcoming events     |
| Volunteers | Volunteer KPIs, availability, skills, podium and ranking table |
| Operations | Shift KPIs, heatmap and staffing alerts                        |

The dashboard is read-only through GraphQL. It has no dedicated mutations and does not update PostgreSQL directly. Quick Actions, report export, chat and notifications are not completed features.

## 2. Technology stack

Versions are declarations in `frontend/package.json`, not verified lockfile versions.

| Technology             | Declared version | Purpose                              |
| ---------------------- | ---------------- | ------------------------------------ |
| React                  | ^19.1.1          | Components and state                 |
| TypeScript             | Used             | Types, props and static checks       |
| Vite                   | ^7.1.4           | Development server and build         |
| Apollo Client          | ^3.14.0          | Queries, caching and refetching      |
| GraphQL                | ^16.11.0         | Data contract                        |
| GraphQL Code Generator | 8.0.0 (CLI)      | Generated types and hooks            |
| Recharts               | ^3.11.3          | Area, donut and bar charts           |
| Tailwind CSS           | ^4.1.12          | Layout, responsive design and tokens |
| Lucide React           | ^1.89.0          | Icons                                |
| React Router DOM       | ^7.18.7          | Navigation                           |
| Vitest                 | ^5.1.2           | Frontend testing tooling             |

## 3. Architecture and data flow

```mermaid
flowchart TD
    A[DashboardPage] --> B[DashboardHeader]
    A --> C[Date Filter / useDashboardDateRange]
    A --> D[OverviewDashboard]
    A --> E[VolunteersDashboard]
    A --> F[OperationsDashboard]
    E --> R[VolunteerRanking]
    D --> G[Generated GraphQL Hooks]
    E --> G
    R --> G
    F --> G
    G --> H[Apollo Client]
    H --> I[GraphQL Backend]
    I --> J[Resolver / Service / Repository]
    J --> K[Prisma / PostgreSQL]
```

`DashboardPage` owns the active tab and shared date range. Only the active tab is mounted. Tab components execute queries and pass data, loading and error states to presentation components. Charts do not issue separate requests. `VolunteerRanking` has its own query for search and pagination. The backend handles authorization, data scope, KPI calculations and ranking; the frontend handles formatting, colors, display ratios and interaction.

## 4. Directory structure

```text
frontend/src/features/dashboard/
├── DashboardPage.tsx
├── components/
│   ├── ChartCard.tsx
│   ├── DashboardDateFilter.tsx
│   ├── DashboardHeader.tsx
│   ├── DonutChart.tsx
│   ├── DynamicTrendChart.tsx
│   ├── HorizontalBarChart.tsx
│   ├── MetricCard.tsx
│   └── StaffingProgress.tsx
├── graphql/dashboard.graphql
├── hooks/useDashboardDateRange.ts
├── overview/
│   ├── EventCategoryChart.tsx
│   ├── EventStatusChart.tsx
│   ├── OverviewDashboard.tsx
│   └── UpcomingEventsTable.tsx
├── volunteers/
│   ├── SkillsDistributionChart.tsx
│   ├── VolunteerAvailabilityChart.tsx
│   ├── VolunteerPodium.tsx
│   ├── VolunteerRanking.tsx
│   ├── VolunteerRankingTable.tsx
│   └── VolunteersDashboard.tsx
├── operations/
│   ├── AttentionRequired.tsx
│   ├── OperationsDashboard.tsx
│   └── WeeklyActivityHeatmap.tsx
└── utils/
    ├── dashboardColors.ts
    ├── dashboardDates.ts
    └── dashboardFormatters.ts
```

Related files: `frontend/src/styles.css` defines `.coordinator-theme`; `frontend/src/generated/graphql.tsx` contains generated hooks imported through `@/generated/graphql`; `frontend/package.json` declares dependencies and scripts. Do not manually edit generated hooks.

## 5. GraphQL integration

Operations are centralized in `graphql/dashboard.graphql`.

| Operation / generated hook                              | Input                                      | Response                                                  |
| ------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| GetDashboardOverview / useGetDashboardOverviewQuery     | startDate, endDate, upcomingLimit=5        | summary, trends, eventAnalytics, upcomingEvents           |
| GetDashboardVolunteers / useGetDashboardVolunteersQuery | startDate, endDate                         | summary, trends, availability, skillsDistribution         |
| GetVolunteerRanking / useGetVolunteerRankingQuery       | startDate, endDate, page, pageSize, search | topThree, items, totalCount, totalPages, page, pageSize   |
| GetDashboardOperations / useGetDashboardOperationsQuery | startDate, endDate, attentionLimit=5       | summary, trends, weeklyActivityHeatmap, attentionRequired |

`DashboardTrendFields` contains `granularity` and `points { key label startDate endDate value }`. `DashboardRankingFields` contains rank, volunteerId, fullName, assignedShifts, attendedShifts, absentShifts, pendingShifts, participatedEvents and attendanceRate.

```tsx
const { data, loading, error, refetch } = useGetDashboardOperationsQuery({
  variables: {
    input: { startDate: dateRange.startDate, endDate: dateRange.endDate },
    attentionLimit: 5,
  },
  fetchPolicy: 'cache-and-network',
  notifyOnNetworkStatusChange: true,
});
```

All four hooks use `cache-and-network` and `notifyOnNetworkStatusChange`. Cached data may appear while fresh data is fetched. Retry calls `refetch()`. Selecting a KPI does not change query variables; date, search and pagination changes may trigger requests.

## 6. Design system and shared components

The moss-green theme is scoped to `.coordinator-theme` and does not replace the Landing Page palette. Primary: `#3F5139`; background: `#E2EBE4`; cards: white; warning: `#D5A34F`; error: `#B94A48`. Chart, KPI, heatmap and podium colors use CSS variables. `dashboardColors.ts` maps metric tones and category colors.

| Component           | Responsibility                                                                |
| ------------------- | ----------------------------------------------------------------------------- |
| ChartCard           | Card container, title, description and optional action                        |
| MetricCard          | Interactive KPI, icon, green selected background, white text and aria-pressed |
| DynamicTrendChart   | Area chart, gradient, tooltip, numeric or percentage axis                     |
| DonutChart          | Distribution, center total, count and percentage legend                       |
| HorizontalBarChart  | Reusable horizontal chart; not directly used by current tabs                  |
| StaffingProgress    | Assigned count, quota, rate and shortage                                      |
| DashboardDateFilter | Presets, custom date picker and Apply                                         |
| DashboardHeader     | Dashboard banner and navigation                                               |

DynamicTrendChart uses monotone interpolation, does not connect null values, displays positive or isolated points and uses a 0–100 percentage axis. DonutChart excludes zero-count slices but may retain them in the legend. StaffingProgress clamps bar width to 0–100% without clamping the displayed percentage; null uses a neutral color and rates below 100% use warning colors.

Overview displays four KPIs on desktop; Volunteers and Operations display three from the sm breakpoint. Tables and heatmaps scroll horizontally on narrow screens. Shared Button, Select, DateRangePicker and UserAvatar are reused; ranking uses native HTML inputs/selects with theme tokens.

## 7. Date filter

`useDashboardDateRange` owns `period` and `dateRange`, defaulting to This Month. `dashboardDates.ts` uses the Asia/Ho_Chi_Minh timezone and YYYY-MM-DD format.

| Preset     | Range                                               |
| ---------- | --------------------------------------------------- |
| Today      | Current day                                         |
| This Week  | Monday through Sunday                               |
| This Month | First through last day of month                     |
| This Year  | January 1 through December 31                       |
| All Time   | January 1, 2000 through December 31 of current year |
| Custom     | User-selected range confirmed with Apply            |

Custom preserves the previous range until Apply. Calendar validity, format and startDate <= endDate are validated; invalid ranges disable Apply. All Time is a finite convention, not a guarantee of all historical or future records. The date range persists across tabs.

## 8. Overview Dashboard

`OverviewDashboard.tsx` calls GetDashboardOverview; Total Events is selected by default.

| KPI              | Summary field   | Trend field / title                    |
| ---------------- | --------------- | -------------------------------------- |
| Total Events     | totalEvents     | events / Event Trend                   |
| Total Volunteers | totalVolunteers | volunteers / New Volunteer Trend       |
| Total Shifts     | totalShifts     | shifts / Shift Activity Trend          |
| Attendance Rate  | attendanceRate  | attendanceRate / Attendance Rate Trend |

Total Volunteers is a current active-volunteer snapshot; New Volunteer Trend counts registrations within the period. Attendance Rate is calculated by the backend using finalized attendance statuses, excluding pending; null displays N/A.

### 8.1 Event Status Distribution

`EventStatusChart.tsx` maps DRAFT, UPCOMING, IN_PROGRESS, COMPLETED and CANCELLED to semantic labels and colors. Missing statuses receive zero counts. DonutChart displays the total and each status count and percentage.

### 8.2 Events by Category

`EventCategoryChart.tsx` sorts by descending count and then name. CSS horizontal bars are used instead of HorizontalBarChart. Percentage = category count / total count × 100. A zero total produces an empty state.

### 8.3 Upcoming Events

`UpcomingEventsTable.tsx` requests up to five events and displays Event, Start Date, Location, Shifts, Staffing and Action. Event names and actions link to `/events/:eventId`; View All Events links to `/coordinator/events`.

StaffingProgress uses assignedCount, totalQuota and staffingRate. These are assignment counts, not unique people. An aggregate rate of 100% does not prove that every shift is fully staffed. Upcoming Events is independent of the selected reporting date range.

## 9. Volunteers Dashboard

`VolunteersDashboard.tsx` calls GetDashboardVolunteers; Total Volunteers is selected by default.

| KPI                 | Summary field      | Trend field / title                                |
| ------------------- | ------------------ | -------------------------------------------------- |
| Total Volunteers    | totalVolunteers    | newVolunteers / New Volunteer Trend                |
| Assigned Volunteers | assignedVolunteers | assignedVolunteers / Volunteer Assignment Trend    |
| Attended Volunteers | attendedVolunteers | attendedVolunteers / Volunteer Participation Trend |

Assigned and Attended count distinct volunteers within the backend scope, not shift assignments. Total Volunteers is the current active snapshot.

### 9.1 Volunteer Availability

`VolunteerAvailabilityChart.tsx` maps AVAILABLE, UNAVAILABLE and UNKNOWN into DonutChart. This is current availability of active volunteers, not availability history.

### 9.2 Skills Distribution

`SkillsDistributionChart.tsx` sorts by descending count and name. Skill percentage = volunteers with skill / total active volunteers × 100. A zero denominator yields N/A; bar width is clamped to 0–100%. Volunteers may have multiple skills, so percentages can sum to more than 100%.

### 9.3 Volunteer Participation Ranking

`VolunteerRanking.tsx` calls GetVolunteerRanking separately, passing topThree to VolunteerPodium and items to VolunteerRankingTable. The Premium Podium uses a 2–1–3 arrangement, elevated first place, crown/medals, initials and gold/silver/bronze gradients. It shows names and attended shift counts, without attendance percentages. Missing positions display Not ranked; no fake data is created.

The leaderboard has eight columns: Rank, Volunteer, Assigned, Attended, Absent, Pending, Events and Attendance Rate. Positive Absent counts use error colors; positive Pending counts use warning colors.

| Mode             | Query and search behavior                                                           |
| ---------------- | ----------------------------------------------------------------------------------- |
| Top 5            | page=1, pageSize=5, empty server search; client-side name filtering within top five |
| Top 10 (default) | page=1, pageSize=10; client-side name filtering within top ten                      |
| All Volunteers   | pageSize=10; server-side search and pagination                                      |

Search is limited to 100 characters, trimmed and debounced by 350ms. Search or mode changes reset page to 1. Top 5/10 filtering is case-insensitive. All Volunteers means all ranking-eligible volunteers, not all volunteer accounts. Top three comes separately in the same response and is not filtered by frontend search. Date changes reset mode, search and page through the VolunteerRankingContent key.

## 10. Operations Dashboard

`OperationsDashboard.tsx` calls GetDashboardOperations with attentionLimit=5; Total Shifts is selected by default.

| KPI                 | Summary and trend field | Trend title              |
| ------------------- | ----------------------- | ------------------------ |
| Total Shifts        | totalShifts             | Shift Activity Trend     |
| Upcoming Shifts     | upcomingShifts          | Upcoming Shift Trend     |
| Understaffed Shifts | understaffedShifts      | Understaffed Shift Trend |

Upcoming and understaffed metrics represent current shift conditions within the date range, not historical staffing changes.

### 10.1 Weekly Activity Heatmap

`WeeklyActivityHeatmap.tsx` receives dayOfWeek, timeSlot and count. An HTML table renders seven weekday columns and three rows (21 cells when data exists). Missing combinations display zero.

| Time slot | Shift start time      |
| --------- | --------------------- |
| MORNING   | 00:00 to before 12:00 |
| AFTERNOON | 12:00 to before 18:00 |
| EVENING   | 18:00 to before 24:00 |

The backend classifies by shift start time. The heatmap aggregates weekdays and slots across the entire selected period, not a single calendar week. Intensity is zero if count or maxCount is zero; otherwise `min(4, max(1, ceil(count / maxCount * 4)))`. Five tokens range from `--heatmap-empty` through `--heatmap-low`, `--heatmap-medium`, `--heatmap-high` and `--heatmap-peak`. Colors are relative, not directly comparable across date ranges. Cell numbers use text-sm (14px); tooltips show weekday, slot and shift count.

### 10.2 Attention Required

`AttentionRequired.tsx` receives items and totalCount. Alerts show event and shift names, date, time, shortage and StaffingProgress. Up to five items are requested; the badge shows the full count and a Showing N of M message appears when applicable. View Event links to `/events/:eventId`; direct shift management navigation is not implemented. API failure displays Unable to load staffing alerts; successful empty results display No understaffed shifts.

## 11. State and data handling

| State                               | Owner                   | Behavior                                       |
| ----------------------------------- | ----------------------- | ---------------------------------------------- |
| activeTab                           | DashboardPage           | Defaults to Overview; mounts selected tab only |
| period, dateRange                   | useDashboardDateRange   | Shared across tabs                             |
| draft                               | DashboardDateFilter     | Unapplied custom range                         |
| selectedMetric                      | Tab component           | Selects trend from existing response           |
| search, debouncedSearch, mode, page | VolunteerRankingContent | Search and pagination                          |
| featuresOpen                        | DashboardHeader         | Dropdown visibility                            |
| data, loading, error                | Apollo hooks            | Cache, updates and refetch                     |

Dashboard state does not use a separate Redux store. Local tab state may reset on unmount; dateRange remains at page level. `dashboardFormatters.ts` uses Intl en-US and up to two decimal places for percentages. Null/undefined percentages display N/A, not zero. Missing KPI summaries display `--`.

## 12. Loading, error and empty states

| Situation                    | Behavior                                                            |
| ---------------------------- | ------------------------------------------------------------------- |
| Loading                      | Tab spinner and component loading messages when data is absent      |
| Query error                  | Tab or ranking alert and Retry                                      |
| Trend has no non-null values | No data available                                                   |
| Donut total is zero          | Empty ring, 0 or -- while loading                                   |
| Empty ranking                | No matching volunteers found or No volunteer participation recorded |
| Empty heatmap array          | Loading shift activity or No shift activity data available          |
| Attention error              | Unable to load staffing alerts                                      |
| Successful empty alerts      | No understaffed shifts                                              |

Some charts do not receive a dedicated error prop and may display an empty state alongside a tab-level error. Review consistency before release.

## 13. Header, authentication and routing

DashboardHeader accepts optional fullName and avatarUrl. DashboardPage currently renders it without user information, so Hello, Coordinator and a fallback avatar appear.

| Element                    | Current implementation                  |
| -------------------------- | --------------------------------------- |
| Logo / Home / Back to Home | Link `/`                                |
| Features – Dashboard       | Closes dropdown on current page         |
| Features – Manage Events   | Link `/coordinator/events`              |
| Features – Explore Events  | Link `/events`                          |
| Messages / Notifications   | Disabled                                |
| User information           | Fallback; not connected to account data |
| Account menu / Logout      | Not implemented in DashboardHeader      |

Development previously used `/dev/dashboard` and sessionStorage `dashboard_dev_token`. Router, Apollo setup and auth store are not included in the current source dump and must be verified before integration. Do not commit JWTs, temporary authentication mechanisms or real credentials. Backend Coordinator authorization remains mandatory; frontend route guards are not a substitute.

## 14. Local development

Run from the repository root. Node.js/npm, configured PostgreSQL, backend Dashboard APIs and project environment configuration are required.

```powershell
npm install
```

Terminal 1:

```powershell
npm run dev --workspace @volunteer-event/backend
```

Terminal 2:

```powershell
npm run dev --workspace @volunteer-event/frontend
```

Previous preview URLs: `http://localhost:3000/graphql` and `http://localhost:5173/dev/dashboard`. Verify actual configuration and routes. Sign in with a local Coordinator account using the team's authentication mechanism; sign in again when the token expires. After schema or operation changes, run the project's root GraphQL codegen script (root package.json was not included in the dump).

```powershell
npm run typecheck --workspace @volunteer-event/frontend
npm run build --workspace @volunteer-event/frontend
```

## 15. Integration test checklist

These are planned final checks, not confirmed PASS results. Prioritize user flows rather than duplicating backend business-rule tests.

| ID    | Action                                | Expected result                                                                                         |
| ----- | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| FE-01 | Open Dashboard as valid Coordinator   | Overview, real data, no GraphQL errors                                                                  |
| FE-02 | Switch all three tabs                 | Correct content; dateRange retained                                                                     |
| FE-03 | Select KPIs in each tab               | Trend and selected style change; no separate query due to KPI click                                     |
| FE-04 | Change presets and apply Custom       | Correct date variables; invalid range cannot be applied                                                 |
| FE-05 | Inspect Overview                      | Donut, categories and upcoming events match response; links correct                                     |
| FE-06 | Inspect Volunteers                    | Availability, skills and podium match response; no attendance percentage on podium                      |
| FE-07 | Select Top 5/10 and search            | Filter only selected top results; preserve ranks                                                        |
| FE-08 | All Volunteers, search, next/previous | Debounced server search; correct page reset and disabled boundary buttons                               |
| FE-09 | Change dates while ranking            | Reset to Top 10, page 1 and empty search                                                                |
| FE-10 | Inspect Operations                    | 21 heatmap cells when data exists; correct tooltips, colors and shortages                               |
| FE-11 | Select empty date range               | Appropriate empty states; null does not become 0%                                                       |
| FE-12 | Stop backend or expire token          | Error alert; Retry works after auth/server recovery                                                     |
| FE-13 | Narrow screen                         | KPIs wrap; tables and heatmap scroll horizontally                                                       |
| FE-14 | After auth/routing integration        | Correct user name; volunteer/unauthenticated access blocked; logout does not expose prior account cache |
| FE-15 | Typecheck and build                   | Both commands complete successfully                                                                     |
