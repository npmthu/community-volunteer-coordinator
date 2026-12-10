/*
  Warnings:

  - The primary key for the `attendances` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `attendances` table. All the data in the column will be lost.
  - You are about to drop the column `recorded_at` on the `attendances` table. All the data in the column will be lost.
  - You are about to drop the column `shift_assignment_id` on the `attendances` table. All the data in the column will be lost.
  - The primary key for the `events` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `events` table. All the data in the column will be lost.
  - You are about to alter the column `title` on the `events` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(150)`.
  - The primary key for the `shifts` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `ends_at` on the `shifts` table. All the data in the column will be lost.
  - You are about to drop the column `id` on the `shifts` table. All the data in the column will be lost.
  - You are about to drop the column `starts_at` on the `shifts` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `shifts` table. All the data in the column will be lost.
  - The primary key for the `users` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `users` table. All the data in the column will be lost.
  - You are about to alter the column `email` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(254)`.
  - You are about to alter the column `password_hash` on the `users` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to drop the `shift_assignments` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[qr_token]` on the table `shifts` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `shift_id` to the `attendances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `volunteer_id` to the `attendances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `address` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `category_id` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `end_date` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `location` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `start_date` to the `events` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `coordinator_id` on the `events` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Added the required column `end_time` to the `shifts` table without a default value. This is not possible if the table is not empty.
  - Added the required column `quota` to the `shifts` table without a default value. This is not possible if the table is not empty.
  - Added the required column `shift_date` to the `shifts` table without a default value. This is not possible if the table is not empty.
  - Added the required column `shift_name` to the `shifts` table without a default value. This is not possible if the table is not empty.
  - Added the required column `start_time` to the `shifts` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `event_id` on the `shifts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Added the required column `full_name` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "UserGender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- AlterEnum
ALTER TYPE "AttendanceStatus" ADD VALUE 'PENDING';

-- DropForeignKey
ALTER TABLE "attendances" DROP CONSTRAINT "attendances_shift_assignment_id_fkey";

-- DropForeignKey
ALTER TABLE "events" DROP CONSTRAINT "events_coordinator_id_fkey";

-- DropForeignKey
ALTER TABLE "shift_assignments" DROP CONSTRAINT "shift_assignments_shift_id_fkey";

-- DropForeignKey
ALTER TABLE "shift_assignments" DROP CONSTRAINT "shift_assignments_user_id_fkey";

-- DropForeignKey
ALTER TABLE "shifts" DROP CONSTRAINT "shifts_event_id_fkey";

-- DropIndex
DROP INDEX "attendances_shift_assignment_id_key";

-- DropIndex
DROP INDEX "shifts_event_id_starts_at_idx";

-- AlterTable
ALTER TABLE "attendances" DROP CONSTRAINT "attendances_pkey",
DROP COLUMN "id",
DROP COLUMN "recorded_at",
DROP COLUMN "shift_assignment_id",
ADD COLUMN     "checkin_time" TIMESTAMP(3),
ADD COLUMN     "shift_id" INTEGER NOT NULL,
ADD COLUMN     "volunteer_id" INTEGER NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'PENDING',
ADD CONSTRAINT "attendances_pkey" PRIMARY KEY ("volunteer_id", "shift_id");

-- AlterTable
ALTER TABLE "events" DROP CONSTRAINT "events_pkey",
DROP COLUMN "id",
ADD COLUMN     "address" VARCHAR(255) NOT NULL,
ADD COLUMN     "category_id" INTEGER NOT NULL,
ADD COLUMN     "end_date" DATE NOT NULL,
ADD COLUMN     "event_id" SERIAL NOT NULL,
ADD COLUMN     "location" VARCHAR(150) NOT NULL,
ADD COLUMN     "start_date" DATE NOT NULL,
ALTER COLUMN "title" SET DATA TYPE VARCHAR(150),
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "description" DROP DEFAULT,
DROP COLUMN "coordinator_id",
ADD COLUMN     "coordinator_id" INTEGER NOT NULL,
ADD CONSTRAINT "events_pkey" PRIMARY KEY ("event_id");

-- AlterTable
ALTER TABLE "shifts" DROP CONSTRAINT "shifts_pkey",
DROP COLUMN "ends_at",
DROP COLUMN "id",
DROP COLUMN "starts_at",
DROP COLUMN "status",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "end_time" TIME NOT NULL,
ADD COLUMN     "exp_required" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "qr_expires_at" TIMESTAMP(3),
ADD COLUMN     "qr_token" VARCHAR(255),
ADD COLUMN     "quota" INTEGER NOT NULL,
ADD COLUMN     "shift_date" DATE NOT NULL,
ADD COLUMN     "shift_id" SERIAL NOT NULL,
ADD COLUMN     "shift_name" VARCHAR(100) NOT NULL,
ADD COLUMN     "start_time" TIME NOT NULL,
DROP COLUMN "event_id",
ADD COLUMN     "event_id" INTEGER NOT NULL,
ADD CONSTRAINT "shifts_pkey" PRIMARY KEY ("shift_id");

-- AlterTable
ALTER TABLE "users" DROP CONSTRAINT "users_pkey",
DROP COLUMN "id",
DROP COLUMN "name",
ADD COLUMN     "date_of_birth" DATE,
ADD COLUMN     "full_name" VARCHAR(100) NOT NULL,
ADD COLUMN     "gender" "UserGender",
ADD COLUMN     "is_available" BOOLEAN,
ADD COLUMN     "joined_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "location" VARCHAR(150),
ADD COLUMN     "phone" VARCHAR(20),
ADD COLUMN     "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "user_id" SERIAL NOT NULL,
ALTER COLUMN "email" SET DATA TYPE VARCHAR(254),
ALTER COLUMN "role" DROP DEFAULT,
ALTER COLUMN "password_hash" SET DATA TYPE VARCHAR(255),
ADD CONSTRAINT "users_pkey" PRIMARY KEY ("user_id");

-- DropTable
DROP TABLE "shift_assignments";

-- DropEnum
DROP TYPE "ShiftStatus";

-- CreateTable
CREATE TABLE "skills" (
    "skill_id" SERIAL NOT NULL,
    "skill_name" VARCHAR(100) NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("skill_id")
);

-- CreateTable
CREATE TABLE "volunteer_skills" (
    "volunteer_id" INTEGER NOT NULL,
    "skill_id" INTEGER NOT NULL,

    CONSTRAINT "volunteer_skills_pkey" PRIMARY KEY ("volunteer_id","skill_id")
);

-- CreateTable
CREATE TABLE "event_categories" (
    "category_id" SERIAL NOT NULL,
    "category_name" VARCHAR(100) NOT NULL,

    CONSTRAINT "event_categories_pkey" PRIMARY KEY ("category_id")
);

-- CreateTable
CREATE TABLE "shift_skills_required" (
    "shift_id" INTEGER NOT NULL,
    "skill_id" INTEGER NOT NULL,

    CONSTRAINT "shift_skills_required_pkey" PRIMARY KEY ("shift_id","skill_id")
);

-- CreateTable
CREATE TABLE "schedules" (
    "volunteer_id" INTEGER NOT NULL,
    "shift_id" INTEGER NOT NULL,
    "is_assigned" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "schedules_pkey" PRIMARY KEY ("volunteer_id","shift_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "skills_skill_name_key" ON "skills"("skill_name");

-- CreateIndex
CREATE UNIQUE INDEX "event_categories_category_name_key" ON "event_categories"("category_name");

-- CreateIndex
CREATE INDEX "events_coordinator_id_idx" ON "events"("coordinator_id");

-- CreateIndex
CREATE INDEX "events_category_id_idx" ON "events"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "shifts_qr_token_key" ON "shifts"("qr_token");

-- CreateIndex
CREATE INDEX "shifts_event_id_shift_date_idx" ON "shifts"("event_id", "shift_date");

-- AddForeignKey
ALTER TABLE "volunteer_skills" ADD CONSTRAINT "volunteer_skills_volunteer_id_fkey" FOREIGN KEY ("volunteer_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteer_skills" ADD CONSTRAINT "volunteer_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("skill_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "event_categories"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("event_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_skills_required" ADD CONSTRAINT "shift_skills_required_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("shift_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_skills_required" ADD CONSTRAINT "shift_skills_required_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("skill_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_volunteer_id_fkey" FOREIGN KEY ("volunteer_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("shift_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_volunteer_id_shift_id_fkey" FOREIGN KEY ("volunteer_id", "shift_id") REFERENCES "schedules"("volunteer_id", "shift_id") ON DELETE CASCADE ON UPDATE CASCADE;
