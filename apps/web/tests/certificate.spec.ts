import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { withDb } from "./db";
import { registerViaApi, reportBody } from "./helpers";

/**
 * How the report page presents each certificate state. The rows are written straight to the database: anchoring
 * itself is covered by the API tests, and no test here depends on the Stellar network.
 */
const states = [
  { status: "PENDING", hash: null, text: "Certificate pending" },
  { status: "FAILED", hash: null, text: "Anchoring failed" },
  { status: "CONFIRMED", hash: "a".repeat(64), text: "Open in Stellar Expert" }
] as const;

for (const state of states) {
  test(`shows a ${state.status.toLowerCase()} certificate accurately`, async ({ page }) => {
    await registerViaApi(page);
    const cookies = await page.context().cookies();
    const csrf = cookies.find((c) => c.name === "sw_csrf")?.value ?? "";
    const created = await page.request.post("/api/v1/reports", {
      data: reportBody(),
      headers: { "x-csrf-token": csrf }
    });
    expect(created.status(), await created.text()).toBe(201);
    const { reference } = (await created.json()) as { reference: string };

    await page.goto(`/issues/${reference}`);
    await expect(page.getByRole("heading", { name: "Stellar Testnet certificate" })).toHaveCount(0);

    await withDb(async (c) => {
      const report = await c.query(`SELECT id FROM "Report" WHERE reference = $1`, [reference]);
      const eventId = randomUUID();
      await c.query(
        `INSERT INTO "ActivityEvent" (id, "reportId", type) VALUES ($1, $2, 'RESOLUTION_VERIFIED')`,
        [eventId, report.rows[0].id]
      );
      await c.query(
        `INSERT INTO "ResolutionCertificate"
           (id, "reportId", "eventId", network, "publisherPublicKey", "dataKey", payload, digest, status, "transactionHash", "updatedAt")
         VALUES ($1, $2, $3, 'testnet', $4, 'sidewalk.cert.v1', '{}', $5, $6::"CertificateStatus", $7, now())`,
        [
          randomUUID(),
          report.rows[0].id,
          eventId,
          `G${"A".repeat(55)}`,
          "b".repeat(64),
          state.status,
          // Unique per run; only confirmed rows carry one.
          state.hash ? randomUUID().replaceAll("-", "").repeat(2) : null
        ]
      );
    });

    await page.reload();
    await expect(page.getByRole("heading", { name: "Stellar Testnet certificate" })).toBeVisible();
    await expect(page.getByText(state.text)).toBeVisible();
    await expect(page.getByRole("link", { name: "Open in Stellar Expert" })).toHaveCount(
      state.status === "CONFIRMED" ? 1 : 0
    );
    await expect(page.getByRole("button", { name: "Verify on Stellar" })).toHaveCount(
      state.status === "CONFIRMED" ? 1 : 0
    );
    // Retrying is for staff only.
    await expect(page.getByRole("button", { name: "Retry anchoring" })).toHaveCount(0);
  });
}
