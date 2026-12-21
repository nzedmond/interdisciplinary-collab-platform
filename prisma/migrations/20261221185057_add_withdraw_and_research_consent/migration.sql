-- AlterEnum
ALTER TYPE "ApplicationStatus" ADD VALUE 'WITHDRAWN';

-- AlterTable
ALTER TABLE "PendingSignup" ADD COLUMN     "researchConsent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "researchConsentAt" TIMESTAMP(3),
ADD COLUMN     "researchConsentVersion" TEXT;
