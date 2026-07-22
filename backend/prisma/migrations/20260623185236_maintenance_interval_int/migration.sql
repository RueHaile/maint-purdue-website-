/*
  Warnings:

  - The `maintenanceInterval` column on the `Configuration` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Configuration" DROP COLUMN "maintenanceInterval",
ADD COLUMN     "maintenanceInterval" INTEGER;
