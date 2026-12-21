# Sidewalk — Stellar Hacks: Full Orbit Checklist

**Purpose:** Add one narrowly scoped, useful Stellar feature to the already-working Sidewalk product: a verifiable Stellar-anchored certificate created when a Sidewalk staff member independently verifies a claimed resolution.

**Hackathon deadline:** 29 December 2026, 20:00 UTC (reconfirm on the official DoraHacks page before submission).

**Official links:**

- Hackathon: https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail
- Rules: https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules
- Stellar operations: https://developers.stellar.org/docs/learn/fundamentals/transactions/operations-and-transactions
- Manage Data operation: https://developers.stellar.org/docs/data/apis/horizon/api-reference/resources/operations/object/manage-data
- JavaScript SDK: https://stellar.github.io/js-stellar-sdk/
- Testnet explorer: https://stellar.expert/explorer/testnet

## 1. Scope lock

### In scope

- [x] Use the existing Sidewalk independent resolution-verification workflow.
- [x] Generate a deterministic, versioned SHA-256 certificate digest.
- [x] Anchor the digest to Stellar Testnet using a native `Manage Data` operation.
- [x] Persist certificate status, digest, network, publisher public key, and transaction hash.
- [x] Verify the exact transaction hash against Stellar transaction/operation history.
- [x] Display certificate status and proof on the existing report detail page.
- [x] Add focused tests and judge-facing setup instructions.

### Explicitly out of scope

- [x] No rebuild or broad redesign.
- [x] No Soroban/Rust contract for this MVP.
- [x] No wallet connection, token, payment, NFT, DAO, or rewards.
- [x] No raw reports, evidence, photos, personal data, or private data on-chain.
- [x] No new general-purpose worker/queue architecture.
- [x] No unrelated refactors.
- [x] No production migration, deployment, push, merge, or commit without explicit approval.

## 2. Baseline and repository safety

- [x] Confirm current repository and branch.
- [x] Record `git status` before edits; do not discard existing user changes.
- [x] Verify the current implementation of `ReportsService.verifyResolution()`.
- [x] Verify where the `RESOLUTION_VERIFIED` event is created and when the Prisma transaction commits.
- [x] Verify report detail API DTOs/types and `apps/web/src/app/issues/[reference]/page.tsx` in the current checkout.
- [x] Verify Prisma migration conventions and existing tests.
- [x] Confirm the README repository URL is correct (the supplied 2 Dec 2026 snapshot had a `<repository-url>` placeholder).
- [x] Create/use a focused feature branch; do not commit or push yet.

## 3. Stellar implementation

- [x] Add only `@stellar/stellar-sdk` to the API package and update the existing pnpm lockfile.
- [x] Add validated environment configuration; default the feature to disabled and network to Testnet.
- [x] Confirm `STELLAR_SECRET_KEY` is API-only and its env file is gitignored.
- [x] Configure a dedicated Sidewalk Testnet publisher account.
- [x] Keep the secret seed out of Git, browser code, logs, screenshots, and this checklist.
- [x] Use one stable data key such as `sidewalk.cert.v1`; do not create an accumulating ledger data entry per report.
- [x] Store the 32-byte SHA-256 digest as the Manage Data value using the installed SDK's correct byte type.
- [x] Build a versioned canonical payload with no personal/private fields.
- [x] Persist exact payload/snapshot and digest so the certificate remains reproducible.
- [x] Create a pending certificate record in the same DB transaction as the verification event, if persistence is needed.
- [x] Submit to Stellar only after the Sidewalk database transaction commits.
- [x] Make duplicate calls/retries idempotent per verification event.
- [x] A Stellar outage must not undo Sidewalk's successful resolution verification.
- [x] Provide safe handling for pending/failed submissions and a minimal retry path if practical.
- [x] Verify historical certificates by inspecting the exact transaction hash and its Manage Data operation, not only the account's current data value.
- [x] Confirm transaction success, expected source account, expected key, expected digest bytes, and Testnet network.

## 4. Backend and frontend

- [x] Add public certificate read/verification API consistent with existing API conventions.
- [x] Restrict any retry action to authorised staff.
- [x] Return only safe public certificate metadata; never expose secrets/internal errors.
- [x] Add a small certificate section to the existing report detail page.
- [x] Display `pending`, `confirmed`, `failed`, and verification-unavailable/mismatch states accurately.
- [x] Display a transaction explorer link only when a real transaction hash exists.
- [x] Explain that the certificate proves publication of a digest, not the truth of the real-world repair.
- [x] Ensure Sidewalk continues to work normally when Stellar certificates are disabled or unavailable.

## 5. Testing and validation

- [x] Test canonical payload determinism and SHA-256 output.
- [x] Test that personal/private data is excluded from the canonical payload.
- [x] Test successful anchoring with mocked Stellar responses.
- [x] Test that Stellar failure does not roll back Sidewalk verification.
- [x] Test idempotency on duplicate calls/retries.
- [x] Test rejection of wrong source account, wrong operation key, wrong digest, wrong network, and failed transaction.
- [x] Test pending/confirmed/failed API and UI states.
- [x] Run focused API tests.
- [x] Run relevant frontend tests.
- [x] Run `pnpm typecheck`.
- [x] Run `pnpm lint`.
- [x] Run `pnpm build`.
- [x] Record real command results below; do not tick checks based on intention.

## 6. Real Stellar Testnet demonstration

- [x] Testnet publisher public key created/selected.
- [x] Testnet account funded.
- [x] Local ignored env file configured with the Testnet secret.
- [x] Feature enabled locally with Testnet configuration.
- [x] Create/use a clearly identified demo report in a local/test database.
- [x] Add resolution evidence in the normal Sidewalk workflow.
- [x] Claim resolution using the existing flow.
- [x] Independently verify resolution using a different eligible staff member.
- [x] Confirm exactly one certificate is created for the verification event.
- [x] Confirm a real Stellar Testnet transaction succeeds.
- [x] Query the transaction's Manage Data operation and independently compare digest bytes.
- [x] Reload the Sidewalk report page and verify the certificate is displayed.
- [x] Confirm the explorer link opens the exact transaction.

### Testnet evidence (never put the secret seed here)

| Item                                             | Value                                                                                                                       |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Network                                          | Stellar Testnet                                                                                                             |
| Publisher public key                             | `GAIDB4LXKLYGDKQDKMXMDEAQUREGUQWM6RU3COZQCH55M6J7SXAQUJDZ`                                                                  |
| Certificate digest prefix                        | `cebc81238dab1807`                                                                                                          |
| Transaction hash                                 | `3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515`                                                          |
| Explorer URL                                     | https://stellar.expert/explorer/testnet/tx/3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515                 |
| Chain verification result                        | MATCH (app endpoint); Horizon value equals a separately computed SHA-256; ledger 6348915                                    |
| Date/time confirmed (UTC)                        | 2026-12-20 12:03:51                                                                                                         |
| Second transaction (21 Dec, real PostgreSQL run) | `6fdc57d7bfb0047c7c2ec72f743d2c18548a15321a8908a1c4e6f29d77bc06e6`, ledger 6364513, digest prefix `d4a920ca36b3fa41`, MATCH |

## 7. Documentation and DoraHacks submission

- [x] README explains the feature and its limitations.
- [x] README documents required environment variable names (no secret values).
- [x] README provides local setup/run instructions.
- [x] README explains how to trigger certificate creation via Sidewalk's existing verification workflow.
- [x] README explains how judges can verify the transaction and digest.
- [x] README contains the real public repository URL (https://github.com/Sidewalk-Works/Sidewalk) and does not present the offline production site as a live demo.
- [ ] Public repository contains the complete source code and clear README.
- [x] Testnet transaction hash is available for judges (or blocker explicitly resolved before submission).
- [ ] Live demo works with the feature enabled, or local judge instructions are fully reproducible.
- [ ] Demo video recorded (recommended; verify whether the official form marks it optional).
- [ ] Official DoraHacks deadline and form fields rechecked.
- [ ] Project submitted through the official DoraHacks submission form before the deadline.
- [ ] Submission receipt/link saved.

## 8. Evidence and final review

- [x] Review `git diff` and confirm only scoped files changed (13 modified, 11 new; `develop` untouched).
- [x] Confirm no secrets or `.env` files are staged/tracked.
- [x] Confirm no unrelated existing changes were overwritten.
- [x] Confirm no production deployment/migration was performed as part of this task.
- [x] Checklist accurately reflects PASS / PARTIAL / BLOCKED / NOT RUN.

### Work log

| Date (UTC) | Work completed                                                                                                                    | Evidence / command                                                                                                          | Status                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 2026-12-20 | `develop` confirmed current; branch `feature/stellar-resolution-certificates`                                                     | `git fetch --all --prune`                                                                                                   | PASS                                         |
| 2026-12-20 | Certificate module, migration, API, report card, README                                                                           | `git status`                                                                                                                | Implemented                                  |
| 2026-12-20 | Payload and configuration tests                                                                                                   | `npx jest certificates -t "payload\|configuration"` with a no-op global setup: 5 passed, 13 skipped                         | PASS                                         |
| 2026-12-20 | Database-backed certificate tests, existing API suite, migration                                                                  | Local Postgres unavailable (Docker engine not responding)                                                                   | NOT RUN, superseded by the 21 Dec runs below |
| 2026-12-20 | Browser test `apps/web/tests/certificate.spec.ts`                                                                                 | Needs Docker                                                                                                                | NOT RUN, superseded by the 21 Dec run below  |
| 2026-12-20 | Typecheck, lint, build                                                                                                            | `typecheck` (api, web), `pnpm lint`, contracts + api + web `build`                                                          | PASS                                         |
| 2026-12-20 | Horizon reads against public Testnet (someone else's transaction)                                                                 | passphrase, transaction, operation value decoding, missing hash returns null                                                | PASS                                         |
| 2026-12-21 | Real PostgreSQL 17.12 (embedded-postgres, 127.0.0.1:5442, disposable data directory); Docker engine still not responding          | `select version()`                                                                                                          | PASS                                         |
| 2026-12-21 | All 6 migrations from scratch on `sidewalk_test` (Jest global setup) and on `sidewalk_e2e`                                        | `prisma migrate deploy`                                                                                                     | PASS                                         |
| 2026-12-21 | Full API suite on real PostgreSQL, including 19 certificate tests, report lifecycle, route inventory, upgrade and timezone suites | `jest --runInBand`: 24 suites, 447 of 447 passed. The 40 failures seen on PGlite were that stand-in database                | PASS                                         |
| 2026-12-21 | Playwright `certificate.spec.ts` (pending, failed, confirmed states), desktop project, against local API + production web build   | 3 passed. Mail sink: a small local stand-in for Mailpit, since Docker is unavailable                                        | PASS                                         |
| 2026-12-21 | Synthetic flow through the API: report, resolution evidence, claim by moderator, verification by a different admin                | certificate CONFIRMED, one row, tx `6fdc57d7…06e6`, endpoint MATCH                                                          | PASS                                         |
| 2026-12-21 | Browser: report page reloaded, card shown, Verify on Stellar = Confirmed (real tx); Does not match (seeded fake hash)             | local pane, port 3020                                                                                                       | PASS                                         |
| 2026-12-21 | Independent Horizon check of the new transaction                                                                                  | successful, source = publisher, one `manage_data` `sidewalk.cert.v1`, value = SHA-256 of stored payload, Testnet passphrase | PASS                                         |
| 2026-12-21 | Earlier transaction `3b74d3bb…6515` (ledger 6348915) still present on Testnet                                                     | Horizon                                                                                                                     | PASS                                         |
| 2026-12-21 | Production site and database not accessed, changed or redeployed; local and Testnet only                                          | n/a                                                                                                                         | PASS                                         |
| 2026-12-20 | Secret scan of changed and untracked files and the git index; `.env` ignored                                                      | no match                                                                                                                    | PASS                                         |

### Remaining blockers / manual actions

- [ ] Optional: rerun the browser tests with Docker (real Mailpit and S3) once the engine works; this run used local file storage and a stand-in mail sink.
- [x] Production is intentionally offline; the live site was not touched. The README does not offer it as a demo (its header link to the website is older text).
- [x] Commit and push the feature branch (21 Dec). Merge into `develop` awaits approval.
- [ ] Confirm GitHub Actions passes on the pushed branch.
- [ ] Demo video, and DoraHacks submission.

### Final status

- Implementation: **COMPLETE**
- Automated validation: **PASS** (API 447/447 on real PostgreSQL; Playwright certificate test 3/3). Not run: the rest of the Playwright suite.
- Real Testnet transaction: **CONFIRMED** (two)
- DoraHacks submission: **NOT SUBMITTED**
