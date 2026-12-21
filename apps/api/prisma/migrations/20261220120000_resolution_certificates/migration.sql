-- Stellar resolution certificates: one record per RESOLUTION_VERIFIED event.
CREATE TYPE "CertificateStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED');

CREATE TABLE "ResolutionCertificate" (
    "id" UUID NOT NULL,
    "reportId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "network" TEXT NOT NULL,
    "publisherPublicKey" TEXT NOT NULL,
    "dataKey" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "status" "CertificateStatus" NOT NULL DEFAULT 'PENDING',
    "transactionHash" TEXT,
    "signedXdr" TEXT,
    "validUntil" TIMESTAMP(3),
    "lockedUntil" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResolutionCertificate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ResolutionCertificate_eventId_key" ON "ResolutionCertificate"("eventId");
CREATE UNIQUE INDEX "ResolutionCertificate_transactionHash_key" ON "ResolutionCertificate"("transactionHash");
CREATE INDEX "ResolutionCertificate_reportId_createdAt_idx" ON "ResolutionCertificate"("reportId", "createdAt");

ALTER TABLE "ResolutionCertificate" ADD CONSTRAINT "ResolutionCertificate_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResolutionCertificate" ADD CONSTRAINT "ResolutionCertificate_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "ActivityEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
