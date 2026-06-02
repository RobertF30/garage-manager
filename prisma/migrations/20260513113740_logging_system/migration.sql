/*
  Warnings:

  - A unique constraint covering the columns `[userId]` on the table `SuspiciousUser` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "SuspiciousUser_userId_key" ON "SuspiciousUser"("userId");
