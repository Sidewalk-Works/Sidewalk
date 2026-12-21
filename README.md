# Sidewalk

**A civic reporting platform that helps communities report public issues and follow their progress.**

Website: <https://oursidewalk.vercel.app> (**currently offline**; run Sidewalk locally, see below)

## About

Sidewalk gives residents a shared place to report issues affecting their neighbourhoods, follow updates, and see how reports progress. It supports transparent communication between residents, moderators, and verified organisations.

## Features

- Create, browse, and follow community reports.
- Attach supporting evidence to reports.
- View report status history and progress updates.
- Comments, notifications, and report flags.
- Verified organisation profiles and official responses.
- Moderation tools and independent resolution verification.

## Technology

Next.js · React · NestJS · PostgreSQL · Prisma · S3-compatible object storage · pnpm workspaces

## Getting Started

### Prerequisites

- Node.js (use the version specified by the repository).
- pnpm (use the version specified by the repository).
- Git.
- Docker and Docker Compose, if required by the local development environment.

### Installation

Clone the repository and install its dependencies:

bash

```bash
git clone https://github.com/Sidewalk-Works/Sidewalk.git
cd Sidewalk
corepack enable
```

Then follow the project setup commands:

bash

```bash
pnpm setup
pnpm dev
```

### Environment Configuration

Start with `.env.example` and configure the database, application origins, authentication, object storage, and email settings required by your environment.

**Never commit****`.env`****files, credentials, API keys, or other secrets.**

## Available Commands

| Command         | Description                               |
| --------------- | ----------------------------------------- |
| `pnpm setup`    | Set up the local development environment. |
| `pnpm dev`      | Start the API and web applications.       |
| `pnpm worker`   | Run the background email worker.          |
| `pnpm build`    | Build the applications.                   |
| `pnpm test`     | Run the test suite.                       |
| `pnpm test:e2e` | Run browser end-to-end tests.             |

Check the root and application `package.json` files for the complete, current command list.

## Stellar resolution certificates (hackathon)

When Sidewalk staff independently verify a resolution, Sidewalk can publish a SHA-256 digest of that verification to **Stellar Testnet**, using a native `Manage Data` operation from one publisher account.

- Public repository: <https://github.com/Sidewalk-Works/Sidewalk>
- There is no hosted demo for this feature. The production website is offline, and judges should run Sidewalk locally as described below.

### What a certificate proves, and what it does not

It proves that Sidewalk's publisher account submitted that exact digest to Stellar Testnet, and when the ledger accepted it. It does **not** prove on its own that the repair happened, that the photographs are truthful, or that moderation made no mistakes. Testnet is a test network that Stellar resets from time to time, which removes its history.

Only the digest goes on chain. The text that is hashed holds the report reference, the verification event ID and time, and the SHA-256 hashes of the resolution photographs: no names, contact details, descriptions, locations or images.

### Judge quick start (local, about 10 minutes)

You need Node 22, pnpm (through `corepack enable`) and either Docker or any PostgreSQL 17 server.

1. `git clone https://github.com/Sidewalk-Works/Sidewalk.git`, then `cd Sidewalk`.
2. `pnpm setup` creates `.env`, starts PostgreSQL, S3 storage and a mail sink with Docker, applies the migrations and seeds synthetic accounts. Without Docker, point `DATABASE_URL` at your own PostgreSQL, set `STORAGE_DRIVER=local`, and run `pnpm install`, `pnpm db:migrate` and `pnpm db:seed` yourself.
3. Enable the feature as described under "Enable it locally" below, then run `pnpm dev` and open <http://localhost:3000>.
4. Follow "Create a certificate" below. Seeded staff accounts are `moderator@sidewalk.test` and `admin@sidewalk.test`, with the `SEED_PASSWORD` value in your `.env` (if it is empty, the seed prints a generated password).
5. Check the result with "Verify a certificate" below.

### Example certificates on Stellar Testnet

Two certificates made from synthetic reports ("Synthetic demo: pothole on a test street"; no real people or places) on 20 and 21 December 2026. Both were published by the Testnet account `GAIDB4LXKLYGDKQDKMXMDEAQUREGUQWM6RU3COZQCH55M6J7SXAQUJDZ`, and each is a single `manage_data` operation named `sidewalk.cert.v1`.

| Transaction                                                                                                                                                                                        | Digest (SHA-256)                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [`3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515`](https://stellar.expert/explorer/testnet/tx/3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515) (ledger 6348915) | `cebc81238dab1807f395dfe51db113ce296558b1e120dbd4c4fc170e7465a5de` |
| [`6fdc57d7bfb0047c7c2ec72f743d2c18548a15321a8908a1c4e6f29d77bc06e6`](https://stellar.expert/explorer/testnet/tx/6fdc57d7bfb0047c7c2ec72f743d2c18548a15321a8908a1c4e6f29d77bc06e6) (ledger 6364513) | `d4a920ca36b3fa41c30604f0f6d281f942d34aedb602dda4791dd2e9b0de082f` |

The text behind the second digest is below. Hash it exactly as written (no trailing newline) with `printf %s '<text>' | shasum -a 256` and compare the result with the table and with the value Horizon returns.

```json
{
  "schema": "sidewalk.resolution-certificate/v1",
  "network": "testnet",
  "reportReference": "SW-A0PCSE",
  "eventId": "6ffa6d3d-232f-4f3d-a63e-87e2b43174d0",
  "verifiedAt": "2026-12-21T09:43:35.050Z",
  "evidenceSha256": ["4933afbc669cee3e9734ff7e5e9a51177bac662bae9ff6c9f11ac677f29e1e80"]
}
```

Testnet is reset from time to time, so these transactions may disappear from it later. The local database that held these reports was disposable and is not part of this repository.

### Enable it locally

1. Create and fund a Testnet account at <https://lab.stellar.org/account/create> (generate a keypair, then fund it with Friendbot). Use it for nothing else.
2. In your ignored `.env` (created by `pnpm env:init`), set:
   - `STELLAR_CERTIFICATES_ENABLED`
   - `STELLAR_NETWORK` (only `testnet` is accepted)
   - `STELLAR_SECRET_KEY` (the account's secret seed; API only, never commit it)
   - `STELLAR_HORIZON_URL`
3. Run `pnpm setup` (first time) or `pnpm db:migrate`, then `pnpm dev`.

See `.env.example` for defaults. The feature is off unless enabled, and Sidewalk works the same without it.

### Create a certificate

1. File a report as a resident.
2. As staff, mark it resolved with a note and attach a photograph of the fix.
3. As a **different** staff member, verify the resolution on the report page.

The report page then shows the certificate as pending, confirmed or failed. Verification in Sidewalk succeeds even if Stellar is unavailable; staff can use **Retry anchoring**. Reopening and verifying again creates a new certificate and keeps the earlier one.

### Verify a certificate

On the report page choose **Verify on Stellar**. To check it yourself without trusting Sidewalk's answer:

1. Get the certificate: `GET /api/v1/reports/{reference}/certificates`.
2. Hash its `payload` string exactly as returned; the SHA-256 must equal `digest`.
3. Open `https://stellar.expert/explorer/testnet/tx/{transactionHash}`, or fetch `https://horizon-testnet.stellar.org/transactions/{transactionHash}/operations`.
4. Confirm the transaction succeeded, its source is `publisherPublicKey`, and it has a `manage_data` operation named `sidewalk.cert.v1`. Horizon shows the value in base64; decoded, it must be the digest bytes.

```bash
echo '<value from Horizon>' | base64 -d | xxd -p -c 32
```

The account keeps a single data entry that each certificate overwrites, so check the specific transaction, not the account's current value.

### Limitations

- Submissions are serialised within one API process. Several instances sharing a publisher account can collide on sequence numbers; the transaction is rebuilt up to three times.
- Nothing retries in the background. A certificate left pending or failed waits for a staff retry.
- Verification compares against the currently configured publisher key, so certificates from a rotated key report a mismatch.
- Verifications made while the feature was off are not certified afterwards.

## Documentation

See `docs/architecture.md` and the `docs/` directory for project documentation, architecture details, and additional development guidance.

## Contributing

Contributions are welcome. Before opening a pull request:

1. Review the project documentation and existing conventions.
2. Create a branch for your change.
3. Keep changes focused and include tests where appropriate.
4. Run the relevant lint, type-check, test, and build commands.
5. Update documentation when behaviour or setup instructions change.

Please open an issue to discuss significant changes before investing substantial effort.

## Security

Do not report security vulnerabilities in public issues. Contact the project maintainers privately with a description of the issue and steps to reproduce it.

## License

See the repository's `LICENSE` file for the applicable license. If no `LICENSE` file is present, all rights remain with the copyright holder, and reuse is not automatically permitted.
