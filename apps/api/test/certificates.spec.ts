import { createHash } from "node:crypto";
import {
  Account,
  Keypair,
  Networks,
  StrKey,
  type Transaction,
  type Operation
} from "@stellar/stellar-sdk";
import request from "supertest";
import {
  CERTIFICATE_DATA_KEY,
  canonicalPayload,
  sha256Hex
} from "../src/certificates/certificate-payload";
import type {
  LedgerDataOperation,
  LedgerTransaction,
  StellarGateway
} from "../src/certificates/stellar.gateway";
import { loadEnv } from "../src/config/env";
import {
  createApp,
  makeReport,
  pngImage,
  resetDatabase,
  seedCategories,
  signedIn,
  type TestApp
} from "./helpers";

/** An in-memory stand-in for Horizon. No test here touches the network. */
class FakeStellar implements StellarGateway {
  passphrase: string = Networks.TESTNET;
  ledger = new Map<string, { tx: LedgerTransaction; ops: LedgerDataOperation[] }>();
  submissions: string[] = [];
  unreachable = false;
  /** "lost": applied, but no answer. "dropped": never applied, no answer. "bad_seq": refused once. */
  nextSubmit: "ok" | "lost" | "dropped" | "bad_seq" | "rejected" = "ok";
  private sequence = 100;

  reset(): void {
    this.passphrase = Networks.TESTNET;
    this.ledger.clear();
    this.submissions = [];
    this.unreachable = false;
    this.nextSubmit = "ok";
  }
  private reach(): void {
    if (this.unreachable) throw new Error("connect ECONNREFUSED");
  }
  async networkPassphrase() {
    this.reach();
    return this.passphrase;
  }
  async loadAccount(publicKey: string) {
    this.reach();
    return new Account(publicKey, String(this.sequence++));
  }
  async submit(tx: Transaction) {
    this.reach();
    const hash = Buffer.from(tx.hash()).toString("hex");
    this.submissions.push(hash);
    const mode = this.nextSubmit;
    this.nextSubmit = "ok";
    if (mode === "bad_seq" || mode === "rejected") {
      const transaction = mode === "bad_seq" ? "tx_bad_seq" : "tx_insufficient_balance";
      throw Object.assign(new Error("Bad Request"), {
        response: { status: 400, data: { extras: { result_codes: { transaction } } } }
      });
    }
    if (mode === "dropped") throw new Error("socket hang up");
    const op = tx.operations[0] as Operation.ManageData;
    this.ledger.set(hash, {
      tx: { successful: true, sourceAccount: tx.source },
      ops: [{ name: op.name, value: Buffer.from(op.value!), sourceAccount: tx.source }]
    });
    if (mode === "lost") throw new Error("socket hang up");
  }
  async getTransaction(hash: string) {
    this.reach();
    return this.ledger.get(hash)?.tx ?? null;
  }
  async getDataOperations(hash: string) {
    this.reach();
    return this.ledger.get(hash)?.ops ?? [];
  }
}

describe("Canonical certificate payload", () => {
  const facts = {
    reportReference: "SW-7K4M2Q",
    eventId: "0b8f6c52-0000-4000-8000-000000000001",
    verifiedAt: new Date("2026-12-20T10:00:00.000Z"),
    evidenceSha256: ["b".repeat(64), "a".repeat(64)]
  };

  it("is the same text for the same facts, whatever order the evidence comes in", () => {
    const text = canonicalPayload(facts);
    expect(
      canonicalPayload({ ...facts, evidenceSha256: [...facts.evidenceSha256].reverse() })
    ).toBe(text);
    expect(text).toBe(
      `{"schema":"sidewalk.resolution-certificate/v1","network":"testnet","reportReference":"SW-7K4M2Q",` +
        `"eventId":"0b8f6c52-0000-4000-8000-000000000001","verifiedAt":"2026-12-20T10:00:00.000Z",` +
        `"evidenceSha256":["${"a".repeat(64)}","${"b".repeat(64)}"]}`
    );
    expect(sha256Hex(text)).toBe(createHash("sha256").update(text).digest("hex"));
  });

  it("gives a different digest when any fact changes", () => {
    const digest = sha256Hex(canonicalPayload(facts));
    expect(sha256Hex(canonicalPayload({ ...facts, reportReference: "SW-000000" }))).not.toBe(
      digest
    );
    expect(sha256Hex(canonicalPayload({ ...facts, evidenceSha256: [] }))).not.toBe(digest);
  });
});

describe("Stellar configuration", () => {
  const base = {
    DATABASE_URL: "postgresql://x/y",
    JWT_ACCESS_SECRET: "x".repeat(40),
    STORAGE_DRIVER: "local"
  };

  it("is off and on Testnet by default", () => {
    expect(loadEnv(base)).toMatchObject({
      STELLAR_CERTIFICATES_ENABLED: false,
      STELLAR_NETWORK: "testnet"
    });
  });

  it("refuses to enable without a valid secret, and never repeats the value", () => {
    const enabled = { ...base, STELLAR_CERTIFICATES_ENABLED: "true" };
    expect(() => loadEnv(enabled)).toThrow("STELLAR_SECRET_KEY");
    expect(() => loadEnv({ ...enabled, STELLAR_SECRET_KEY: "SNOTAREALSEED" })).not.toThrow(
      "SNOTAREALSEED"
    );
  });

  it("refuses any network but Testnet", () => {
    expect(() => loadEnv({ ...base, STELLAR_NETWORK: "public" })).toThrow("STELLAR_NETWORK");
  });
});

describe("Stellar resolution certificates", () => {
  // A throwaway key generated for this run. It never leaves the process.
  const publisher = Keypair.random();
  const stellar = new FakeStellar();
  let t: TestApp;

  beforeAll(async () => {
    t = await createApp({
      stellar,
      env: { STELLAR_CERTIFICATES_ENABLED: "true", STELLAR_SECRET_KEY: publisher.secret() }
    });
  });
  beforeEach(async () => {
    stellar.reset();
    await resetDatabase(t.prisma);
    await seedCategories(t.prisma);
  });
  afterAll(() => t.close());

  async function claimed() {
    const owner = await signedIn(t.app, t.prisma);
    const staff = await signedIn(t.app, t.prisma, "MODERATOR");
    const admin = await signedIn(t.app, t.prisma, "ADMIN");
    const { reference } = await makeReport(owner.client);
    await claim(staff, reference);
    return { owner, staff, admin, reference };
  }
  async function claim(staff: Awaited<ReturnType<typeof signedIn>>, reference: string) {
    await staff.client.post(`/reports/${reference}/status`, {
      status: "RESOLVED",
      note: "Filled with asphalt by the ward team."
    });
    const upload = await staff.client.upload(
      `/reports/${reference}/evidence`,
      await pngImage(),
      "after.png",
      { kind: "RESOLUTION" }
    );
    expect(upload.status).toBe(201);
  }
  async function verified() {
    const ctx = await claimed();
    const res = await ctx.admin.client.post(`/reports/${ctx.reference}/verification`, {});
    expect(res.status).toBe(200);
    expect(res.body.verification).toBe("VERIFIED");
    return ctx;
  }
  const http = () => request(t.app.getHttpServer());
  const list = async (reference: string) =>
    (await http().get(`/api/v1/reports/${reference}/certificates`).expect(200)).body.items;
  const check = async (reference: string, id: string) =>
    (await http().get(`/api/v1/reports/${reference}/certificates/${id}/verification`).expect(200))
      .body;
  const only = () => t.prisma.resolutionCertificate.findFirstOrThrow();

  it("anchors one certificate for a verification and records the real transaction hash", async () => {
    const { reference } = await verified();
    const row = await only();
    const [certificate] = await list(reference);
    expect(await t.prisma.resolutionCertificate.count()).toBe(1);
    expect(stellar.submissions).toEqual([row.transactionHash]);
    expect(certificate).toMatchObject({
      status: "CONFIRMED",
      network: "testnet",
      publisherPublicKey: publisher.publicKey(),
      dataKey: CERTIFICATE_DATA_KEY,
      digest: sha256Hex(row.payload),
      transactionHash: row.transactionHash,
      explorerUrl: `https://stellar.expert/explorer/testnet/tx/${row.transactionHash}`,
      current: true
    });
    const [op] = stellar.ledger.get(row.transactionHash!)!.ops;
    expect(op!.value).toEqual(Buffer.from(row.digest, "hex"));
    expect(op!.value).toHaveLength(32);
    expect(await check(reference, row.id)).toMatchObject({ result: "MATCH" });
  });

  it("publishes no personal or private data and no secret", async () => {
    const { reference, owner, admin } = await verified();
    const row = await only();
    const payload = JSON.parse(row.payload);
    expect(Object.keys(payload)).toEqual([
      "schema",
      "network",
      "reportReference",
      "eventId",
      "verifiedAt",
      "evidenceSha256"
    ]);
    const evidence = await t.prisma.reportEvidence.findFirstOrThrow({
      where: { kind: "RESOLUTION" }
    });
    expect(payload.evidenceSha256).toEqual([evidence.sha256]);
    for (const secret of [
      owner.user.id,
      owner.user.email,
      owner.user.displayName,
      admin.user.id,
      admin.user.email,
      "pothole",
      "primary school",
      "Yaba",
      "6.5244",
      evidence.storageKey
    ])
      expect(row.payload).not.toContain(secret);
    const body = JSON.stringify(await list(reference));
    expect(body).not.toContain(publisher.secret());
    expect(body.split(/\W+/).some((word) => StrKey.isValidEd25519SecretSeed(word))).toBe(false);
  });

  it("keeps the verification when Stellar is down, and a staff retry anchors it", async () => {
    stellar.unreachable = true;
    const { reference, staff, owner } = await verified();
    let [certificate] = await list(reference);
    expect(certificate).toMatchObject({
      status: "FAILED",
      transactionHash: null,
      explorerUrl: null
    });
    expect((await t.prisma.report.findFirstOrThrow()).verification).toBe("VERIFIED");
    expect(await check(reference, certificate.id)).toMatchObject({ result: "NOT_ANCHORED" });

    stellar.unreachable = false;
    const url = `/reports/${reference}/certificates/${certificate.id}/retry`;
    expect((await owner.client.post(url, {})).status).toBe(403);
    await http().post(`/api/v1${url}`).expect(401);
    const retried = await staff.client.post(url, {});
    expect(retried.status).toBe(200);
    expect(retried.body.status).toBe("CONFIRMED");
    [certificate] = await list(reference);
    expect(certificate.status).toBe("CONFIRMED");
    expect(await t.prisma.resolutionCertificate.count()).toBe(1);
  });

  it("records a refusal from Stellar as failed, with a safe reason", async () => {
    stellar.nextSubmit = "rejected";
    const { reference } = await verified();
    expect((await list(reference))[0]).toMatchObject({
      status: "FAILED",
      transactionHash: null,
      failureMessage: "Stellar rejected the transaction (tx_insufficient_balance)."
    });
  });

  it("does not send again when the first submission reached the ledger unanswered", async () => {
    stellar.nextSubmit = "lost";
    const { reference, staff } = await verified();
    const [pending] = await list(reference);
    expect(pending).toMatchObject({ status: "PENDING", transactionHash: null });

    const res = await staff.client.post(
      `/reports/${reference}/certificates/${pending.id}/retry`,
      {}
    );
    expect(res.body.status).toBe("CONFIRMED");
    expect(stellar.submissions).toHaveLength(1);
  });

  it("resends the identical transaction while the first one could still be applied", async () => {
    stellar.nextSubmit = "dropped";
    const { reference, staff } = await verified();
    const [pending] = await list(reference);
    await staff.client.post(`/reports/${reference}/certificates/${pending.id}/retry`, {});
    expect(stellar.submissions).toHaveLength(2);
    expect(stellar.submissions[1]).toBe(stellar.submissions[0]);
    expect((await only()).status).toBe("CONFIRMED");
  });

  it("stays pending, not failed, if Stellar is unreachable after an unanswered submission", async () => {
    stellar.nextSubmit = "lost";
    const { reference, staff } = await verified();
    const [pending] = await list(reference);
    const url = `/reports/${reference}/certificates/${pending.id}/retry`;
    stellar.unreachable = true;
    expect((await staff.client.post(url, {})).body.status).toBe("PENDING");
    stellar.unreachable = false;
    expect((await staff.client.post(url, {})).body.status).toBe("CONFIRMED");
    expect(stellar.submissions).toHaveLength(1);
  });

  it("builds a new transaction after a sequence number conflict", async () => {
    stellar.nextSubmit = "bad_seq";
    await verified();
    expect(stellar.submissions).toHaveLength(2);
    expect(stellar.submissions[1]).not.toBe(stellar.submissions[0]);
    expect((await only()).status).toBe("CONFIRMED");
  });

  it("creates and submits once however often verification and retry are repeated", async () => {
    stellar.unreachable = true;
    const { reference, admin, staff } = await claimed();
    const url = `/reports/${reference}/verification`;
    const both = await Promise.all([admin.client.post(url, {}), admin.client.post(url, {})]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await t.prisma.resolutionCertificate.count()).toBe(1);

    stellar.unreachable = false;
    const retry = `/reports/${reference}/certificates/${(await only()).id}/retry`;
    await Promise.all([staff.client.post(retry, {}), admin.client.post(retry, {})]);
    await staff.client.post(retry, {});
    expect(stellar.submissions).toHaveLength(1);
    expect(await t.prisma.resolutionCertificate.count()).toBe(1);
  });

  it("reports a mismatch for anything that is not exactly this certificate on chain", async () => {
    const { reference } = await verified();
    const { id, transactionHash } = await only();
    const good = stellar.ledger.get(transactionHash!)!;
    const op = good.ops[0]!;
    const stranger = Keypair.random().publicKey();
    const wrong = [
      { ...good, tx: { ...good.tx, sourceAccount: stranger } },
      { ...good, tx: { ...good.tx, successful: false } },
      { ...good, ops: [{ ...op, name: "sidewalk.other" }] },
      { ...good, ops: [{ ...op, value: Buffer.alloc(32) }] },
      { ...good, ops: [{ ...op, sourceAccount: stranger }] },
      { ...good, ops: [] }
    ];
    for (const entry of wrong) {
      stellar.ledger.set(transactionHash!, entry);
      expect((await check(reference, id)).result).toBe("MISMATCH");
    }
    stellar.ledger.delete(transactionHash!);
    expect((await check(reference, id)).result).toBe("MISMATCH");

    stellar.ledger.set(transactionHash!, good);
    await t.prisma.resolutionCertificate.update({ where: { id }, data: { payload: "{}" } });
    expect((await check(reference, id)).result).toBe("MISMATCH");
  });

  it("says unavailable, not verified, when Stellar cannot be asked or is another network", async () => {
    const { reference } = await verified();
    const { id } = await only();
    stellar.passphrase = Networks.PUBLIC;
    expect((await check(reference, id)).result).toBe("UNAVAILABLE");
    stellar.passphrase = Networks.TESTNET;
    stellar.unreachable = true;
    expect((await check(reference, id)).result).toBe("UNAVAILABLE");
  });

  it("keeps a separate certificate for each verification after a reopening", async () => {
    const { reference, owner, staff, admin } = await verified();
    await owner.client.post(`/reports/${reference}/status`, {
      status: "REOPENED",
      note: "The hole opened up again after the rain."
    });
    expect((await list(reference))[0].current).toBe(false);

    await claim(staff, reference);
    await admin.client.post(`/reports/${reference}/verification`, {});
    const items = await list(reference);
    expect(items.map((c: { current: boolean }) => c.current)).toEqual([true, false]);
    expect(items[0].digest).not.toBe(items[1].digest);
  });

  it("hides certificates of a hidden report from the public", async () => {
    const { reference, admin } = await verified();
    await t.prisma.report.updateMany({ data: { moderationState: "HIDDEN" } });
    const { id } = await only();
    await http().get(`/api/v1/reports/${reference}/certificates`).expect(404);
    await http().get(`/api/v1/reports/${reference}/certificates/${id}/verification`).expect(404);
    expect((await admin.client.get(`/reports/${reference}/certificates`)).status).toBe(200);
  });
});

describe("With Stellar certificates switched off", () => {
  const stellar = new FakeStellar();
  let t: TestApp;
  beforeAll(async () => {
    t = await createApp({ stellar });
    await resetDatabase(t.prisma);
    await seedCategories(t.prisma);
  });
  afterAll(() => t.close());

  it("verifies as before and claims no certificate", async () => {
    const owner = await signedIn(t.app, t.prisma);
    const staff = await signedIn(t.app, t.prisma, "MODERATOR");
    const admin = await signedIn(t.app, t.prisma, "ADMIN");
    const { reference } = await makeReport(owner.client);
    await staff.client.post(`/reports/${reference}/status`, {
      status: "RESOLVED",
      note: "Filled with asphalt by the ward team."
    });
    await staff.client.upload(`/reports/${reference}/evidence`, await pngImage(), "after.png", {
      kind: "RESOLUTION"
    });
    const res = await admin.client.post(`/reports/${reference}/verification`, {});
    expect(res.body.verification).toBe("VERIFIED");
    expect(await t.prisma.resolutionCertificate.count()).toBe(0);
    expect((await admin.client.get(`/reports/${reference}/certificates`)).body.items).toEqual([]);
    expect(stellar.submissions).toHaveLength(0);
  });
});
