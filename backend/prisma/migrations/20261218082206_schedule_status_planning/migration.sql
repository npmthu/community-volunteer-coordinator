/*
  Warnings:

  - The `is_assigned` column is dropped after its values are backfilled:
    true -> CONFIRMED, false -> CANCELLED. `applied_at` = `created_at`.

*/
-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('PENDING', 'CONFIRMED', 'WAITLISTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ApplicationMode" AS ENUM ('INSTANT', 'REVIEW');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'SCHEDULE_UPDATE';

-- DropForeignKey
ALTER TABLE "schedules" DROP CONSTRAINT "schedules_shift_id_fkey";

-- DropForeignKey
ALTER TABLE "shifts" DROP CONSTRAINT "shifts_event_id_fkey";

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "application_mode" "ApplicationMode" NOT NULL DEFAULT 'INSTANT';

-- AlterTable
ALTER TABLE "schedules"
ADD COLUMN     "applied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "status" "ScheduleStatus" NOT NULL DEFAULT 'CONFIRMED';

-- Backfill existing schedules before dropping the legacy flag.
UPDATE "schedules"
SET "status" = CASE
      WHEN "is_assigned" THEN 'CONFIRMED'::"ScheduleStatus"
      ELSE 'CANCELLED'::"ScheduleStatus"
    END,
    "applied_at" = "created_at";

-- DropColumn
ALTER TABLE "schedules" DROP COLUMN "is_assigned";

-- CreateTable
CREATE TABLE "schedule_plan_runs" (
    "id" SERIAL NOT NULL,
    "event_id" INTEGER NOT NULL,
    "coordinator_id" INTEGER NOT NULL,
    "changes" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_plan_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "schedules_shift_id_status_idx" ON "schedules"("shift_id", "status");

-- CreateIndex
CREATE INDEX "schedules_volunteer_id_status_idx" ON "schedules"("volunteer_id", "status");

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("event_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("shift_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_plan_runs" ADD CONSTRAINT "schedule_plan_runs_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("event_id") ON DELETE RESTRICT ON UPDATE CASCADE;
