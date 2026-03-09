ALTER TYPE "VendorStatus" ADD VALUE 'REJECTED';

ALTER TABLE "vendors"
ADD COLUMN "rejection_reason" TEXT,
ADD COLUMN "reapply_available_at" TIMESTAMP(3);
