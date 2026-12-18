-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('BEFORE_EVENT', 'THANK_YOU');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "notifications" (
    "notification_id" SERIAL NOT NULL,
    "coordinator_id" INTEGER NOT NULL,
    "event_id" INTEGER NOT NULL,
    "subject" VARCHAR(150) NOT NULL,
    "message" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("notification_id")
);

-- CreateTable
CREATE TABLE "notification_recipients" (
    "notification_id" INTEGER NOT NULL,
    "volunteer_id" INTEGER NOT NULL,
    "delivery_status" "DeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "sent_at" TIMESTAMP(3),
    "failure_reason" TEXT,

    CONSTRAINT "notification_recipients_pkey" PRIMARY KEY ("notification_id","volunteer_id")
);

-- CreateIndex
CREATE INDEX "notifications_coordinator_id_idx" ON "notifications"("coordinator_id");

-- CreateIndex
CREATE INDEX "notifications_event_id_idx" ON "notifications"("event_id");

-- CreateIndex
CREATE INDEX "notification_recipients_volunteer_id_idx" ON "notification_recipients"("volunteer_id");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("event_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("notification_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_volunteer_id_fkey" FOREIGN KEY ("volunteer_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
