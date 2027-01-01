import 'dotenv/config';
import { strict as assert } from 'node:assert';
import { AttendanceStatus, UserRole } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';
import { overlaps, shiftStartInstant, shiftEndInstant } from '../src/modules/shifts/shifts.time.js';
import { resolveAttendanceStatus } from '../src/modules/attendance/attendance.status.js';
import {
  QR_ALLOWED_EVENT_STATUSES,
  QR_TOKEN_LENGTH,
} from '../src/modules/attendance/qr/qr.constants.js';
import { getQRTimeWindow } from '../src/modules/attendance/qr/qr.time.js';
import { PLANNING_KEY } from './seed-planning.js';
import { DEMO_MARKER_PREFIX, demoMarker } from './seed-events.js';
import { loadDemoUsers } from './seed-users.js';

function increment(counts: Record<string, number>, key: string) {
  counts[key] = (counts[key] ?? 0) + 1;
}

async function main(): Promise<void> {
  const now = new Date();
  const fresh = process.argv.includes('--fresh');

  await prisma.$transaction(
    async (tx) => {
      const users = await loadDemoUsers(tx);

      const counts = {
        users: await tx.user.count(),
        event_categories: await tx.eventCategory.count(),
        skills: await tx.skill.count(),
        events: await tx.event.count(),
        shifts: await tx.shift.count(),
        volunteer_skills: await tx.volunteerSkill.count(),
        shift_skills_required: await tx.shiftSkillRequired.count(),
        schedules: await tx.schedule.count(),
        attendances: await tx.attendance.count(),
        notifications: await tx.notification.count(),
        notification_recipients: await tx.notificationRecipient.count(),
        coordinator_volunteers: await tx.coordinatorVolunteer.count(),
      };

      console.log('Database totals:');
      console.table(counts);

      console.log('Demo accounts:');
      console.table({
        coordinators: users.coordinators.length,
        volunteers: users.volunteers.length,
      });

      const events = await tx.event.findMany({
        where: {
          description: { startsWith: DEMO_MARKER_PREFIX },
        },
        include: {
          coordinator: { select: { role: true } },
          shifts: {
            include: {
              schedules: {
                include: {
                  attendance: true,
                  volunteer: { select: { role: true } },
                },
              },
            },
          },
          notifications: {
            include: { recipients: true },
          },
        },
      });

      assert.ok(events.length > 0, 'No demo events found');

      const eventStatuses: Record<string, number> = {};
      const attendanceStatuses: Record<string, number> = {};
      const qrStatuses: Record<string, number> = {};
      const deliveryStatuses: Record<string, number> = {};
      const notificationTypes: Record<string, number> = {};
      const readStatuses: Record<string, number> = {};
      const volunteerStatuses: Record<string, number> = {};

      const capacity = {
        empty: 0,
        available: 0,
        one_slot_left: 0,
        full: 0,
      };

      let cancelledSchedules = 0;
      let waitlistedSchedules = 0;
      let attendanceRecords = 0;

      const shiftIds = new Set<number>();
      const assignedVolunteerIds = new Set<number>();

      for (const volunteer of users.volunteers) {
        increment(volunteerStatuses, `${volunteer.status}/${String(volunteer.isAvailable)}`);
      }

      for (const event of events) {
        increment(eventStatuses, event.status);

        assert.equal(event.coordinator.role, UserRole.COORDINATOR);
        assert.ok(event.startDate <= event.endDate);

        for (const shift of event.shifts) {
          shiftIds.add(shift.id);

          assert.ok(shift.quota > 0);
          assert.ok(shift.shiftDate >= event.startDate);
          assert.ok(shift.shiftDate <= event.endDate);
          assert.ok(shiftStartInstant(shift) < shiftEndInstant(shift));

          const active = shift.schedules.filter((schedule) => schedule.isAssigned);

          assert.ok(active.length <= shift.quota, `Quota exceeded: shift ${shift.id}`);

          const remaining = shift.quota - active.length;

          if (active.length === 0) capacity.empty++;
          if (remaining > 0) capacity.available++;
          if (remaining === 1) capacity.one_slot_left++;
          if (remaining === 0) capacity.full++;

          const window = getQRTimeWindow(shift);

          if (shift.qrToken !== null) {
            assert.equal(shift.qrToken.length, QR_TOKEN_LENGTH);
            assert.match(shift.qrToken, /^[0-9a-f]+$/);
            assert.equal(shift.qrExpiresAt?.getTime(), window.expiresAt.getTime());
          } else {
            assert.equal(shift.qrExpiresAt, null);
          }

          if (event.description?.startsWith(`${DEMO_MARKER_PREFIX}QR-`)) {
            const status = !QR_ALLOWED_EVENT_STATUSES.has(event.status)
              ? 'UNAVAILABLE'
              : now >= window.expiresAt
                ? 'EXPIRED'
                : now < window.opensAt
                  ? 'NOT_AVAILABLE'
                  : shift.qrToken
                    ? 'ACTIVE'
                    : 'AVAILABLE';

            increment(qrStatuses, status);
          }

          for (const schedule of shift.schedules) {
            assert.equal(schedule.volunteer.role, UserRole.VOLUNTEER);

            if (!schedule.isAssigned) {
              if (schedule.waitlistedAt) waitlistedSchedules++;
              else cancelledSchedules++;
              assert.equal(schedule.attendance, null, 'Unassigned fixture has attendance');

              continue;
            }

            assert.equal(schedule.waitlistedAt, null, 'Assigned fixture is still waitlisted');
            assignedVolunteerIds.add(schedule.volunteerId);

            const attendance = schedule.attendance;

            if (attendance) {
              attendanceRecords++;

              assert.equal(attendance.status, AttendanceStatus.PRESENT);
              assert.ok(shift.qrToken);
              assert.ok(attendance.checkinTime);
              assert.ok(attendance.checkinTime >= window.opensAt);
              assert.ok(attendance.checkinTime < window.expiresAt);
              assert.ok(attendance.checkinTime <= now);
            }

            increment(attendanceStatuses, resolveAttendanceStatus(attendance?.status, shift, now));
          }
        }

        for (const notification of event.notifications) {
          increment(notificationTypes, notification.type ?? 'SYSTEM');

          for (const recipient of notification.recipients) {
            increment(deliveryStatuses, recipient.deliveryStatus ?? 'NONE');

            increment(readStatuses, recipient.readAt ? 'READ' : 'UNREAD');

            if (recipient.deliveryStatus === 'SENT') {
              assert.ok(recipient.sentAt);
            }

            if (recipient.deliveryStatus === 'FAILED') {
              assert.ok(recipient.failureReason);
            }
          }
        }
      }

      const schedules = await tx.schedule.findMany({
        where: {
          isAssigned: true,
          volunteerId: { in: [...assignedVolunteerIds] },
        },
        include: { shift: true },
      });

      const byVolunteer = new Map<number, typeof schedules>();

      for (const schedule of schedules) {
        const records = byVolunteer.get(schedule.volunteerId) ?? [];
        records.push(schedule);
        byVolunteer.set(schedule.volunteerId, records);
      }

      for (const [volunteerId, records] of byVolunteer) {
        for (let i = 0; i < records.length; i++) {
          for (let j = i + 1; j < records.length; j++) {
            const a = records[i]!;
            const b = records[j]!;

            if (!shiftIds.has(a.shiftId) && !shiftIds.has(b.shiftId)) {
              continue;
            }

            assert.ok(
              !overlaps(a.shift, b.shift),
              `Schedule conflict: volunteer ${volunteerId}, shifts ${a.shiftId}/${b.shiftId}`,
            );
          }
        }
      }

      console.log('Event status coverage:');
      console.table(eventStatuses);

      console.log('Volunteer status and availability:');
      console.table(volunteerStatuses);

      console.log('Shift capacity coverage:');
      console.table(capacity);

      console.log('QR status coverage:');
      console.table(qrStatuses);

      console.log('Computed attendance status coverage:');
      console.table(attendanceStatuses);

      console.log('Notification type coverage:');
      console.table(notificationTypes);

      console.log('Notification delivery coverage:');
      console.table(deliveryStatuses);

      console.log('Notification read coverage:');
      console.table(readStatuses);

      console.table({
        demo_events: events.length,
        demo_shifts: shiftIds.size,
        cancelled_schedules: cancelledSchedules,
        waitlisted_schedules: waitlistedSchedules,
        stored_attendance_records: attendanceRecords,
      });

      if (fresh) {
        for (const status of ['DRAFT', 'UPCOMING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']) {
          assert.ok(eventStatuses[status], `Missing event status: ${status}`);
        }

        for (const status of ['PENDING', 'PRESENT', 'ABSENT']) {
          assert.ok(attendanceStatuses[status], `Missing attendance status: ${status}`);
        }

        for (const status of ['AVAILABLE', 'ACTIVE', 'EXPIRED', 'NOT_AVAILABLE', 'UNAVAILABLE']) {
          assert.ok(qrStatuses[status], `Missing QR status: ${status}`);
        }

        for (const status of ['SENT', 'FAILED', 'PENDING', 'NONE']) {
          assert.ok(deliveryStatuses[status], `Missing delivery status: ${status}`);
        }

        assert.ok(capacity.empty, 'Missing empty shift');
        assert.ok(capacity.full, 'Missing full shift');
        assert.ok(capacity.one_slot_left, 'Missing one-slot-left shift');
        assert.ok(cancelledSchedules, 'Missing cancelled schedule');
        const demo = events.find((event) =>
          event.description?.startsWith(demoMarker(PLANNING_KEY)),
        );
        assert.equal(demo?.status, 'UPCOMING');
        assert.equal(demo?.shifts.length, 2);
        for (const shift of demo?.shifts ?? []) {
          assert.equal(shift.schedules.filter((row) => row.waitlistedAt).length, 3);
          assert.equal(
            shift.schedules.filter((row) => row.isAssigned).length,
            shift.expRequired ? 1 : 0,
          );
        }

        console.log('Fresh fixture coverage: PASS');
      }

      console.log('Seed integrity verification: PASS');
    },
    { timeout: 120000 },
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed verification failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
