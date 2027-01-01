# CVC Demo & Testing Data

## Overview

The demo seed provides testing data for:

- Volunteer Management
- Event Management
- Shift Management
- Schedule Management
- QR Check-in
- Attendance Management
- Notifications
- Dashboard and Reporting

Existing user records are preserved.

## Prerequisites

- Local PostgreSQL database
- Up-to-date Prisma migrations
- Installed backend dependencies
- Valid DATABASE_URL in backend/.env

Run commands from the repository root.

## Initialize Demo Data

    npm --prefix backend run prisma:seed

Adds demo fixtures without deleting existing records.

## Refresh Demo Data

Preview:

    npm --prefix backend run prisma:seed -- --refresh-demo --dry-run

Execute:

    npm --prefix backend run prisma:seed -- --refresh-demo --confirm

Replaces marked demo events and their dependent records.

## Rebuild Demo Database

WARNING: This operation deletes all existing events,
shifts, schedules, attendance records, notifications,
volunteer skills and coordinator-volunteer relationships.

Existing users, event categories and skills are preserved.

Back up your database before executing this operation.

Preview:

    npm --prefix backend run prisma:seed -- --rebuild-demo --dry-run

Execute:

    npm --prefix backend run prisma:seed -- --rebuild-demo --confirm

## Refresh QR Testing Data

QR check-in is available during the 60-minute window
before a shift starts.

Preview:

    npm --prefix backend run prisma:seed -- --refresh-qr --dry-run

Execute:

    npm --prefix backend run prisma:seed -- --refresh-qr --confirm

This replaces QR demo events and their dependent records.

## Demo Accounts

Coordinator:

    cvc.demo.coordinator1@example.com

Volunteer:

    cvc.demo.volunteer1@example.com

Default password for newly created demo accounts:

    123456

Existing account passwords are never overwritten.
Demo credentials are for local development only.

## Volunteer Testing Scenarios

| Account     | Intended scenario           |
| ----------- | --------------------------- |
| volunteer1  | Valid QR check-in           |
| volunteer2  | Schedule-only relationship  |
| volunteer3  | Direct-only relationship    |
| volunteer4  | No coordinator relationship |
| volunteer5  | Inactive volunteer          |
| volunteer6  | Unavailable volunteer       |
| volunteer9  | Unverified email            |
| volunteer10 | No skills                   |
| volunteer11 | Cancelled signup            |
| volunteer12 | Duplicate QR check-in       |
| volunteer13 | Schedule conflict           |
| volunteer14 | Cross-coordinator schedule  |
| volunteer15 | Future signup cancellation  |

Four additional accounts are reserved for [schedule planning](../../docs/schedule-planning.md).
Their emails use the names `tutor`, `returning`, `newcomer` and `helper` in place of
`volunteer<number>`. They have the same demo password rules and are excluded from ordinary fills.

Numbered account emails follow this format:

    cvc.demo.volunteer<number>@example.com

## Attendance Rules

- PRESENT is stored for simulated successful check-ins.
- PENDING is computed when no attendance record exists
  and the shift has not ended.
- ABSENT is computed when no attendance record exists
  and the shift has ended.
- Cancelled schedules do not receive attendance records.

## Verify Demo Data

From the backend directory:

    npx tsx prisma/check-seed.ts --fresh

Run immediately after rebuilding or refreshing demo data.

For general integrity verification:

    npx tsx prisma/check-seed.ts

## Safety Notes

- Never run demo seeds against production databases.
- Always review dry-run output before confirming deletion.
- Back up local data before destructive operations.
- Stop application processes before rebuilding data.
- QR fixtures are time-sensitive.
- Notifications are simulated database records.
- Seed verification does not replace manual or API testing.
- Fixture coverage depends on existing account eligibility.
