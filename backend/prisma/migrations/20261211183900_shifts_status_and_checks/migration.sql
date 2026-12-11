-- AlterEnum
ALTER TYPE "ShiftStatus" ADD VALUE 'CLOSED';

-- DropForeignKey
ALTER TABLE "attendances" DROP CONSTRAINT "attendances_shift_assignment_id_fkey";

-- DropForeignKey
ALTER TABLE "shift_assignments" DROP CONSTRAINT "shift_assignments_shift_id_fkey";

-- DropForeignKey
ALTER TABLE "shift_assignments" DROP CONSTRAINT "shift_assignments_user_id_fkey";

-- DropIndex
DROP INDEX "attendances_shift_assignment_id_key";

-- DropIndex
DROP INDEX "shifts_event_id_starts_at_idx";

-- AlterTable
ALTER TABLE "attendances"
  DROP CONSTRAINT "attendances_pkey",
  DROP COLUMN "id",
  DROP COLUMN "shift_assignment_id",
  ADD COLUMN "shift_id" TEXT NOT NULL,
  ADD COLUMN "volunteer_id" TEXT NOT NULL,
  ADD CONSTRAINT "attendances_pkey" PRIMARY KEY ("volunteer_id", "shift_id");

-- AlterTable
ALTER TABLE "events"
  ADD COLUMN "end_date" DATE NOT NULL,
  ADD COLUMN "start_date" DATE NOT NULL;

-- AlterTable
ALTER TABLE "shifts"
  DROP COLUMN "ends_at",
  DROP COLUMN "starts_at",
  ADD COLUMN "description" TEXT,
  ADD COLUMN "end_time" TIME(0) NOT NULL,
  ADD COLUMN "exp_required" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "name" TEXT NOT NULL,
  ADD COLUMN "qr_expires_at" TIMESTAMP(3),
  ADD COLUMN "qr_token" TEXT,
  ADD COLUMN "quota" INTEGER NOT NULL,
  ADD COLUMN "shift_date" DATE NOT NULL,
  ADD COLUMN "start_time" TIME(0) NOT NULL;

-- DropTable
DROP TABLE "shift_assignments";

-- CreateTable
CREATE TABLE "schedules" (
  "volunteer_id" TEXT NOT NULL,
  "shift_id" TEXT NOT NULL,
  "is_assigned" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "schedules_pkey" PRIMARY KEY ("volunteer_id", "shift_id")
);

-- CreateIndex
CREATE INDEX "schedules_shift_id_idx" ON "schedules"("shift_id");

-- CreateIndex
CREATE UNIQUE INDEX "shifts_qr_token_key" ON "shifts"("qr_token");

-- CreateIndex
CREATE INDEX "shifts_event_id_idx" ON "shifts"("event_id");

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_volunteer_id_fkey" FOREIGN KEY ("volunteer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_volunteer_id_shift_id_fkey" FOREIGN KEY ("volunteer_id", "shift_id") REFERENCES "schedules"("volunteer_id", "shift_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shifts" ADD CONSTRAINT "chk_shifts_quota_positive" CHECK ("quota" > 0);
ALTER TABLE "shifts" ADD CONSTRAINT "chk_shifts_time_order" CHECK ("end_time" > "start_time");
