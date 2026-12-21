"use client";

import { Check, Copy, ExternalLink, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { CertificateVerificationDto, ResolutionCertificateDto } from "@sidewalk/contracts";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";
import { formatDateTime } from "@/lib/format";
import { useAction } from "@/lib/use-action";

const RESULTS = {
  MATCH: { tone: "success", title: "Confirmed on Stellar Testnet" },
  MISMATCH: { tone: "error", title: "Does not match Stellar" },
  UNAVAILABLE: { tone: "warn", title: "Could not check right now" },
  NOT_ANCHORED: { tone: "info", title: "Not anchored" }
} as const;

export function CertificateCard({
  reference,
  items,
  isStaff
}: {
  reference: string;
  items: ResolutionCertificateDto[];
  isStaff: boolean;
}) {
  const [latest, ...earlier] = items;
  if (!latest) return null;
  return (
    <section aria-labelledby="certificate" className="border-2 border-ink p-6">
      <h2 id="certificate" className="eyebrow">
        Stellar Testnet certificate
      </h2>
      <p className="mt-3 max-w-xl text-[0.95rem]">
        A certificate publishes a fingerprint of a verification to the Stellar test network. It
        shows that Sidewalk’s publisher account recorded that fingerprint at that time. It does not
        prove on its own that the repair happened or that the photographs are truthful.
      </p>
      <Certificate reference={reference} certificate={latest} isStaff={isStaff} />
      {earlier.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer text-[0.9rem] font-semibold">
            Earlier certificates ({earlier.length})
          </summary>
          {earlier.map((c) => (
            <Certificate key={c.id} reference={reference} certificate={c} isStaff={isStaff} />
          ))}
        </details>
      )}
    </section>
  );
}

function Certificate({
  reference,
  certificate,
  isStaff
}: {
  reference: string;
  certificate: ResolutionCertificateDto;
  isStaff: boolean;
}) {
  const router = useRouter();
  const base = `/reports/${reference}/certificates/${certificate.id}`;
  const [result, setResult] = useState<CertificateVerificationDto | null>(null);
  const [copied, setCopied] = useState(false);
  const verify = useAction(
    useCallback(() => api<CertificateVerificationDto>(`${base}/verification`), [base])
  );
  const retry = useAction(
    useCallback(() => api<ResolutionCertificateDto>(`${base}/retry`, { method: "POST" }), [base])
  );
  const error = verify.error ?? retry.error;

  return (
    <div className="mt-4 border-t border-rule pt-4">
      {!certificate.current && (
        <p className="mb-3 text-[0.9rem] font-semibold">
          This certificate records an earlier verification. The report has changed since.
        </p>
      )}
      {certificate.status === "PENDING" && (
        <Alert title="Certificate pending">
          Sidewalk verified this resolution. The Stellar certificate is being submitted and is not
          confirmed yet.
        </Alert>
      )}
      {certificate.status === "FAILED" && (
        <Alert tone="warn" title="Anchoring failed">
          Sidewalk verification succeeded, but the certificate could not be recorded on Stellar.
          {isStaff && certificate.failureMessage ? ` ${certificate.failureMessage}` : ""}
        </Alert>
      )}
      <dl className="mt-3 space-y-3 text-[0.925rem]">
        <div>
          <dt className="text-muted">Verified in Sidewalk</dt>
          <dd>{formatDateTime(certificate.verifiedAt)}</dd>
        </div>
        <div>
          <dt className="text-muted">Certificate digest (SHA-256)</dt>
          <dd className="break-all font-mono text-[0.8125rem]">{certificate.digest}</dd>
          <dd className="mt-2">
            <Button
              variant="secondary"
              size="sm"
              icon={
                copied ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <Copy className="size-4" aria-hidden />
                )
              }
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(certificate.digest);
                } catch {
                  window.prompt("Copy the digest", certificate.digest);
                }
                setCopied(true);
                setTimeout(() => setCopied(false), 2500);
              }}
            >
              {copied ? "Digest copied" : "Copy digest"}
            </Button>
          </dd>
        </div>
        <div>
          <dt className="text-muted">Publisher account</dt>
          <dd className="break-all font-mono text-[0.8125rem]">{certificate.publisherPublicKey}</dd>
        </div>
        {certificate.transactionHash && certificate.explorerUrl && (
          <div>
            <dt className="text-muted">Transaction hash</dt>
            <dd className="break-all font-mono text-[0.8125rem]">{certificate.transactionHash}</dd>
            <dd className="mt-1">
              <a
                href={certificate.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline decoration-rule underline-offset-2 hover:decoration-ink"
              >
                Open in Stellar Expert <ExternalLink className="size-4" aria-hidden />
              </a>
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-4 flex flex-wrap gap-3">
        {certificate.status === "CONFIRMED" && (
          <Button
            size="sm"
            loading={verify.pending}
            onClick={async () => {
              setResult(null);
              setResult((await verify.run()) ?? null);
            }}
          >
            Verify on Stellar
          </Button>
        )}
        {certificate.status !== "CONFIRMED" && (
          <Button variant="secondary" size="sm" onClick={() => router.refresh()}>
            Refresh status
          </Button>
        )}
        {certificate.status !== "CONFIRMED" && isStaff && (
          <Button
            size="sm"
            loading={retry.pending}
            onClick={async () => {
              if (await retry.run()) router.refresh();
            }}
          >
            Retry anchoring
          </Button>
        )}
      </div>
      {error && (
        <Alert tone="error" className="mt-4">
          {error.message}
        </Alert>
      )}
      {result && (
        <Alert
          tone={RESULTS[result.result].tone}
          title={RESULTS[result.result].title}
          className="mt-4"
        >
          <p>{result.message}</p>
          {result.checks.length > 0 && (
            <ul className="mt-2 space-y-1">
              {result.checks.map((c) => (
                <li key={c.label} className="flex gap-2">
                  {c.passed ? (
                    <Check className="mt-0.5 size-4 shrink-0" aria-label="Passed" />
                  ) : (
                    <X className="mt-0.5 size-4 shrink-0" aria-label="Failed" />
                  )}
                  {c.label}
                </li>
              ))}
            </ul>
          )}
        </Alert>
      )}
    </div>
  );
}
