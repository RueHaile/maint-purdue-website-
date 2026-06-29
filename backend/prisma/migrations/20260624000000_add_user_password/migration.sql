-- AlterTable
ALTER TABLE "User" ADD COLUMN "password" TEXT NOT NULL DEFAULT '';

-- Drop the temporary default now that the column is backfilled
ALTER TABLE "User" ALTER COLUMN "password" DROP DEFAULT;
