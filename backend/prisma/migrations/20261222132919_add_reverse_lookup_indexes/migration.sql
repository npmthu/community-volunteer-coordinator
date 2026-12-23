BEGIN;

-- Create reverse lookup indexes
CREATE INDEX "schedules_shift_id_idx"
ON "schedules"("shift_id");

CREATE INDEX "shift_skills_required_skill_id_idx"
ON "shift_skills_required"("skill_id");

CREATE INDEX "volunteer_skills_skill_id_idx"
ON "volunteer_skills"("skill_id");

-- Replace coordinator index with composite index
CREATE INDEX "events_coordinator_id_start_date_idx"
ON "events"("coordinator_id", "start_date");

DROP INDEX "events_coordinator_id_idx";

-- Enforce lowercase email
ALTER TABLE "users"
ADD CONSTRAINT "users_email_lowercase_check"
CHECK ("email" = LOWER("email"));

-- Enforce valid shift time range
ALTER TABLE "shifts"
ADD CONSTRAINT "shifts_time_range_check"
CHECK ("end_time" > "start_time");

-- Enforce valid event date range
ALTER TABLE "events"
ADD CONSTRAINT "events_date_range_check"
CHECK ("end_date" >= "start_date");

COMMIT;
