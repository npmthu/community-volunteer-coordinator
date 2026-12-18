# Backend Dashboard Technical Documentation

## 1. Objectives and Scope

The Dashboard provides aggregated data for Coordinators to monitor events, volunteers, shifts, and staffing status.

| Tab        | Features                                                                       |
| ---------- | ------------------------------------------------------------------------------ |
| Overview   | Summary KPIs, trends, event status and category distributions, upcoming events |
| Volunteers | Volunteer KPIs, participation trends, availability, skills, and rankings       |
| Operations | Shift KPIs, trends, weekly heatmap, and understaffing alerts                   |

## 2. Architecture and Processing Flow

```mermaid
flowchart TD
    A[GraphQL Request] --> B[GraphQL API]
    B --> C[Dashboard Resolver]
    C --> D[Dashboard Service]
    D --> E[Dashboard Repository]
    E --> F[Prisma / PostgreSQL]
    D --> G[Time / Trend / Ranking / Operations helpers]
```

| Component      | Responsibility                                                          |
| -------------- | ----------------------------------------------------------------------- |
| GraphQL Schema | Defines inputs, outputs, and query contracts                            |
| Resolver       | Checks Coordinator permissions, receives input, and calls the service   |
| Service        | Coordinates queries, validates input, and applies business rules        |
| Repository     | Queries data through Prisma                                             |
| Helpers        | Creates time buckets and calculates rates, trends, rankings, and alerts |

### Source Code Structure

```text
backend/src/
├── graphql/
│   ├── schema/dashboard.graphql
│   └── resolvers/
│       ├── dashboard.resolver.ts
│       ├── dashboard.resolver.test.ts
│       ├── dashboard.resolver.upcoming.test.ts
│       └── index.ts
├── modules/dashboard/
│   ├── dashboard.types.ts
│   ├── dashboard.repository.ts
│   ├── dashboard.service.ts
│   ├── dashboard.time.ts
│   ├── dashboard.trend.ts
│   ├── dashboard.ranking.ts
│   ├── dashboard.operations.ts
│   └── *.test.ts
└── server.ts
codegen.ts
bruno/
├── auth/
├── dashboard/
├── environments/local.bru
└── bruno.json
```

- `server.ts` registers the schema.
- `resolvers/index.ts` registers the resolver.
- `codegen.ts` configures GraphQL type generation and mappers.

> Note: Do not manually edit generated files.

## 3. Data Sources and General Rules

| Table                    | Purpose                                                          |
| ------------------------ | ---------------------------------------------------------------- |
| users                    | Coordinators, volunteers, status, joining date, and availability |
| events, event_categories | Events and categories                                            |
| shifts                   | Shift dates, times, and quotas                                   |
| schedules                | Volunteer assignments to shifts                                  |
| attendances              | Attendance status                                                |
| skills, volunteer_skills | Volunteer skills                                                 |

- Only authenticated Coordinators can access the Dashboard.
- Event, shift, and participation data are scoped to events owned by the Coordinator. The ID comes from the authenticated user, not the Dashboard input.
- Active volunteer totals, availability, and skills are system-wide snapshots, not scoped to a Coordinator.
- Valid assignments require `status = CONFIRMED` and the assigned user to have the `VOLUNTEER` role.
- CANCELLED events are included in event statistics but excluded from shift, participation, and attendance statistics.
- Attendance Rate = PRESENT / (PRESENT + ABSENT) × 100; PENDING is excluded; returns `null` if no attendance records have been finalized.

## 4. Date Filter

Common input:

- `startDate` and `endDate` use the `YYYY-MM-DD` format.
- Both boundary dates are inclusive. Internally, the range is `[startDate, endExclusive)`, where endExclusive is the day after endDate.
- Invalid dates or `startDate > endDate` are rejected.

| Date Range Length (Days) | Granularity |
| ------------------------ | ----------- |
| 1–31                     | DAY         |
| 32–93                    | WEEK        |
| 94–366                   | MONTH       |
| 367 or more              | YEAR        |

- Events use `startDate`.
- Shifts and attendance use `shiftDate`.
- New volunteer trends use `joinedDate`.
- Current snapshots are independent of the date filter.
- Empty buckets return 0 for counts and `null` for undefined attendance rates.

## 5. Overview Dashboard

API `dashboardOverview` contains four field groups.

- The resolver processes only the requested field groups.
- The repository queries events, users, shifts, and attendance according to the relevant rules.

| Field                   | Description                                                            |
| ----------------------- | ---------------------------------------------------------------------- |
| summary.totalEvents     | Number of Coordinator-owned events starting within the selected range  |
| summary.totalVolunteers | Current total of ACTIVE volunteers                                     |
| summary.totalShifts     | Number of shifts within the selected range, excluding CANCELLED events |
| summary.attendanceRate  | Finalized attendance rate                                              |
| trends                  | Time series for events, volunteers, shifts, and attendanceRate         |
| eventAnalytics          | Distributions by event status and category                             |
| upcomingEvents          | Coordinator-owned UPCOMING events starting today or later              |

`Upcoming Events` is independent of the date filter, defaults to 5 items, accepts a limit of 1–20, and is sorted by start date followed by ID.

Staffing Rate = assignedCount / totalQuota × 100 (`null` when quota is zero; may exceed 100%).

```graphql
query Overview {
  dashboardOverview(input: { startDate: "2026-01-01", endDate: "2026-12-31" }) {
    summary {
      totalEvents
      totalVolunteers
      totalShifts
      attendanceRate
    }
    trends {
      events {
        granularity
        points {
          key
          label
          startDate
          endDate
          value
        }
      }
      volunteers {
        granularity
        points {
          key
          label
          value
        }
      }
      shifts {
        granularity
        points {
          key
          label
          value
        }
      }
      attendanceRate {
        granularity
        points {
          key
          label
          value
        }
      }
    }
    eventAnalytics {
      statusDistribution {
        status
        count
      }
      categoryDistribution {
        categoryId
        categoryName
        count
      }
    }
    upcomingEvents(limit: 5) {
      eventId
      title
      categoryName
      location
      address
      startDate
      endDate
      status
      totalShifts
      totalQuota
      assignedCount
      staffingRate
    }
  }
}
```

## 6. Volunteers Dashboard

API `dashboardVolunteers` aggregates user and assignment data; `volunteerRanking` handles rankings separately.

| Field                    | Description                                                            |
| ------------------------ | ---------------------------------------------------------------------- |
| totalVolunteers          | Total ACTIVE volunteers across the system                              |
| assignedVolunteers       | Number of distinct volunteers assigned within the selected range       |
| attendedVolunteers       | Number of distinct volunteers marked PRESENT within the selected range |
| newVolunteers trend      | New volunteers by joinedDate                                           |
| assigned/attended trends | Number of distinct volunteers in each bucket                           |
| availability             | AVAILABLE, UNAVAILABLE, and UNKNOWN among ACTIVE volunteers            |
| skillsDistribution       | Number of ACTIVE volunteers with each skill                            |

- Assigned and Attended include currently inactive volunteers if they have qualifying historical records.
- Do not sum distinct counts across buckets to calculate the distinct total for the entire period.
- A volunteer may have multiple skills.

```graphql
query Volunteers {
  dashboardVolunteers(input: { startDate: "2026-01-01", endDate: "2026-12-31" }) {
    summary {
      totalVolunteers
      assignedVolunteers
      attendedVolunteers
    }
    trends {
      newVolunteers {
        granularity
        points {
          key
          label
          value
        }
      }
      assignedVolunteers {
        granularity
        points {
          key
          label
          value
        }
      }
      attendedVolunteers {
        granularity
        points {
          key
          label
          value
        }
      }
    }
    availability {
      status
      count
    }
    skillsDistribution {
      skillId
      skillName
      count
    }
  }
}
```

### Volunteer Ranking

- Only ACTIVE volunteers with at least one PRESENT shift within the selected range and belonging to a Coordinator-owned event are ranked.
- Sort by attendedShifts descending, attendanceRate descending, participatedEvents descending, and volunteerId ascending.
- Ranks are assigned before searching.
- The Top 3 remains unchanged by search or pagination.

- `participatedEvents` is the number of distinct events with PRESENT attendance.
- `pendingShifts` includes shifts without an Attendance record. Page defaults to 1, pageSize defaults to 10 (range 1–100), and search is limited to 100 characters.

```graphql
query Ranking {
  volunteerRanking(
    input: { startDate: "2026-01-01", endDate: "2026-12-31", search: "", page: 1, pageSize: 10 }
  ) {
    topThree {
      rank
      volunteerId
      fullName
      attendedShifts
      attendanceRate
    }
    items {
      rank
      volunteerId
      fullName
      assignedShifts
      attendedShifts
      absentShifts
      pendingShifts
      participatedEvents
      attendanceRate
    }
    totalCount
    totalPages
    page
    pageSize
  }
}
```

## 7. Operations Dashboard

API `dashboardOperations` uses Shift, Event, and Schedule data to calculate operational metrics.

| Field                 | Description                                                                        |
| --------------------- | ---------------------------------------------------------------------------------- |
| totalShifts           | Total valid shifts within the selected range                                       |
| upcomingShifts        | Shifts that have not started, belonging to UPCOMING events starting today or later |
| understaffedShifts    | Upcoming shifts with assignedCount < quota                                         |
| trends                | Time series corresponding to the three KPIs                                        |
| weeklyActivityHeatmap | 21 cells: 7 days × 3 time slots                                                    |
| attentionRequired     | List of understaffed shifts requiring attention                                    |

- The current time reference uses Vietnam time (UTC+7).
- The heatmap groups shifts by weekday and start time: Morning before 12:00, Afternoon from 12:00 to before 18:00, and Evening from 18:00 onward.
- Attention Required defaults to 5 items, accepts a limit of 1–20, and prioritizes earlier shift start times, then larger staffing shortages, and finally shiftId.

  `missingCount = quota - assignedCount`

Operations uses a lazy loader for each parent query to reuse a single shift data retrieval across summary, trends, heatmap, and attention. No data cache is shared between Coordinators.

Upcoming and understaffed trends reflect current status grouped by shift date, not historical staffing levels at each point in time.

```graphql
query Operations {
  dashboardOperations(input: { startDate: "2026-01-01", endDate: "2026-12-31" }) {
    summary {
      totalShifts
      upcomingShifts
      understaffedShifts
    }
    trends {
      totalShifts {
        granularity
        points {
          key
          label
          value
        }
      }
      upcomingShifts {
        granularity
        points {
          key
          label
          value
        }
      }
      understaffedShifts {
        granularity
        points {
          key
          label
          value
        }
      }
    }
    weeklyActivityHeatmap {
      dayOfWeek
      timeSlot
      count
    }
    attentionRequired(limit: 5) {
      totalCount
      items {
        shiftId
        eventId
        eventTitle
        shiftName
        shiftDate
        startTime
        endTime
        quota
        assignedCount
        missingCount
        staffingRate
      }
    }
  }
}
```

## 8. Local Setup and Testing

After cloning or updating the branch containing CVC-17, complete Database Setup according to the team's documentation (`docs/database_sync_guide.md`). Ensure PostgreSQL, the Backend environment configuration, and seed data are ready.

From the repository root:

```powershell
npm install
npm run codegen
npm run typecheck --workspace @volunteer-event/backend
npm run dev --workspace @volunteer-event/backend
```

- Local GraphQL endpoint: `http://localhost:3000/graphql`.
- Open the `bruno/` collection, select the `local` environment, and run AUTH01 (Coordinator), AUTH02 (another Coordinator), and AUTH03 (Volunteer).
- Requests store tokens in runtime variables.
- Sample accounts in login requests are for local/test seed data only; never reuse them in production.
- Do not commit JWTs or real credentials.
- Switching to secret variables has not worked reliably during the current testing session.

| Test Case | Scope                                                     |
| --------- | --------------------------------------------------------- |
| TC01–07   | Overview summary                                          |
| TC08–18   | Overview trends                                           |
| TC19–27   | Event analytics                                           |
| TC28–33   | Upcoming events                                           |
| TC34–42   | Volunteers, skills, availability, ranking, validation     |
| TC43–52   | Operations, heatmap, attention, authorization, empty data |

Run Dashboard unit tests or the entire Backend test suite:

```powershell
npm run test --workspace @volunteer-event/backend -- dashboard
npm run test --workspace @volunteer-event/backend
```

### Local Regression Results (2026-12-13)

| Check                            | Result                                         |
| -------------------------------- | ---------------------------------------------- |
| GraphQL Codegen                  | PASS                                           |
| Backend Typecheck                | PASS                                           |
| Backend Unit Test                | 208/208 PASS, 15/15 test files, 5.20s          |
| Bruno TC01–52                    | Tested as confirmed by the implementer         |
| Git diff --check (tracked files) | No whitespace errors; LF/CRLF warnings present |

> Note: The Vitest log includes Health Tests in both src and dist. Therefore, 208 is the reported number of test executions, not 208 independent Dashboard tests. The loader was tested using a mock repository.
