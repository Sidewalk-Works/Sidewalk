import { createHash } from "node:crypto";

export const CERTIFICATE_SCHEMA = "sidewalk.resolution-certificate/v1";
export const CERTIFICATE_DATA_KEY = "sidewalk.cert.v1";

export interface CertificateFacts {
  reportReference: string;
  eventId: string;
  verifiedAt: Date;
  evidenceSha256: string[];
}

/**
 * The exact text that gets hashed. Property order is fixed by this literal and the evidence hashes are sorted,
 * so the same facts always give the same bytes. Nothing here identifies a person or a place: add no field that
 * does, because the digest of this text is published permanently.
 */
export function canonicalPayload(facts: CertificateFacts): string {
  return JSON.stringify({
    schema: CERTIFICATE_SCHEMA,
    network: "testnet",
    reportReference: facts.reportReference,
    eventId: facts.eventId,
    verifiedAt: facts.verifiedAt.toISOString(),
    evidenceSha256: [...facts.evidenceSha256].sort()
  });
}

export const sha256Hex = (text: string): string =>
  createHash("sha256").update(text, "utf8").digest("hex");
