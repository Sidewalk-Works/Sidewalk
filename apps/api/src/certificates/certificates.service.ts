import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  BASE_FEE,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  type Transaction
} from "@stellar/stellar-sdk";
import type {
  CertificateVerificationDto,
  ReportCertificatesDto,
  ResolutionCertificateDto
} from "@sidewalk/contracts";
import { AuditService } from "../audit/audit.service";
import { AppError } from "../common/app-error";
import { type AuthUser, assertVerifiedEmail, isStaff } from "../common/auth-types";
import { APP_ENV, type AppEnv } from "../config/env";
import { Prisma, type ResolutionCertificate } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  CERTIFICATE_DATA_KEY,
  canonicalPayload,
  sha256Hex,
  type CertificateFacts
} from "./certificate-payload";
import { STELLAR_GATEWAY, type StellarGateway } from "./stellar.gateway";

/** How long a submitted transaction stays eligible for the ledger. */
const VALIDITY_SECONDS = 60;
/** Extra wait after expiry before concluding that a transaction can never appear in history. */
const EXPIRY_MARGIN_MS = 30_000;
const LEASE_MS = 120_000;

const explorerUrl = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

/** Horizon's machine-readable reason for refusing a transaction, e.g. tx_bad_seq. Safe to show and log. */
function rejectionCode(e: unknown): string | undefined {
  const data = (e as { response?: { status?: number; data?: unknown } }).response;
  if (data?.status !== 400) return undefined;
  const codes = (data.data as { extras?: { result_codes?: { transaction?: unknown } } })?.extras
    ?.result_codes;
  return typeof codes?.transaction === "string" ? codes.transaction : "rejected";
}

@Injectable()
export class CertificatesService {
  private readonly logger = new Logger(CertificatesService.name);
  private readonly signer: Keypair | null;
  /** One publisher account has one sequence number, so this process submits one transaction at a time. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(APP_ENV) private readonly env: AppEnv,
    @Inject(STELLAR_GATEWAY) private readonly stellar: StellarGateway
  ) {
    this.signer =
      env.STELLAR_CERTIFICATES_ENABLED && env.STELLAR_SECRET_KEY
        ? Keypair.fromSecret(env.STELLAR_SECRET_KEY)
        : null;
  }

  /** Records the certificate inside the verification's own transaction. Returns null when the feature is off. */
  async createPending(
    tx: Prisma.TransactionClient,
    facts: CertificateFacts & { reportId: string }
  ): Promise<string | null> {
    if (!this.signer) return null;
    const payload = canonicalPayload(facts);
    const row = await tx.resolutionCertificate.create({
      data: {
        reportId: facts.reportId,
        eventId: facts.eventId,
        network: this.env.STELLAR_NETWORK,
        publisherPublicKey: this.signer.publicKey(),
        dataKey: CERTIFICATE_DATA_KEY,
        payload,
        digest: sha256Hex(payload)
      }
    });
    return row.id;
  }

  /**
   * Submits a committed certificate and waits up to `waitMs` for the outcome; a slower submission carries on
   * in the background. Never throws: a Stellar problem must not fail the verification that already happened.
   */
  async anchor(id: string, waitMs = 15_000): Promise<void> {
    const work = this.queue
      .then(() => this.submit(id))
      .catch((e: unknown) =>
        this.logger.error(`Certificate ${id} was not processed: ${(e as Error).name}`)
      );
    this.queue = work;
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([
      work,
      new Promise<void>((resolve) => (timer = setTimeout(resolve, waitMs)))
    ]);
    clearTimeout(timer);
  }

  private async submit(id: string): Promise<void> {
    const signer = this.signer;
    if (!signer) return;
    const now = new Date();
    // The lease stops a second request (or a second API instance) from submitting the same certificate.
    const leased = await this.prisma.resolutionCertificate.updateMany({
      where: {
        id,
        status: { not: "CONFIRMED" },
        OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }]
      },
      data: { lockedUntil: new Date(now.getTime() + LEASE_MS), attempts: { increment: 1 } }
    });
    if (leased.count === 0) return;

    let sent = false;
    try {
      let record = await this.prisma.resolutionCertificate.findUniqueOrThrow({ where: { id } });
      // A stored hash means an earlier attempt may be on the ledger, so a failure now does not show it is not.
      sent = record.transactionHash !== null;
      if ((await this.stellar.networkPassphrase()) !== Networks.TESTNET) {
        await this.fail(id, "The configured Stellar server is not Testnet.");
        return;
      }

      // An earlier attempt may have reached the ledger without us hearing back. Look before sending again.
      let pending: Transaction | null = null;
      if (record.transactionHash) {
        const found = await this.stellar.getTransaction(record.transactionHash);
        if (found?.successful) return await this.confirm(id);
        const stillValid =
          record.validUntil && record.validUntil.getTime() + EXPIRY_MARGIN_MS > Date.now();
        if (!found && stillValid && record.signedXdr) {
          pending = TransactionBuilder.fromXDR(record.signedXdr, Networks.TESTNET) as Transaction;
        } else if (found || !stillValid) sent = false; // It failed, or expired without being applied.
      }

      for (let attempt = 1; ; attempt++) {
        if (!pending) {
          pending = await this.build(record, signer);
          record = await this.prisma.resolutionCertificate.update({
            where: { id },
            data: {
              publisherPublicKey: signer.publicKey(),
              transactionHash: Buffer.from(pending.hash()).toString("hex"),
              signedXdr: pending.toXDR(),
              validUntil: new Date(Number(pending.timeBounds!.maxTime) * 1000)
            }
          });
        }
        try {
          sent = true;
          await this.stellar.submit(pending);
          return await this.confirm(id);
        } catch (e) {
          const code = rejectionCode(e);
          // Something else used the sequence number first. Stellar refused this one, so a new one is safe.
          if (code !== "tx_bad_seq" || attempt >= 3) throw e;
          const hash = record.transactionHash!;
          if ((await this.stellar.getTransaction(hash))?.successful) return await this.confirm(id);
          pending = null;
          sent = false;
        }
      }
    } catch (e) {
      const code = rejectionCode(e);
      this.logger.warn(`Certificate ${id} not confirmed: ${code ?? (e as Error).name}`);
      if (code) await this.fail(id, `Stellar rejected the transaction (${code}).`);
      else if (sent)
        // No answer either way: it may still be applied, so keep the hash and do not call it failed.
        await this.release(id, {
          status: "PENDING",
          lastError: "Stellar has not yet confirmed the submission."
        });
      else await this.release(id, { status: "FAILED", lastError: "Stellar could not be reached." });
    }
  }

  private async build(record: ResolutionCertificate, signer: Keypair): Promise<Transaction> {
    const account = await this.stellar.loadAccount(signer.publicKey());
    const tx = new TransactionBuilder(account, {
      fee: String(Number(BASE_FEE) * 10),
      networkPassphrase: Networks.TESTNET
    })
      .addOperation(
        Operation.manageData({ name: record.dataKey, value: Buffer.from(record.digest, "hex") })
      )
      .setTimeout(VALIDITY_SECONDS)
      .build();
    tx.sign(signer);
    return tx;
  }

  private confirm(id: string): Promise<void> {
    return this.release(id, {
      status: "CONFIRMED",
      confirmedAt: new Date(),
      signedXdr: null,
      lastError: null
    });
  }

  private fail(id: string, lastError: string): Promise<void> {
    return this.release(id, {
      status: "FAILED",
      lastError,
      transactionHash: null,
      signedXdr: null,
      validUntil: null
    });
  }

  private async release(id: string, data: Prisma.ResolutionCertificateUpdateInput): Promise<void> {
    await this.prisma.resolutionCertificate.update({
      where: { id },
      data: { ...data, lockedUntil: null }
    });
  }

  // ───────────────────────────── reading ─────────────────────────────

  /** Same visibility rule as the report page: hidden reports exist only for their owner and staff. */
  private async requireReport(reference: string, viewer: AuthUser | undefined) {
    const report = await this.prisma.report.findUnique({
      where: { reference },
      select: {
        id: true,
        reporterId: true,
        moderationState: true,
        status: true,
        verification: true
      }
    });
    const allowed = report && (isStaff(viewer) || viewer?.id === report.reporterId);
    if (!report || (report.moderationState !== "VISIBLE" && !allowed))
      throw AppError.notFound("We could not find that report.");
    return report;
  }

  private async requireCertificate(reportId: string, id: string) {
    const row = await this.prisma.resolutionCertificate.findFirst({
      where: { id, reportId },
      include: { event: { select: { createdAt: true } } }
    });
    if (!row) throw AppError.notFound("We could not find that certificate.");
    return row;
  }

  private toDto(
    row: ResolutionCertificate & { event: { createdAt: Date } },
    current: boolean
  ): ResolutionCertificateDto {
    const hash = row.status === "CONFIRMED" ? row.transactionHash : null;
    return {
      id: row.id,
      status: row.status,
      network: "testnet",
      publisherPublicKey: row.publisherPublicKey,
      dataKey: row.dataKey,
      digest: row.digest,
      payload: row.payload,
      transactionHash: hash,
      explorerUrl: hash ? explorerUrl(hash) : null,
      verifiedAt: row.event.createdAt.toISOString(),
      confirmedAt: row.confirmedAt?.toISOString() ?? null,
      failureMessage: row.status === "CONFIRMED" ? null : row.lastError,
      current
    };
  }

  async list(reference: string, viewer: AuthUser | undefined): Promise<ReportCertificatesDto> {
    const report = await this.requireReport(reference, viewer);
    const rows = await this.prisma.resolutionCertificate.findMany({
      where: { reportId: report.id },
      orderBy: { createdAt: "desc" },
      include: { event: { select: { createdAt: true } } }
    });
    const verified = report.status === "RESOLVED" && report.verification === "VERIFIED";
    // A verification made while the feature was off has no certificate, so an older one must not pass as current.
    const latest = verified
      ? await this.prisma.activityEvent.findFirst({
          where: { reportId: report.id, type: "RESOLUTION_VERIFIED" },
          orderBy: { createdAt: "desc" },
          select: { id: true }
        })
      : null;
    return { items: rows.map((r) => this.toDto(r, r.eventId === latest?.id)) };
  }

  async retry(user: AuthUser, reference: string, id: string): Promise<ResolutionCertificateDto> {
    if (!isStaff(user)) throw AppError.forbidden("Only Sidewalk staff can retry a certificate.");
    assertVerifiedEmail(user);
    const report = await this.requireReport(reference, user);
    const row = await this.requireCertificate(report.id, id);
    if (row.status !== "CONFIRMED") {
      if (!this.signer)
        throw AppError.conflict(
          "CERTIFICATES_DISABLED",
          "Stellar certificates are not switched on, so this one cannot be retried."
        );
      await this.audit.record({
        actorId: user.id,
        action: "report.certificate_retried",
        entityType: "Report",
        entityId: report.id,
        metadata: { reference, certificateId: id }
      });
      await this.anchor(id);
    }
    const { items } = await this.list(reference, user);
    return items.find((c) => c.id === id)!;
  }

  /** Reads the exact stored transaction from ledger history. The account's current data entry is not consulted. */
  async verify(
    reference: string,
    id: string,
    viewer: AuthUser | undefined
  ): Promise<CertificateVerificationDto> {
    const report = await this.requireReport(reference, viewer);
    const row = await this.requireCertificate(report.id, id);
    const checks: CertificateVerificationDto["checks"] = [];
    const answer = (result: CertificateVerificationDto["result"], message: string) => ({
      result,
      message,
      checks,
      checkedAt: new Date().toISOString()
    });
    const unavailable = () =>
      answer("UNAVAILABLE", "Stellar could not be checked just now. Please try again later.");

    if (row.status !== "CONFIRMED" || !row.transactionHash)
      return answer("NOT_ANCHORED", "This certificate has not been confirmed on Stellar.");
    if (!this.signer) return unavailable();
    const publisher = this.signer.publicKey();

    let network: string;
    let transaction;
    let operations;
    try {
      network = await this.stellar.networkPassphrase();
      transaction = await this.stellar.getTransaction(row.transactionHash);
      operations = transaction ? await this.stellar.getDataOperations(row.transactionHash) : [];
    } catch (e) {
      this.logger.warn(`Certificate ${id} could not be checked: ${(e as Error).name}`);
      return unavailable();
    }
    if (network !== Networks.TESTNET) return unavailable();

    const check = (label: string, passed: boolean) => checks.push({ label, passed });
    check(
      "The stored certificate text produces the stored digest",
      sha256Hex(row.payload) === row.digest && row.payload.includes(`"eventId":"${row.eventId}"`)
    );
    check("The transaction exists on Stellar Testnet", transaction !== null);
    check("The transaction succeeded", transaction?.successful === true);
    check(
      "It was submitted by Sidewalk's publisher account",
      transaction?.sourceAccount === publisher
    );
    const digest = Buffer.from(row.digest, "hex");
    const named = operations.filter(
      (op) => op.name === CERTIFICATE_DATA_KEY && op.sourceAccount === publisher
    );
    check(`It writes the data entry ${CERTIFICATE_DATA_KEY}`, named.length > 0);
    check(
      "The value written is this certificate's digest",
      named.some((op) => op.value?.equals(digest))
    );

    return checks.every((c) => c.passed)
      ? answer("MATCH", "Stellar Testnet history contains this certificate's digest.")
      : answer("MISMATCH", "Stellar Testnet history does not match this certificate.");
  }
}
