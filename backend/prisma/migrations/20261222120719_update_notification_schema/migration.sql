BEGIN;

-- Rename recipient column without losing existing data
ALTER TABLE "notification_recipients"
RENAME COLUMN "volunteer_id" TO "recipient_id";

-- Rename existing foreign key constraint
ALTER TABLE "notification_recipients"
RENAME CONSTRAINT "notification_recipients_volunteer_id_fkey"
TO "notification_recipients_recipient_id_fkey";

-- Rename existing index
ALTER INDEX "notification_recipients_volunteer_id_idx"
RENAME TO "notification_recipients_recipient_id_idx";

-- Support in-app notifications and read tracking
ALTER TABLE "notification_recipients"
ADD COLUMN "read_at" TIMESTAMP(3),
ALTER COLUMN "delivery_status" DROP NOT NULL,
ALTER COLUMN "delivery_status" DROP DEFAULT;

-- Support system-generated notifications
ALTER TABLE "notifications"
ALTER COLUMN "coordinator_id" DROP NOT NULL,
ALTER COLUMN "type" DROP NOT NULL;

COMMIT;
