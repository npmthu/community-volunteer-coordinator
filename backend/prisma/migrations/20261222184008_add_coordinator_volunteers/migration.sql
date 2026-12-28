BEGIN;

-- CreateTable
CREATE TABLE "coordinator_volunteers" (
    "coordinator_id" INTEGER NOT NULL,
    "volunteer_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coordinator_volunteers_pkey" PRIMARY KEY ("coordinator_id","volunteer_id")
);

-- CreateIndex
CREATE INDEX "coordinator_volunteers_volunteer_id_idx" ON "coordinator_volunteers"("volunteer_id");

-- AddForeignKey
ALTER TABLE "coordinator_volunteers" ADD CONSTRAINT "coordinator_volunteers_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coordinator_volunteers" ADD CONSTRAINT "coordinator_volunteers_volunteer_id_fkey" FOREIGN KEY ("volunteer_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
